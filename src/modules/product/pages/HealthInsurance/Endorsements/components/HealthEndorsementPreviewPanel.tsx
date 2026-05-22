/**
 * HealthEndorsementPreviewPanel
 * Review panel showing endorsement summary with before/after comparison.
 */
import React from 'react'
import { ArrowRight, TrendingUp, TrendingDown } from 'lucide-react'

import type { HealthEndorsementType } from '../../types/health.types'
import {
    HEALTH_ENDORSEMENT_TYPE_CONFIG,
    HEALTH_ENDORSEMENT_FIELD_LABELS,
    DEMO_CREATE_POLICY,
} from '../constants/healthEndorsementCreate.constants'

const formatCurrency = (n: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(n)

// Map of field keys to their current (before) values from demo policy
const CURRENT_VALUES: Partial<
    Record<HealthEndorsementType, Record<string, string>>
> = {
    SUM_INSURED_ENHANCEMENT: {
        newSumInsured: `₹${(DEMO_CREATE_POLICY.sumInsured / 100000).toFixed(0)}L`,
    },
    SUM_INSURED_REDUCTION: {
        newSumInsured: `₹${(DEMO_CREATE_POLICY.sumInsured / 100000).toFixed(0)}L`,
    },
    PLAN_UPGRADE: { newPlanTier: DEMO_CREATE_POLICY.planTier },
    PLAN_DOWNGRADE: { newPlanTier: DEMO_CREATE_POLICY.planTier },
    ROOM_CATEGORY_CHANGE: { newRoomCategory: DEMO_CREATE_POLICY.roomCategory },
    ZONE_CHANGE: {
        newZone: DEMO_CREATE_POLICY.zone,
        newCity: DEMO_CREATE_POLICY.city,
    },
    ADDRESS_CHANGE: {
        newAddress: DEMO_CREATE_POLICY.address,
        city: DEMO_CREATE_POLICY.city,
        state: DEMO_CREATE_POLICY.state,
        pincode: DEMO_CREATE_POLICY.pincode,
    },
    NAME_CORRECTION: { correctedName: DEMO_CREATE_POLICY.policyHolderName },
    NOMINEE_CHANGE: {
        nomineeName: DEMO_CREATE_POLICY.nomineeName,
        nomineeRelationship: DEMO_CREATE_POLICY.nomineeRelationship,
        nomineeDob: DEMO_CREATE_POLICY.nomineeDob,
    },
    CONTACT_UPDATE: {
        newMobile: DEMO_CREATE_POLICY.mobile,
        newEmail: DEMO_CREATE_POLICY.email,
    },
}

interface IProps {
    endorsementType: HealthEndorsementType | null
    formData: Record<string, unknown>
    additionalPremium: number
    refundPremium: number
}

export const HealthEndorsementPreviewPanel: React.FC<IProps> = ({
    endorsementType,
    formData,
    additionalPremium,
    refundPremium,
}) => {
    if (!endorsementType) return null

    const typeConfig = HEALTH_ENDORSEMENT_TYPE_CONFIG[endorsementType]
    const fieldLabels = HEALTH_ENDORSEMENT_FIELD_LABELS[endorsementType] ?? {}
    const currentVals = CURRENT_VALUES[endorsementType] ?? {}

    const formatValue = (_key: string, val: unknown): string => {
        if (Array.isArray(val)) return val.join(', ')
        if (typeof val === 'boolean') return val ? 'Yes' : 'No'
        if (typeof val === 'number') return val.toLocaleString('en-IN')
        return String(val ?? '—')
    }

    const displayFields = Object.entries(formData)
        .filter(
            ([k, v]) =>
                fieldLabels[k] && v !== undefined && v !== '' && v !== null
        )
        .map(([k, v]) => ({
            key: k,
            label: fieldLabels[k],
            value: formatValue(k, v),
            oldValue: currentVals[k] ?? null,
        }))

    const hasBeforeAfter = displayFields.some((f) => f.oldValue !== null)

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
            {/* Type header */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60 flex items-center gap-2">
                <typeConfig.Icon className="w-4 h-4 text-primary-500 flex-shrink-0" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {typeConfig.label}
                </p>
                {typeConfig.hasPremiumImpact && (
                    <span className="ml-auto text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                        Financial
                    </span>
                )}
            </div>

            {/* Before/After comparison or simple field values */}
            {displayFields.length > 0 && (
                <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {hasBeforeAfter && (
                        <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 py-2 text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/30">
                            <span>Current</span>
                            <span className="px-3" />
                            <span className="text-right">New</span>
                        </div>
                    )}
                    {displayFields.map(({ key, label, value, oldValue }) => (
                        <div key={key} className="px-4 py-2.5">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                                {label}
                            </p>
                            {oldValue !== null ? (
                                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-0">
                                    <span className="text-sm text-red-500 dark:text-red-400 line-through truncate">
                                        {oldValue}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 mx-2 flex-shrink-0" />
                                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 text-right truncate">
                                        {value}
                                    </span>
                                </div>
                            ) : (
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {value}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Premium impact */}
            {additionalPremium > 0 && (
                <div className="flex items-center justify-between px-4 py-2.5 text-sm bg-rose-50 dark:bg-rose-900/10 border-t border-rose-100 dark:border-rose-800/40">
                    <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                        <TrendingUp className="w-3.5 h-3.5" />
                        Additional Premium
                    </span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                        +{formatCurrency(additionalPremium)}
                    </span>
                </div>
            )}
            {refundPremium > 0 && (
                <div className="flex items-center justify-between px-4 py-2.5 text-sm bg-emerald-50 dark:bg-emerald-900/10 border-t border-emerald-100 dark:border-emerald-800/40">
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <TrendingDown className="w-3.5 h-3.5" />
                        Refund Premium
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(refundPremium)}
                    </span>
                </div>
            )}
        </div>
    )
}
