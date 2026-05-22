/**
 * DependentCard Component
 *
 * Displays a single dependent with name, relationship badge, DOB/age,
 * gender, SI, status badge, and a remove button.
 */
import React, { useMemo } from 'react'
import { User, Trash2, Calendar, IndianRupee } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import {
    EMPLOYEE_COVERAGE_STATUS_LABELS,
    EMPLOYEE_COVERAGE_STATUS_COLORS,
} from '../../types/ghiEmployeePortal.types'
import type { IEmployeeDependent } from '../../types/ghiEmployeePortal.types'
import { RELATIONSHIP_LABELS } from '../constants'

// ============================================================================
// Types
// ============================================================================

interface IDependentCardProps {
    dependent: IEmployeeDependent
    onRemove: (memberId: string) => void
}

// ============================================================================
// Helpers
// ============================================================================

function calculateAge(dob: string): number {
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
        age--
    }
    return age
}

// ============================================================================
// Component
// ============================================================================

export const DependentCard: React.FC<IDependentCardProps> = ({
    dependent,
    onRemove,
}) => {
    const { t } = useTranslation()

    const age = useMemo(
        () => calculateAge(dependent.dateOfBirth),
        [dependent.dateOfBirth]
    )
    const statusColor =
        EMPLOYEE_COVERAGE_STATUS_COLORS[dependent.coverageStatus] ||
        EMPLOYEE_COVERAGE_STATUS_COLORS.ACTIVE
    const statusLabel =
        EMPLOYEE_COVERAGE_STATUS_LABELS[dependent.coverageStatus] ||
        dependent.coverageStatus
    const relationLabel =
        RELATIONSHIP_LABELS[dependent.relationship] || dependent.relationship
    const isRemovable = dependent.coverageStatus === 'ACTIVE'

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-start justify-between">
                {/* Left: Avatar + Info */}
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/30">
                        <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {dependent.name}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            {/* Relationship badge */}
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-900/30 dark:text-violet-400">
                                {relationLabel}
                            </span>
                            {/* Status badge */}
                            <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusColor.bg} ${statusColor.text} ${statusColor.darkBg} ${statusColor.darkText}`}
                            >
                                {statusLabel}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Right: Remove button */}
                {isRemovable && (
                    <button
                        type="button"
                        onClick={() => onRemove(dependent.memberId)}
                        className={
                            'flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors ' +
                            'hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20 dark:hover:text-rose-400'
                        }
                        title={t(
                            'ghi.employeePortal.removeDependent',
                            'Remove Dependent'
                        )}
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Details row */}
            <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.employeePortal.dobAge', 'DOB / Age')}
                        </p>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {formatDate(dependent.dateOfBirth)} ({age}y)
                        </p>
                    </div>
                </div>
                <div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t('ghi.employeePortal.gender', 'Gender')}
                    </p>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {dependent.gender === 'MALE'
                            ? t('ghi.common.male', 'Male')
                            : dependent.gender === 'FEMALE'
                              ? t('ghi.common.female', 'Female')
                              : dependent.gender}
                    </p>
                </div>
                <div className="flex items-center gap-1.5">
                    <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.employeePortal.sumInsured', 'Sum Insured')}
                        </p>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {formatAmount(dependent.sumInsured)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
