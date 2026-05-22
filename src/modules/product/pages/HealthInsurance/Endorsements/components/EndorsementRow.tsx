import React from 'react'
import { Eye } from 'lucide-react'

import { formatCurrencyByCode } from '@/constants/currency'
import { formatDate } from '@/utils/formatters'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IHealthEndorsementListItem,
    HealthEndorsementType,
} from '../../types/health.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ENDORSEMENT_TYPE_LABEL: Record<HealthEndorsementType, string> = {
    MEMBER_ADDITION: 'Member Addition',
    MEMBER_DELETION: 'Member Deletion',
    SUM_INSURED_ENHANCEMENT: 'SI Enhancement',
    SUM_INSURED_REDUCTION: 'SI Reduction',
    ROOM_CATEGORY_CHANGE: 'Room Category',
    PLAN_UPGRADE: 'Plan Upgrade',
    PLAN_DOWNGRADE: 'Plan Downgrade',
    ADDRESS_CHANGE: 'Address Change',
    NAME_CORRECTION: 'Name Correction',
    NOMINEE_CHANGE: 'Nominee Change',
    CONTACT_UPDATE: 'Contact Update',
    ZONE_CHANGE: 'Zone Change',
}

const STATUS_BADGE_CLASSES = {
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    IN_REVIEW:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
} as const

const STATUS_LABEL = {
    PENDING: 'Pending',
    IN_REVIEW: 'In Review',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
} as const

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

// ─── Component ────────────────────────────────────────────────────────────────

interface IEndorsementRowProps {
    endorsement: IHealthEndorsementListItem
    onView: (id: string) => void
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
                    {endorsement.planName}
                </div>
            </td>
            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                {ENDORSEMENT_TYPE_LABEL[endorsement.endorsementType] ??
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
                <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE_CLASSES[endorsement.endorsementStatus]}`}
                >
                    {STATUS_LABEL[endorsement.endorsementStatus]}
                </span>
            </td>
            <td className="px-4 py-3 text-right whitespace-nowrap">
                <button
                    type="button"
                    onClick={() => onView(endorsement.endorsementId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg
                               text-xs font-medium text-primary-600 dark:text-primary-400
                               hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                    aria-label={t('health.endorsement.view', 'View')}
                >
                    <Eye className="w-3.5 h-3.5" />
                    {t('health.endorsement.view', 'View')}
                </button>
            </td>
        </tr>
    )
}
