import React from 'react'
import { Eye } from 'lucide-react'

import { formatCurrencyByCode } from '@/constants/currency'
import { formatDate } from '@/utils/formatters'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IMotorEndorsement,
    MotorEndorsementStatus,
} from '../../types/motor.types'
import { ENDORSEMENT_TYPE_CONFIG } from '../constants/endorsement.constants'
import { EndorsementStatusBadge } from './EndorsementStatusBadge'

interface IEndorsementRowProps {
    endorsement: IMotorEndorsement & {
        policyNumber: string
        registrationNumber: string
    }
    onView: (id: string) => void
}

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

const renderPremiumDelta = (
    additionalPremium: number,
    refundPremium: number
): React.ReactNode => {
    if (additionalPremium > 0) {
        return (
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
                +{fmt(additionalPremium)}
            </span>
        )
    }
    if (refundPremium > 0) {
        return (
            <span className="font-medium text-red-600 dark:text-red-400">
                -{fmt(refundPremium)}
            </span>
        )
    }
    return <span className="text-slate-400 dark:text-slate-500">—</span>
}

export const EndorsementRow: React.FC<IEndorsementRowProps> = ({
    endorsement,
    onView,
}) => {
    const { t } = useTranslation()

    return (
        <tr className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
            <td className="px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                {endorsement.endorsementNumber}
            </td>
            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                <div>{endorsement.policyNumber}</div>
                <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {endorsement.registrationNumber}
                </div>
            </td>
            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                {ENDORSEMENT_TYPE_CONFIG[endorsement.endorsementType]?.label ??
                    endorsement.endorsementType}
            </td>
            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                {formatDate(endorsement.requestDate)}
            </td>
            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap">
                {endorsement.effectiveDate
                    ? formatDate(endorsement.effectiveDate)
                    : '—'}
            </td>
            <td className="px-4 py-3 text-sm whitespace-nowrap">
                {renderPremiumDelta(
                    endorsement.additionalPremium,
                    endorsement.refundPremium
                )}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
                <EndorsementStatusBadge
                    status={endorsement.endorsementStatus}
                    size="sm"
                />
            </td>
            <td className="px-4 py-3 text-right whitespace-nowrap">
                <button
                    type="button"
                    onClick={() => onView(endorsement.endorsementId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg
                               text-xs font-medium text-primary-600 dark:text-primary-400
                               hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                    aria-label={t('motor.endorsement.view', 'View')}
                >
                    <Eye className="w-3.5 h-3.5" />
                    {t('motor.endorsement.view', 'View')}
                </button>
            </td>
        </tr>
    )
}
