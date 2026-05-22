import React from 'react'
import { clsx } from 'clsx'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import { EndorsementStatusBadge } from './EndorsementStatusBadge'
import { GHI_ENDORSEMENT_TYPE_LABELS } from '../../types/ghiEndorsement.types'
import type { IGHIEndorsementRequest } from '../../types/ghiEndorsement.types'

interface IEndorsementRowProps {
    endorsement: IGHIEndorsementRequest
    onView: (id: string) => void
}

export const EndorsementRow: React.FC<IEndorsementRowProps> = ({
    endorsement,
    onView,
}) => {
    const { t } = useTranslation()
    const netImpact = endorsement.premiumImpact?.netImpact
    const hasImpact = netImpact !== undefined && netImpact !== null

    return (
        <tr className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
            <td className="py-3 px-4">
                <span className="text-sm font-mono text-gray-900 dark:text-gray-100">
                    {endorsement.endorsementId || '-'}
                </span>
            </td>
            <td className="py-3 px-4">
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {GHI_ENDORSEMENT_TYPE_LABELS[endorsement.endorsementType]}
                </span>
            </td>
            <td className="py-3 px-4">
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {endorsement.effectiveDate}
                </span>
            </td>
            <td className="py-3 px-4 text-center">
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {endorsement.members.length}
                </span>
            </td>
            <td className="py-3 px-4">
                <EndorsementStatusBadge status={endorsement.status} />
            </td>
            <td className="py-3 px-4 text-right">
                {hasImpact ? (
                    <span
                        className={clsx(
                            'text-sm font-medium tabular-nums',
                            netImpact > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : netImpact < 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-gray-600 dark:text-gray-400'
                        )}
                    >
                        {netImpact > 0 ? '+' : ''}
                        {formatAmount(netImpact)}
                    </span>
                ) : (
                    <span className="text-sm text-gray-400 dark:text-gray-500">
                        -
                    </span>
                )}
            </td>
            <td className="py-3 px-4 text-center">
                <button
                    type="button"
                    onClick={() => onView(endorsement.endorsementId || '')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                >
                    {t('ghi.common.view', 'View')}{' '}
                    <ArrowRight className="w-3 h-3" />
                </button>
            </td>
        </tr>
    )
}
