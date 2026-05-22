import React from 'react'
import { TrendingDown, TrendingUp, Minus } from 'lucide-react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { MotorEndorsementType } from '../../types/motor.types'
import {
    ENDORSEMENT_TYPE_CONFIG,
    ENDORSEMENT_FIELD_LABELS,
} from '../constants/endorsement.constants'
import { EndorsementStatusBadge } from './EndorsementStatusBadge'

interface IEndorsementPreviewPanelProps {
    endorsementType?: MotorEndorsementType | null
    changesSummary?: Record<string, { from: string; to: string }>
    additionalPremium?: number
    refundPremium?: number
    formData?: Record<string, unknown>
}

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

const humaniseKey = (
    type: MotorEndorsementType | null | undefined,
    key: string
): string => {
    if (type && ENDORSEMENT_FIELD_LABELS[type]?.[key]) {
        return ENDORSEMENT_FIELD_LABELS[type][key]
    }
    // camelCase → Title Case fallback
    return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
        .trim()
}

export const EndorsementPreviewPanel: React.FC<
    IEndorsementPreviewPanelProps
> = ({
    endorsementType,
    changesSummary,
    additionalPremium = 0,
    refundPremium = 0,
    formData,
}) => {
    const { t } = useTranslation()

    const hasChangesSummary =
        changesSummary && Object.keys(changesSummary).length > 0
    const hasFormData = formData && Object.keys(formData).length > 0
    const hasPremiumImpact = additionalPremium > 0 || refundPremium > 0

    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-4">
            {/* Type badge */}
            {endorsementType && (
                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {t('motor.endorsement.type', 'Type')}:
                    </span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {ENDORSEMENT_TYPE_CONFIG[endorsementType]?.label ??
                            endorsementType}
                    </span>
                </div>
            )}

            {/* Before/after changes from changesSummary */}
            {hasChangesSummary && (
                <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                        {t('motor.endorsement.changesSummary', 'Changes')}
                    </p>
                    <div className="space-y-2">
                        {Object.entries(changesSummary).map(
                            ([field, { from, to }]) => (
                                <div
                                    key={field}
                                    className="flex items-start gap-2 text-sm"
                                >
                                    <span className="min-w-[120px] text-slate-600 dark:text-slate-400 font-medium">
                                        {field}
                                    </span>
                                    <span className="text-slate-400 dark:text-slate-500 line-through">
                                        {from}
                                    </span>
                                    <span className="text-slate-300 dark:text-slate-600">
                                        →
                                    </span>
                                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                        {to}
                                    </span>
                                </div>
                            )
                        )}
                    </div>
                </div>
            )}

            {/* Form data preview (wizard step 3) */}
            {!hasChangesSummary && hasFormData && (
                <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                        {t(
                            'motor.endorsement.enteredDetails',
                            'Entered Details'
                        )}
                    </p>
                    <div className="space-y-1.5">
                        {Object.entries(formData)
                            .filter(
                                ([, v]) =>
                                    v !== '' &&
                                    v !== null &&
                                    v !== undefined &&
                                    v !== false
                            )
                            .map(([key, value]) => (
                                <div key={key} className="flex gap-2 text-sm">
                                    <span className="min-w-[140px] text-slate-500 dark:text-slate-400">
                                        {humaniseKey(endorsementType, key)}
                                    </span>
                                    <span className="text-slate-800 dark:text-slate-200 font-medium">
                                        {Array.isArray(value)
                                            ? (value as string[]).join(', ')
                                            : String(value)}
                                    </span>
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* Premium impact */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-600">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    {t('motor.endorsement.premiumImpact', 'Premium Impact')}
                </p>
                {hasPremiumImpact ? (
                    <div className="space-y-1.5">
                        {additionalPremium > 0 && (
                            <div className="flex items-center gap-2 text-sm">
                                <TrendingUp className="w-4 h-4 text-emerald-500" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    {t(
                                        'motor.endorsement.additionalPremium',
                                        'Additional Premium'
                                    )}
                                </span>
                                <span className="ml-auto font-semibold text-emerald-600 dark:text-emerald-400">
                                    +{fmt(additionalPremium)}
                                </span>
                            </div>
                        )}
                        {refundPremium > 0 && (
                            <div className="flex items-center gap-2 text-sm">
                                <TrendingDown className="w-4 h-4 text-red-500" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    {t(
                                        'motor.endorsement.refundPremium',
                                        'Refund Premium'
                                    )}
                                </span>
                                <span className="ml-auto font-semibold text-red-600 dark:text-red-400">
                                    -{fmt(refundPremium)}
                                </span>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
                        <Minus className="w-4 h-4" />
                        {t('motor.endorsement.noImpact', 'No premium impact')}
                    </div>
                )}
            </div>

            {/* Status placeholder for wizard */}
            {!changesSummary && !formData && (
                <EndorsementStatusBadge status="PENDING" size="sm" />
            )}
        </div>
    )
}
