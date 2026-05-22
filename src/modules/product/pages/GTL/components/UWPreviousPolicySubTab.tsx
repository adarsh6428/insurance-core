import { FileText, FileQuestion } from 'lucide-react'
import React, { useEffect, useMemo } from 'react'

import {
    DynamicSectionRenderer,
    Section,
} from '@/components/shared/DynamicSectionRenderer'
import { InfoItem } from '@/components/ui/InfoItem'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'

import { GTL_ATTRIBUTE_TYPES, GTL_PRODUCT } from '../constants/gtl'
import { useGTLQuotationAttribute } from '../hooks/queries/useGTLQueries'

// =============================================================================
// Types
// =============================================================================

interface IUWPreviousPolicySubTabProps {
    groupId: string
    productId: number
}

// =============================================================================
// Helpers
// =============================================================================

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
// Inner Content
// =============================================================================

const PreviousPolicyContent: React.FC<IUWPreviousPolicySubTabProps> = ({
    groupId,
    productId,
}) => {
    const { t } = useTranslation()
    const { config, loadConfig, loading: configLoading } = useProductConfig()

    useEffect(() => {
        loadConfig(productId, GTL_PRODUCT.LOB, GTL_PRODUCT.SUBLOB)
    }, [productId, loadConfig])

    const { data: attrData, isLoading: isLoadingAttr } =
        useGTLQuotationAttribute(groupId, [GTL_ATTRIBUTE_TYPES.PREVIOUS_POLICY])

    const values: Record<string, string> = useMemo(() => {
        if (!attrData || !Array.isArray(attrData)) return {}
        const attr = attrData.find(
            (a: { attributetype: string; data: Record<string, unknown> }) =>
                a.attributetype === GTL_ATTRIBUTE_TYPES.PREVIOUS_POLICY
        )
        if (!attr?.data) return {}
        const flat: Record<string, string> = {}
        Object.entries(attr.data).forEach(([key, val]) => {
            if (val !== null && val !== undefined) {
                flat[key] = String(val)
            }
        })
        return flat
    }, [attrData])

    const { sectionOrder, unmatchedEntries } = useMemo(() => {
        if (!config || Object.keys(values).length === 0)
            return {
                sectionOrder: [] as string[],
                unmatchedEntries: [] as { key: string; value: string }[],
            }
        const kwToSection = new Map<string, string>()
        config.keywords.forEach((kw) => {
            kwToSection.set(kw.keyword, kw.keywordsection)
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
        const sorted = Array.from(sectionSet)
        const unmatched = Object.entries(values)
            .filter(([key]) => !matchedKeys.has(key))
            .map(([key, value]) => ({ key, value }))
        return { sectionOrder: sorted, unmatchedEntries: unmatched }
    }, [config, values])

    if (isLoadingAttr || configLoading)
        return <SectionLoader size="md" padding="lg" />
    if (!config) return <SectionLoader size="md" padding="lg" />

    if (Object.keys(values).length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <FileQuestion className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                </div>
                <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t('gtl.uw.noPreviousPolicy', 'No Previous Policy Data')}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm">
                    {t(
                        'gtl.uw.noPreviousPolicyDesc',
                        'Previous policy details are only available for rollover and renewal quotations.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {sectionOrder.map((section) => (
                <Section
                    key={section}
                    icon={<FileText />}
                    title={humanize(section)}
                >
                    <DynamicSectionRenderer
                        sections={[section]}
                        values={values}
                        onChange={() => {}}
                        columns={3}
                        readOnly
                        nestedYesNoMode
                    />
                </Section>
            ))}
            {unmatchedEntries.length > 0 && (
                <Section
                    icon={<FileText />}
                    title={t('gtl.uw.additionalDetails', 'Additional Details')}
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
// Component
// =============================================================================

export const UWPreviousPolicySubTab: React.FC<IUWPreviousPolicySubTabProps> = (
    props
) => (
    <ProductConfigProvider>
        <PreviousPolicyContent {...props} />
    </ProductConfigProvider>
)
