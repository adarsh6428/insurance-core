import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FileText, Filter, X, Download } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { CLAIM_STATUS_LABELS } from '../types/ghiEmployeePortal.types'
import { toast } from '@/utils/toast'

import { useClaimHistory } from './hooks/useClaimHistory'
import { ClaimHistoryTable } from './components/ClaimHistoryTable'

// ============================================================================
// Constants
// ============================================================================

const STATUS_OPTIONS = [
    'SUBMITTED',
    'UNDER_REVIEW',
    'DOCUMENTS_REQUESTED',
    'APPROVED',
    'PARTIALLY_APPROVED',
    'REJECTED',
    'PAYMENT_INITIATED',
    'SETTLED',
]

const TYPE_OPTION_KEYS = [
    {
        value: 'CASHLESS',
        labelKey: 'ghi.claims.type.cashless',
        labelFallback: 'Cashless',
    },
    {
        value: 'REIMBURSEMENT',
        labelKey: 'ghi.claims.type.reimbursement',
        labelFallback: 'Reimbursement',
    },
]

// ============================================================================
// Component
// ============================================================================

export const ClaimHistoryPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const navigate = useNavigate()

    const { filteredClaims, filters, isLoading, updateFilter, resetFilters } =
        useClaimHistory(groupId)

    const hasFilters = Boolean(filters.status || filters.claimType)

    const handleTaxCertificate = () => {
        toast.info(
            t(
                'ghi.employeePortal.taxCertComingSoon',
                'Tax certificate download will be available soon.'
            )
        )
    }

    const handleClaimClick = (claimId: string) => {
        navigate(`/product/ghi/employee/claims/${claimId}`)
    }

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                        <FileText className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.claimHistory',
                                'Claim History'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.employeePortal.claimHistoryDesc',
                                'View and track all your claims'
                            )}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleTaxCertificate}
                    className={
                        'flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs ' +
                        'font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                    }
                >
                    <Download className="h-3.5 w-3.5" />
                    {t('ghi.employeePortal.taxCertificate', 'Tax Certificate')}
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                    value={filters.status}
                    onChange={(e) => updateFilter('status', e.target.value)}
                    className={
                        'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs ' +
                        'text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 ' +
                        'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }
                >
                    <option value="">
                        {t('ghi.employeePortal.allStatuses', 'All Statuses')}
                    </option>
                    {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                            {CLAIM_STATUS_LABELS[s]}
                        </option>
                    ))}
                </select>
                <select
                    value={filters.claimType}
                    onChange={(e) => updateFilter('claimType', e.target.value)}
                    className={
                        'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs ' +
                        'text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 ' +
                        'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }
                >
                    <option value="">
                        {t('ghi.employeePortal.allTypes', 'All Types')}
                    </option>
                    {TYPE_OPTION_KEYS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {t(opt.labelKey, opt.labelFallback)}
                        </option>
                    ))}
                </select>
                {hasFilters && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                        <X className="h-3 w-3" />
                        {t('ghi.common.clear', 'Clear')}
                    </button>
                )}
            </div>

            {/* Table */}
            <ClaimHistoryTable
                claims={filteredClaims}
                hasFilters={hasFilters}
                onClaimClick={handleClaimClick}
            />
        </div>
    )
}
