import { Calendar, DollarSign, Users, Briefcase, Shield } from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { InfoItem } from '@/components/ui/InfoItem'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_OCCUPATION_CLASS_LABELS, GTL_SA_TYPES } from '../constants/gtl'
import type { IGTLUWQuoteData, GTLEditDrawerType } from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IUWPolicyConfigSubTabProps {
    quoteData: IGTLUWQuoteData
    onOpenEditDrawer: (type: GTLEditDrawerType) => void
}

// =============================================================================
// Helpers
// =============================================================================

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

export const UWPolicyConfigSubTab: React.FC<IUWPolicyConfigSubTabProps> = ({
    quoteData,
    onOpenEditDrawer,
}) => {
    const { t } = useTranslation()

    const hasAnyPolicyConfig = [
        quoteData.policyStartDate,
        quoteData.policyEndDate,
        quoteData.effectiveDate,
        quoteData.fundingType,
        quoteData.businessType,
        quoteData.schemeType,
    ].some(isFilledValue)

    const hasAnySaConfig = [
        quoteData.saType,
        quoteData.totalSA,
        quoteData.freeCoverLimit,
        quoteData.saMultiplier,
    ].some(isFilledValue)

    const hasAnyGroupProfile = [
        quoteData.totalLives,
        quoteData.avgSalary,
        quoteData.avgAge,
        quoteData.industryType,
        quoteData.industryCategory,
    ].some(isFilledValue)

    const hasOccupationMix =
        quoteData.occupationClassMix &&
        Object.keys(quoteData.occupationClassMix).length > 0
    const hasCoverageFlags =
        quoteData.coverageFlags && quoteData.coverageFlags.length > 0

    return (
        <div className="space-y-6">
            {/* Policy Configuration */}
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
                            label="Funding Type"
                            value={displayValue(quoteData.fundingType)}
                        />
                        <FilledInfoItem
                            label="Business Type"
                            value={displayValue(quoteData.businessType)}
                        />
                        <FilledInfoItem
                            label="Scheme Type"
                            value={displayValue(quoteData.schemeType)}
                        />
                    </div>
                ) : (
                    <p className="text-sm text-slate-400 dark:text-slate-500">
                        {t(
                            'gtl.uw.noPolicyConfig',
                            'No policy configuration data yet. Click Edit to configure.'
                        )}
                    </p>
                )}
            </SectionCard>

            {/* Sum Assured Configuration */}
            {hasAnySaConfig && (
                <SectionCard
                    icon={DollarSign}
                    variant="emerald"
                    title="Sum Assured Configuration"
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
                            label="SA Type"
                            value={
                                GTL_SA_TYPES[
                                    quoteData.saType as keyof typeof GTL_SA_TYPES
                                ] ?? quoteData.saType
                            }
                        />
                        <FilledInfoItem
                            label="Total Sum Assured"
                            value={
                                quoteData.totalSA
                                    ? formatCurrency(quoteData.totalSA)
                                    : ''
                            }
                        />
                        <FilledInfoItem
                            label="Free Cover Limit"
                            value={
                                quoteData.freeCoverLimit
                                    ? formatCurrency(quoteData.freeCoverLimit)
                                    : ''
                            }
                        />
                        {quoteData.saMultiplier > 0 && (
                            <InfoItem
                                label="SA Multiplier"
                                value={`${quoteData.saMultiplier}x Salary`}
                            />
                        )}
                    </div>
                </SectionCard>
            )}

            {/* Group Profile */}
            {hasAnyGroupProfile && (
                <SectionCard
                    icon={Users}
                    variant="secondary"
                    title="Group Profile"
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
                            label="Total Lives"
                            value={displayValue(quoteData.totalLives)}
                        />
                        <FilledInfoItem
                            label="Average Salary"
                            value={
                                quoteData.avgSalary
                                    ? formatCurrency(quoteData.avgSalary)
                                    : ''
                            }
                        />
                        <FilledInfoItem
                            label="Average Age"
                            value={
                                quoteData.avgAge
                                    ? `${quoteData.avgAge.toFixed(1)} yrs`
                                    : ''
                            }
                        />
                        <FilledInfoItem
                            label="Industry Type"
                            value={displayValue(quoteData.industryType)}
                        />
                        <FilledInfoItem
                            label="Industry Category"
                            value={displayValue(quoteData.industryCategory)}
                        />
                    </div>
                </SectionCard>
            )}

            {/* Occupation Class Mix */}
            {hasOccupationMix && (
                <SectionCard
                    icon={Briefcase}
                    variant="amber"
                    title="Occupation Class Distribution"
                >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(quoteData.occupationClassMix).map(
                            ([cls, count]) => (
                                <div
                                    key={cls}
                                    className="rounded-xl bg-slate-50 dark:bg-slate-700/50 p-3 text-center"
                                >
                                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                                        {count}
                                    </span>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                        {GTL_OCCUPATION_CLASS_LABELS[cls] ??
                                            cls}
                                    </p>
                                </div>
                            )
                        )}
                    </div>
                </SectionCard>
            )}

            {/* Coverage / Rider Flags */}
            {hasCoverageFlags && (
                <SectionCard
                    icon={Shield}
                    variant="emerald"
                    title="Coverage & Rider Flags"
                >
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
                        {quoteData.coverageFlags.map((flag) => (
                            <div
                                key={flag.code}
                                className="flex items-center justify-between gap-2"
                            >
                                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    {flag.label || flag.code}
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
