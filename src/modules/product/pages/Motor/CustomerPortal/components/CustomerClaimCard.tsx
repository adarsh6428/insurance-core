import { ChevronDown, ChevronUp } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

// ============ TYPES ============

type MotorClaimStatus =
    | 'FILED'
    | 'SURVEY_PENDING'
    | 'SURVEYOR_ASSIGNED'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'PAID'
    | 'REJECTED'
    | 'CLOSED'
    | 'WITHDRAWN'

type MotorClaimType = 'OD' | 'TP' | 'PA' | 'THEFT'

export interface IDemoClaimItem {
    claimId: string
    claimNumber: string
    claimType: MotorClaimType
    claimStatus: MotorClaimStatus
    registrationNumber: string
    makeModel: string
    incidentDate: string
    description: string
}

export interface ICustomerClaimCardProps {
    claim: IDemoClaimItem
    isExpanded: boolean
    onToggle: () => void
}

// ============ STEPPER CONFIG ============

const CLAIM_STEPS: { key: MotorClaimStatus; label: string }[] = [
    { key: 'FILED', label: 'Filed' },
    { key: 'SURVEYOR_ASSIGNED', label: 'Surveyor Assigned' },
    { key: 'UNDER_REVIEW', label: 'Under Review' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'PAID', label: 'Paid' },
]

const STEP_ORDER_MAP: Record<string, number> = {
    FILED: 0,
    SURVEY_PENDING: 0,
    SURVEYOR_ASSIGNED: 1,
    UNDER_REVIEW: 2,
    APPROVED: 3,
    PAID: 4,
    REJECTED: -1,
    CLOSED: 4,
    WITHDRAWN: -1,
}

const CLAIM_TYPE_LABELS: Record<MotorClaimType, string> = {
    OD: 'OD Claim',
    TP: 'Third Party',
    PA: 'Personal Accident',
    THEFT: 'Theft',
}

const STATUS_BADGE_CONFIG: Partial<
    Record<MotorClaimStatus, { label: string; color: string }>
> = {
    FILED: {
        label: 'Filed',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    SURVEY_PENDING: {
        label: 'Survey Pending',
        color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    },
    SURVEYOR_ASSIGNED: {
        label: 'Surveyor Assigned',
        color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    },
    UNDER_REVIEW: {
        label: 'Under Review',
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    APPROVED: {
        label: 'Approved',
        color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    },
    PAID: {
        label: 'Paid',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    REJECTED: {
        label: 'Rejected',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
}

// ============ COMPONENT ============

export const CustomerClaimCard: React.FC<ICustomerClaimCardProps> = ({
    claim,
    isExpanded,
    onToggle,
}) => {
    const { t } = useTranslation()
    const currentStepIndex = STEP_ORDER_MAP[claim.claimStatus] ?? 0
    const statusBadge =
        STATUS_BADGE_CONFIG[claim.claimStatus] ?? STATUS_BADGE_CONFIG['FILED']!

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            {/* Header row */}
            <button
                type="button"
                onClick={onToggle}
                className="w-full text-left p-4 flex items-start justify-between hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
            >
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">
                            {claim.claimNumber}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {CLAIM_TYPE_LABELS[claim.claimType]}
                        </span>
                        <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusBadge.color}`}
                        >
                            {statusBadge.label}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {claim.registrationNumber} · {claim.makeModel} ·{' '}
                        {claim.description}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        {t('motor.customer.claim.intimated', 'Intimated')}:{' '}
                        {claim.incidentDate}
                    </p>
                </div>
                <div className="ml-3 flex-shrink-0 text-slate-400">
                    {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                    ) : (
                        <ChevronDown className="w-4 h-4" />
                    )}
                </div>
            </button>

            {/* Expanded: stepper */}
            {isExpanded && (
                <div className="px-4 pb-4 border-t border-slate-100 dark:border-slate-700 pt-3">
                    <div className="flex items-center gap-0">
                        {CLAIM_STEPS.map((step, idx) => {
                            const isCompleted = idx < currentStepIndex
                            const isCurrent = idx === currentStepIndex
                            const isRejected =
                                claim.claimStatus === 'REJECTED' ||
                                claim.claimStatus === 'WITHDRAWN'

                            const dotColor = isRejected
                                ? 'bg-red-400'
                                : isCompleted
                                  ? 'bg-green-500'
                                  : isCurrent
                                    ? 'bg-blue-600'
                                    : 'bg-slate-200 dark:bg-slate-600'

                            const lineColor =
                                isCompleted || (isCurrent && idx === 0)
                                    ? 'bg-green-500'
                                    : 'bg-slate-200 dark:bg-slate-600'

                            return (
                                <React.Fragment key={step.key}>
                                    <div className="flex flex-col items-center">
                                        <div
                                            className={`w-3 h-3 rounded-full flex-shrink-0 ${dotColor} ${isCurrent ? 'ring-2 ring-blue-300 dark:ring-blue-700' : ''}`}
                                        />
                                        <p
                                            className={`text-xs mt-1 text-center max-w-[60px] leading-tight ${
                                                isCurrent
                                                    ? 'text-blue-600 dark:text-blue-400 font-semibold'
                                                    : isCompleted
                                                      ? 'text-green-600 dark:text-green-400'
                                                      : 'text-slate-400 dark:text-slate-500'
                                            }`}
                                        >
                                            {step.label}
                                        </p>
                                    </div>
                                    {idx < CLAIM_STEPS.length - 1 && (
                                        <div
                                            className={`flex-1 h-0.5 mb-4 mx-0.5 ${lineColor}`}
                                        />
                                    )}
                                </React.Fragment>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
