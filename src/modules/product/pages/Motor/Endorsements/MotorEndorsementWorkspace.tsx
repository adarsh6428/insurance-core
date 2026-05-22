/**
 * MotorEndorsementWorkspace
 * Listing of all motor endorsements with filtering and search
 */
import React, { useMemo } from 'react'
import { ArrowLeft, ClipboardList, Plus, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { PATHS } from '@/routes/paths'

import { EndorsementRow, EndorsementStatusBadge } from './components'
import { useMotorEndorsement } from './hooks/useMotorEndorsement'

// ─── Status / Type filter options ─────────────────────────────────────────────

const STATUS_OPTIONS = [
    { value: '', label: 'All Statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'IN_REVIEW', label: 'In Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
]

const TYPE_OPTIONS = [
    { value: '', label: 'All Types' },
    { value: 'ADDRESS_CHANGE', label: 'Address Change' },
    { value: 'VEHICLE_DETAILS', label: 'Vehicle Details' },
    { value: 'IDV_REVISION', label: 'IDV Revision' },
    { value: 'ADD_ON_CHANGE', label: 'Add-On Change' },
    { value: 'NCB_CORRECTION', label: 'NCB Correction' },
    { value: 'NAME_CHANGE', label: 'Name Correction' },
    { value: 'HYPOTHECATION_ADD', label: 'Add Hypothecation' },
    { value: 'HYPOTHECATION_REMOVE', label: 'Remove Hypothecation' },
    { value: 'HYPOTHECATION_CHANGE', label: 'Change Hypothecation' },
    { value: 'COVER_TYPE_CHANGE', label: 'Cover Type Change' },
    { value: 'NOMINEE_CHANGE', label: 'Nominee Change' },
    { value: 'CNG_KIT_ADDITION', label: 'CNG Kit Addition' },
    { value: 'GVW_REVISION', label: 'GVW Revision' },
]

const SELECT_CLASS =
    'px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500'

// ─── Component ────────────────────────────────────────────────────────────────

export const MotorEndorsementWorkspace = overridable(
    'MotorEndorsementWorkspace',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()

        const {
            endorsements,
            statusFilter,
            setStatusFilter,
            typeFilter,
            setTypeFilter,
            searchQuery,
            setSearchQuery,
            handleViewEndorsement,
            handleNewEndorsement,
        } = useMotorEndorsement()

        const filtered = useMemo(() => {
            const q = searchQuery.toLowerCase()
            return endorsements.filter((e) => {
                const matchesStatus =
                    !statusFilter || e.endorsementStatus === statusFilter
                const matchesType =
                    !typeFilter || e.endorsementType === typeFilter
                const matchesSearch =
                    !q ||
                    e.endorsementNumber.toLowerCase().includes(q) ||
                    e.policyNumber.toLowerCase().includes(q) ||
                    e.registrationNumber.toLowerCase().includes(q)
                return matchesStatus && matchesType && matchesSearch
            })
        }, [endorsements, statusFilter, typeFilter, searchQuery])

        return (
            <ErrorBoundary label="Motor Endorsement Workspace">
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                    {/* Header */}
                    <div className="mb-6">
                        <button
                            type="button"
                            onClick={() =>
                                navigate(PATHS.PRODUCT.MOTOR_WORKSPACE)
                            }
                            className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t(
                                'motor.endorsement.backToWorkspace',
                                'Back to Workspace'
                            )}
                        </button>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                    {t(
                                        'motor.endorsement.workspace.title',
                                        'Endorsements'
                                    )}
                                </h1>
                                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                                    {t(
                                        'motor.endorsement.workspace.subtitle',
                                        'Manage motor policy endorsements'
                                    )}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleNewEndorsement()}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                       bg-primary-600 hover:bg-primary-700
                                       dark:bg-primary-500 dark:hover:bg-primary-600
                                       text-white font-medium text-sm transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                {t(
                                    'motor.endorsement.new',
                                    '+ New Endorsement'
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Filter bar */}
                    <div className="flex flex-wrap gap-3 mb-5">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className={SELECT_CLASS}
                            aria-label={t(
                                'motor.endorsement.filterStatus',
                                'Filter by Status'
                            )}
                        >
                            {STATUS_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>

                        <select
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            className={SELECT_CLASS}
                            aria-label={t(
                                'motor.endorsement.filterType',
                                'Filter by Type'
                            )}
                        >
                            {TYPE_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>

                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t(
                                    'motor.endorsement.searchPlaceholder',
                                    'Search policy no, reg no, endorsement no…'
                                )}
                                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {filtered.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-center">
                                <ClipboardList className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'motor.endorsement.noEndorsements',
                                        'No endorsements found'
                                    )}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                    {t(
                                        'motor.endorsement.noEndorsementsHint',
                                        'Try adjusting your filters or create a new endorsement'
                                    )}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.number',
                                                    'Endorsement No'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.policy',
                                                    'Policy / Vehicle'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.type',
                                                    'Type'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.requestDate',
                                                    'Request Date'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.effectiveDate',
                                                    'Eff. Date'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.premium',
                                                    'Δ Premium'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'motor.endorsement.col.status',
                                                    'Status'
                                                )}
                                            </th>
                                            <th className="px-4 py-3" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                        {filtered.map((endorsement) => (
                                            <EndorsementRow
                                                key={endorsement.endorsementId}
                                                endorsement={endorsement}
                                                onView={handleViewEndorsement}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                        {t('motor.endorsement.showing', 'Showing')}{' '}
                        {filtered.length} {t('motor.endorsement.of', 'of')}{' '}
                        {endorsements.length}{' '}
                        {t('motor.endorsement.endorsements', 'endorsements')}
                    </p>
                </div>
            </ErrorBoundary>
        )
    }
)
