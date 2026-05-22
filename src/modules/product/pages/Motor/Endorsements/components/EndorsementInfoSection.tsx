import React from 'react'
import { FileText, TrendingDown, TrendingUp } from 'lucide-react'

import { formatCurrencyByCode } from '@/constants/currency'
import { formatDate } from '@/utils/formatters'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorEndorsement } from '../../types/motor.types'
import { ENDORSEMENT_TYPE_CONFIG } from '../constants/endorsement.constants'
import { EndorsementStatusBadge } from './EndorsementStatusBadge'

interface IEndorsementInfoSectionProps {
    endorsement: IMotorEndorsement
}

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

export const EndorsementInfoSection: React.FC<IEndorsementInfoSectionProps> = ({
    endorsement,
}) => {
    const { t } = useTranslation()
    const hasChanges = Object.keys(endorsement.changesSummary).length > 0

    return (
        <div className="space-y-5">
            {/* Header card */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                            {t('motor.endorsement.type', 'Endorsement Type')}
                        </p>
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {ENDORSEMENT_TYPE_CONFIG[
                                endorsement.endorsementType
                            ]?.label ?? endorsement.endorsementType}
                        </p>
                    </div>
                    <EndorsementStatusBadge
                        status={endorsement.endorsementStatus}
                    />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mb-0.5">
                            {t('motor.endorsement.requestDate', 'Request Date')}
                        </p>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                            {formatDate(endorsement.requestDate)}
                        </p>
                    </div>
                    {endorsement.effectiveDate && (
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 text-xs mb-0.5">
                                {t(
                                    'motor.endorsement.effectiveDate',
                                    'Effective Date'
                                )}
                            </p>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                                {formatDate(endorsement.effectiveDate)}
                            </p>
                        </div>
                    )}
                    <div>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mb-0.5">
                            {t('motor.endorsement.requestedBy', 'Requested By')}
                        </p>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                            {endorsement.requestedBy}
                        </p>
                    </div>
                    {endorsement.approvedBy && (
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 text-xs mb-0.5">
                                {t(
                                    'motor.endorsement.approvedBy',
                                    'Approved By'
                                )}
                            </p>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                                {endorsement.approvedBy}
                            </p>
                        </div>
                    )}
                </div>

                {endorsement.description && (
                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" />
                            {t('motor.endorsement.description', 'Description')}
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                            {endorsement.description}
                        </p>
                    </div>
                )}
            </div>

            {/* Change summary table */}
            {hasChanges && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'motor.endorsement.changesSummary',
                                'Changes Summary'
                            )}
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-700/50">
                                    <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/3">
                                        {t('motor.endorsement.field', 'Field')}
                                    </th>
                                    <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/3">
                                        {t(
                                            'motor.endorsement.before',
                                            'Before'
                                        )}
                                    </th>
                                    <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider w-1/3">
                                        {t('motor.endorsement.after', 'After')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {Object.entries(endorsement.changesSummary).map(
                                    ([field, { from, to }]) => (
                                        <tr
                                            key={field}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                        >
                                            <td className="px-5 py-3 font-medium text-slate-700 dark:text-slate-300">
                                                {field}
                                            </td>
                                            <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                                                {from}
                                            </td>
                                            <td className="px-5 py-3 text-emerald-700 dark:text-emerald-400 font-medium">
                                                {to}
                                            </td>
                                        </tr>
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Premium impact */}
            {(endorsement.additionalPremium > 0 ||
                endorsement.refundPremium > 0) && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">
                        {t('motor.endorsement.premiumImpact', 'Premium Impact')}
                    </h3>
                    <div className="flex flex-wrap gap-4">
                        {endorsement.additionalPremium > 0 && (
                            <div className="flex items-center gap-2">
                                <TrendingUp className="w-4 h-4 text-emerald-500" />
                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                    {t(
                                        'motor.endorsement.additionalPremium',
                                        'Additional Premium'
                                    )}
                                    :
                                </span>
                                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                    +{fmt(endorsement.additionalPremium)}
                                </span>
                            </div>
                        )}
                        {endorsement.refundPremium > 0 && (
                            <div className="flex items-center gap-2">
                                <TrendingDown className="w-4 h-4 text-red-500" />
                                <span className="text-sm text-slate-600 dark:text-slate-400">
                                    {t(
                                        'motor.endorsement.refundPremium',
                                        'Refund Premium'
                                    )}
                                    :
                                </span>
                                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                                    -{fmt(endorsement.refundPremium)}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
