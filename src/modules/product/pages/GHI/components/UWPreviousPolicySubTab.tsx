/**
 * UWPreviousPolicySubTab — Previous Policy sub-tab in UW Review (Group Detail).
 *
 * Loads PREVIOUSPOLICYSECTION attribute data and dynamically discovers
 * all sections from the product config keywords, rendering them read-only.
 * Any data keys not matched to a config keyword appear in a fallback section.
 */
import React, { useEffect, useMemo } from 'react'
import { FileText, ClipboardList, Users, FileQuestion } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { useGHIQuotationAttribute } from '../hooks/queries/useGHIQueries'
import { GHI_ATTRIBUTE_TYPES, GHI_PRODUCT } from '../constants/ghi'
import { SectionLoader } from '@/components/ui/loading'
import {
    DynamicSectionRenderer,
    Section,
} from '@/components/shared/DynamicSectionRenderer'
import { InfoItem } from '@/components/ui/InfoItem'

// =============================================================================
// Types
// =============================================================================

interface UWPreviousPolicySubTabProps {
    groupId: string
    productId: number
}

// =============================================================================
// Section metadata for known sections (i18n titles + icons)
// =============================================================================

const SECTION_META: Record<
    string,
    {
        titleKey: string
        titleDefault: string
        subtitleKey?: string
        subtitleDefault?: string
        icon: React.ReactNode
    }
> = {
    PREVIOUSPOLICYSECTION: {
        titleKey: 'ghi.history.previousPolicy',
        titleDefault: 'Previous Policy Details',
        subtitleKey: 'ghi.history.previousPolicySubtitle',
        subtitleDefault: 'Rollover policy information',
        icon: <FileText />,
    },
    CLAIMSHISTORY: {
        titleKey: 'ghi.history.claimsHistory',
        titleDefault: 'Claims History',
        subtitleKey: 'ghi.history.claimsSubtitle',
        subtitleDefault: 'Previous claims details',
        icon: <ClipboardList />,
    },
    LIVESCONFIG: {
        titleKey: 'ghi.history.livesConfig',
        titleDefault: 'Lives Statistics',
        subtitleKey: 'ghi.history.livesSubtitle',
        subtitleDefault: 'Member count and configuration',
        icon: <Users />,
    },
}

/** Convert UPPER_CASE or camelCase section names to readable titles */
const humanize = (str: string): string =>
    str
        .replace(/([a-z\d])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ')

// =============================================================================
// Inner Content (needs ProductConfigProvider)
// =============================================================================

const PreviousPolicyContent: React.FC<UWPreviousPolicySubTabProps> = ({
    groupId,
    productId,
}) => {
    const { t } = useTranslation()
    const { config, loadConfig, loading: configLoading } = useProductConfig()

    useEffect(() => {
        loadConfig(productId, GHI_PRODUCT.LOB, GHI_PRODUCT.SUBLOB)
    }, [productId, loadConfig])

    const { data: attrData, isLoading: isLoadingAttr } =
        useGHIQuotationAttribute(groupId, [GHI_ATTRIBUTE_TYPES.PREVIOUS_POLICY])

    const values: Record<string, string> = useMemo(() => {
        if (!attrData || !Array.isArray(attrData)) return {}
        const attr = attrData.find(
            (a: { attributetype: string; data: Record<string, unknown> }) =>
                a.attributetype === GHI_ATTRIBUTE_TYPES.PREVIOUS_POLICY
        )
        if (!attr?.data) return {}
        // Flatten all keys from the attribute data into a single record
        const flat: Record<string, string> = {}
        Object.entries(attr.data).forEach(([key, val]) => {
            if (val !== null && val !== undefined) {
                flat[key] = String(val)
            }
        })
        return flat
    }, [attrData])

    // Dynamically discover sections from product config keywords + data keys
    const { sectionOrder, unmatchedEntries } = useMemo(() => {
        if (!config || Object.keys(values).length === 0)
            return {
                sectionOrder: [] as string[],
                unmatchedEntries: [] as { key: string; value: string }[],
            }

        const kwToSection = new Map<string, string>()
        const sectionOrderMap = new Map<string, number>()

        config.keywords.forEach((kw) => {
            kwToSection.set(kw.keyword, kw.keywordsection)
            if (!sectionOrderMap.has(kw.keywordsection)) {
                let order = 999
                if (kw.metadata) {
                    try {
                        const meta =
                            typeof kw.metadata === 'string'
                                ? JSON.parse(kw.metadata)
                                : kw.metadata
                        if (meta.sectionorder != null)
                            order = Number(meta.sectionorder)
                    } catch {
                        /* ignore */
                    }
                }
                sectionOrderMap.set(kw.keywordsection, order)
            }
        })

        const sectionSet = new Set<string>()
        const matchedKeys = new Set<string>()
        Object.keys(values).forEach((key) => {
            const section = kwToSection.get(key)
            if (section) {
                sectionSet.add(section)
                matchedKeys.add(key)
            }
        })

        const sorted = Array.from(sectionSet).sort(
            (a, b) =>
                (sectionOrderMap.get(a) ?? 999) -
                (sectionOrderMap.get(b) ?? 999)
        )

        const unmatched = Object.entries(values)
            .filter(([key]) => !matchedKeys.has(key))
            .map(([key, value]) => ({ key, value }))

        return { sectionOrder: sorted, unmatchedEntries: unmatched }
    }, [config, values])

    if (isLoadingAttr || configLoading)
        return <SectionLoader size="md" padding="lg" />
    if (!config) return <SectionLoader size="md" padding="lg" />

    const hasData = Object.keys(values).length > 0

    if (!hasData) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <FileQuestion className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                </div>
                <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t('ghi.uw.noPreviousPolicy', 'No Previous Policy Data')}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm">
                    {t(
                        'ghi.uw.noPreviousPolicyDesc',
                        'Previous policy details are only available for rollover and renewal quotations.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {sectionOrder.map((section) => {
                const meta = SECTION_META[section]
                return (
                    <Section
                        key={section}
                        icon={meta?.icon ?? <FileText />}
                        title={
                            meta
                                ? t(meta.titleKey, meta.titleDefault)
                                : humanize(section)
                        }
                        subtitle={
                            meta?.subtitleKey
                                ? t(meta.subtitleKey, meta.subtitleDefault)
                                : undefined
                        }
                    >
                        <DynamicSectionRenderer
                            sections={[section]}
                            values={values}
                            onChange={() => {}}
                            columns={3}
                            readOnly={true}
                            nestedYesNoMode={true}
                        />
                    </Section>
                )
            })}

            {unmatchedEntries.length > 0 && (
                <Section
                    icon={<FileText />}
                    title={t('ghi.uw.additionalDetails', 'Additional Details')}
                >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                        {unmatchedEntries.map(({ key, value }) => (
                            <InfoItem
                                key={key}
                                label={humanize(key)}
                                value={value || '-'}
                            />
                        ))}
                    </div>
                </Section>
            )}
        </div>
    )
}

// =============================================================================
// Outer Wrapper (provides ProductConfigProvider)
// =============================================================================

export const UWPreviousPolicySubTab: React.FC<UWPreviousPolicySubTabProps> = (
    props
) => (
    <ProductConfigProvider>
        <PreviousPolicyContent {...props} />
    </ProductConfigProvider>
)
