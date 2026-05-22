import React from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { EndorsementPremiumPreview } from './EndorsementPremiumPreview'
import { GHI_ENDORSEMENT_TYPE_LABELS } from '../../types/ghiEndorsement.types'
import type {
    IGHIEndorsementMember,
    IGHIEndorsementPremiumImpact,
    GHIEndorsementType,
} from '../../types/ghiEndorsement.types'

interface IEndorsementStepPreviewProps {
    selectedType: GHIEndorsementType | null
    effectiveDate: string
    members: IGHIEndorsementMember[]
    premiumImpact: IGHIEndorsementPremiumImpact | null
    isLoading: boolean
}

export const EndorsementStepPreview: React.FC<IEndorsementStepPreviewProps> = ({
    selectedType,
    effectiveDate,
    members,
    premiumImpact,
    isLoading,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            {/* Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('endorsement.type', 'Type')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {selectedType
                            ? GHI_ENDORSEMENT_TYPE_LABELS[selectedType]
                            : '-'}
                    </p>
                </div>
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('endorsement.effectiveDate', 'Effective Date')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {effectiveDate || '-'}
                    </p>
                </div>
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('endorsement.memberCount', 'Members')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {members.length}
                    </p>
                </div>
            </div>

            {/* Premium Impact */}
            <EndorsementPremiumPreview
                premiumImpact={premiumImpact}
                isLoading={isLoading}
            />

            {/* Members Summary */}
            {members.length > 0 && (
                <div>
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        {t('endorsement.memberSummary', 'Members Summary')}
                    </h4>
                    <div className="space-y-1">
                        {members.map((m) => (
                            <div
                                key={m.serialNo}
                                className="flex items-center justify-between py-1.5 text-sm"
                            >
                                <span className="text-gray-700 dark:text-gray-300">
                                    {m.serialNo}.{' '}
                                    {m.memberData.insuredName ||
                                        t('ghi.endorsement.unnamed', 'Unnamed')}
                                </span>
                                <span
                                    className={clsx(
                                        'text-xs px-2 py-0.5 rounded-full font-medium',
                                        m.action === 'ADD'
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                            : m.action === 'DELETE'
                                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                    )}
                                >
                                    {m.action}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
