import React, { useMemo } from 'react'
import { Calendar, DollarSign, Users, MapPin, Shield } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrency } from '@/constants/currency'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/SectionCard'
import { InfoItem } from '@/components/ui/InfoItem'
import type { ProductKeywordValue } from '@/services/productConfig/types'
import type { EditDrawerType, IUWQuoteData } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWPolicyConfigSubTabProps {
    quoteData: IUWQuoteData
    onOpenEditDrawer: (type: EditDrawerType) => void
    keywordValues?: Record<string, ProductKeywordValue[]>
}

// =============================================================================
// Helpers
// =============================================================================

function formatLabel(key: string): string {
    return key
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/^\w/, (c) => c.toUpperCase())
}

function resolveKeyword(
    keywordValues: Record<string, ProductKeywordValue[]> | undefined,
    keyword: string,
    code: string
): string {
    if (!code) return ''
    if (!keywordValues) return code
    const values = keywordValues[keyword]
    if (!values) return code
    const match = values.find((v) => v.keywordvalue === code)
    return match?.keyworddisplay || code
}

function displayValue(val: unknown): string {
    if (val == null || val === '') return ''
    return String(val)
}

function isFilledValue(val: unknown): boolean {
    if (typeof val === 'number') return true
    return val != null && val !== ''
}

const FilledInfoItem: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => {
    if (!value) return null
    return <InfoItem label={label} value={value} />
}

// =============================================================================
// Component
// =============================================================================

export const UWPolicyConfigSubTab: React.FC<UWPolicyConfigSubTabProps> = ({
    quoteData,
    onOpenEditDrawer,
    keywordValues,
}) => {
    const { t } = useTranslation()

    const siSlabs = useMemo(() => {
        if (!quoteData.prSI || quoteData.prSI.length === 0) return []
        return quoteData.prSI.map((slab, idx) => ({
            label: `SI Slab ${idx + 1}`,
            value: formatCurrency(slab),
        }))
    }, [quoteData.prSI])

    const hasAnyPolicyConfig = [
        quoteData.policyStartDate,
        quoteData.policyEndDate,
        quoteData.effectiveDate,
        quoteData.planType,
        quoteData.fundingType,
        quoteData.businessType,
    ].some(isFilledValue)

    const hasAnySiRating =
        [quoteData.siType, quoteData.basisOfRating, quoteData.calcMethod].some(
            isFilledValue
        ) ||
        quoteData.avgSI > 0 ||
        siSlabs.length > 0

    const hasAnyFamilyData = [
        quoteData.familyDefinition,
        quoteData.totalLives,
        quoteData.noEmployees,
        quoteData.noSpouse,
        quoteData.noChildren,
        quoteData.noParents,
    ].some(isFilledValue)

    const hasAnyIndustryData = [
        quoteData.industryType,
        quoteData.industryCategory,
        quoteData.location,
        quoteData.renewalCount,
    ].some(isFilledValue)

    const hasCoverageFlags =
        quoteData.coverageFlags && quoteData.coverageFlags.length > 0

    return (
        <div className="space-y-6">
            {/* Policy Configuration — always show with Edit so users can add missing data */}
            <SectionCard
                icon={Calendar}
                title="Policy Configuration"
                headerAction={
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => onOpenEditDrawer('policyConfig')}
                    >
                        {t('common.edit', 'Edit')}
                    </Button>
                }
            >
                {hasAnyPolicyConfig ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                        <FilledInfoItem
                            label="Policy Start Date"
                            value={displayValue(quoteData.policyStartDate)}
                        />
                        <FilledInfoItem
                            label="Policy End Date"
                            value={displayValue(quoteData.policyEndDate)}
                        />
                        <FilledInfoItem
                            label="Effective Date"
                            value={displayValue(quoteData.effectiveDate)}
                        />
                        <FilledInfoItem
                            label="Plan Type"
                            value={resolveKeyword(
                                keywordValues,
                                'PLANTYPE',
                                quoteData.planType
                            )}
                        />
                        <FilledInfoItem
                            label="Funding Type"
                            value={resolveKeyword(
                                keywordValues,
                                'FUNDINGTYPE',
                                quoteData.fundingType
                            )}
                        />
                        <FilledInfoItem
                            label="Business Type"
                            value={resolveKeyword(
                                keywordValues,
                                'BUSINESSTYPE',
                                quoteData.businessType
                            )}
                        />
                    </div>
                ) : (
                    <p className="text-sm text-slate-400 dark:text-slate-500">
                        {t(
                            'ghi.uw.noPolicyConfig',
                            'No policy configuration data yet. Click Edit to configure.'
                        )}
                    </p>
                )}
            </SectionCard>

            {/* Sum Insured & Rating */}
            {hasAnySiRating && (
                <SectionCard
                    icon={DollarSign}
                    title="Sum Insured & Rating"
                    headerAction={
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => onOpenEditDrawer('policyConfig')}
                        >
                            {t('common.edit', 'Edit')}
                        </Button>
                    }
                >
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                        <FilledInfoItem
                            label="SI Type"
                            value={resolveKeyword(
                                keywordValues,
                                'SITYPE',
                                quoteData.siType
                            )}
                        />
                        <FilledInfoItem
                            label="Basis Of Rating"
                            value={resolveKeyword(
                                keywordValues,
                                'BASISOFRATING',
                                quoteData.basisOfRating
                            )}
                        />
                        <FilledInfoItem
                            label="Calculation Method"
                            value={resolveKeyword(
                                keywordValues,
                                'CALCMETHOD',
                                quoteData.calcMethod
                            )}
                        />
                        <FilledInfoItem
                            label="Average SI"
                            value={
                                quoteData.avgSI
                                    ? formatCurrency(quoteData.avgSI)
                                    : ''
                            }
                        />
                        {siSlabs.map((slab) => (
                            <InfoItem
                                key={slab.label}
                                label={slab.label}
                                value={slab.value}
                            />
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* Family & Employee Details */}
            {hasAnyFamilyData && (
                <SectionCard
                    icon={Users}
                    title="Family & Employee Details"
                    headerAction={
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => onOpenEditDrawer('policyConfig')}
                        >
                            {t('common.edit', 'Edit')}
                        </Button>
                    }
                >
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                        <FilledInfoItem
                            label="Family Definition"
                            value={resolveKeyword(
                                keywordValues,
                                'FAMILYDEFINITION',
                                quoteData.familyDefinition
                            )}
                        />
                        <FilledInfoItem
                            label="Total Lives"
                            value={displayValue(quoteData.totalLives)}
                        />
                        <FilledInfoItem
                            label="No. of Employees"
                            value={displayValue(quoteData.noEmployees)}
                        />
                        <FilledInfoItem
                            label="No. of Spouses"
                            value={displayValue(quoteData.noSpouse)}
                        />
                        <FilledInfoItem
                            label="No. of Children"
                            value={displayValue(quoteData.noChildren)}
                        />
                        <FilledInfoItem
                            label="No. of Parents"
                            value={displayValue(quoteData.noParents)}
                        />
                    </div>
                </SectionCard>
            )}

            {/* Industry & Location */}
            {hasAnyIndustryData && (
                <SectionCard
                    icon={MapPin}
                    title="Industry & Location"
                    headerAction={
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => onOpenEditDrawer('policyConfig')}
                        >
                            {t('common.edit', 'Edit')}
                        </Button>
                    }
                >
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                        <FilledInfoItem
                            label="Industry Type"
                            value={resolveKeyword(
                                keywordValues,
                                'INDUSTRYTYPE',
                                quoteData.industryType
                            )}
                        />
                        <FilledInfoItem
                            label="Industry Category"
                            value={resolveKeyword(
                                keywordValues,
                                'INDUSTRYCATEGORY',
                                quoteData.industryCategory
                            )}
                        />
                        <FilledInfoItem
                            label="Location"
                            value={resolveKeyword(
                                keywordValues,
                                'LOCATION',
                                quoteData.location
                            )}
                        />
                        <FilledInfoItem
                            label="Renewal Count"
                            value={displayValue(quoteData.renewalCount)}
                        />
                    </div>
                </SectionCard>
            )}

            {/* Coverage Flags — show all flags with Y/N status */}
            {hasCoverageFlags && (
                <SectionCard icon={Shield} title="Coverage Flags">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
                        {quoteData.coverageFlags.map((flag) => (
                            <div
                                key={flag.code}
                                className="flex items-center justify-between gap-2"
                            >
                                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    {flag.label || formatLabel(flag.code)}
                                </span>
                                <Badge
                                    variant={
                                        flag.isEnabled ? 'success' : 'default'
                                    }
                                    size="xs"
                                >
                                    {flag.isEnabled ? 'Y' : 'N'}
                                </Badge>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}
        </div>
    )
}
