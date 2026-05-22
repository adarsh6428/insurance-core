/**
 * EndorsementRow - Single endorsement row in workspace list
 * Shows type, date, status, member count, and premium impact
 */
import { clsx } from 'clsx'
import { ArrowRight } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLEndorsementRequest } from '../../services/gtlEndorsementService'
import { GTL_ENDORSEMENT_TYPE_LABELS } from '../hooks/useGTLEndorsement'

import { EndorsementStatusBadge } from './EndorsementStatusBadge'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementRowProps {
    endorsement: IGTLEndorsementRequest
    onView: (id: string) => void
}

// ============================================================================
// Component
// ============================================================================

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
                    {GTL_ENDORSEMENT_TYPE_LABELS[endorsement.endorsementType]}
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
                <EndorsementStatusBadge
                    status={endorsement.status || 'DRAFT'}
                />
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
                <Button
                    variant="link"
                    size="sm"
                    onClick={() => onView(endorsement.endorsementId || '')}
                    iconPosition="right"
                    icon={<ArrowRight className="w-3 h-3" />}
                    className="text-primary-600! dark:text-primary-400! hover:text-primary-700! dark:hover:text-primary-300!"
                >
                    {t('gtl.common.view', 'View')}
                </Button>
            </td>
        </tr>
    )
}
