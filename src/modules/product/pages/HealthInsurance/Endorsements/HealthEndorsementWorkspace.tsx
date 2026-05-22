/**
 * HealthEndorsementWorkspace
 * Listing of all health insurance endorsements with filtering and search
 */
import { useMemo, useState } from 'react'
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    ArrowUpDown,
    CheckCircle2,
    ClipboardList,
    Clock,
    HeartPulse,
    IndianRupee,
    Plus,
    Search,
    Users,
    ChevronRight,
    Shield,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { EndorsementRow } from './components'
import { useHealthEndorsement } from './hooks/useHealthEndorsement'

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
    { value: 'MEMBER_ADDITION', label: 'Member Addition' },
    { value: 'MEMBER_DELETION', label: 'Member Deletion' },
    { value: 'SUM_INSURED_ENHANCEMENT', label: 'SI Enhancement' },
    { value: 'SUM_INSURED_REDUCTION', label: 'SI Reduction' },
    { value: 'ROOM_CATEGORY_CHANGE', label: 'Room Category' },
    { value: 'PLAN_UPGRADE', label: 'Plan Upgrade' },
    { value: 'PLAN_DOWNGRADE', label: 'Plan Downgrade' },
    { value: 'ADDRESS_CHANGE', label: 'Address Change' },
    { value: 'NAME_CORRECTION', label: 'Name Correction' },
    { value: 'NOMINEE_CHANGE', label: 'Nominee Change' },
    { value: 'CONTACT_UPDATE', label: 'Contact Update' },
    { value: 'ZONE_CHANGE', label: 'Zone Change' },
]

const SELECT_CLASS =
    'px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500'

// ─── Component ────────────────────────────────────────────────────────────────

export const HealthEndorsementWorkspace = overridable(
    'HealthEndorsementWorkspace',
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
            isPolicyModalOpen,
            setIsPolicyModalOpen,
            policySearchQuery,
            setPolicySearchQuery,
            endorsablePolicies,
            handleSelectPolicy,
        } = useHealthEndorsement()

        const [dateRange, setDateRange] = useState<
            'all' | '7d' | '30d' | '90d'
        >('all')
        const [sortField, setSortField] = useState<
            'requestDate' | 'premium' | 'status'
        >('requestDate')
        const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
        const [currentPage, setCurrentPage] = useState(1)
        const PAGE_SIZE = 8

        const handleSort = (field: typeof sortField) => {
            if (sortField === field) {
                setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
            } else {
                setSortField(field)
                setSortDir('desc')
            }
            setCurrentPage(1)
        }

        const SortIcon = ({ field }: { field: typeof sortField }) => {
            if (sortField !== field)
                return <ArrowUpDown className="w-3 h-3 opacity-40" />
            return sortDir === 'asc' ? (
                <ArrowUp className="w-3 h-3" />
            ) : (
                <ArrowDown className="w-3 h-3" />
            )
        }

        const filtered = useMemo(() => {
            const q = searchQuery.toLowerCase()
            const now = Date.now()
            const rangeMs =
                dateRange === '7d'
                    ? 7 * 86400000
                    : dateRange === '30d'
                      ? 30 * 86400000
                      : dateRange === '90d'
                        ? 90 * 86400000
                        : 0
            return endorsements.filter((e) => {
                const matchesStatus =
                    !statusFilter || e.endorsementStatus === statusFilter
                const matchesType =
                    !typeFilter || e.endorsementType === typeFilter
                const matchesSearch =
                    !q ||
                    e.endorsementNumber.toLowerCase().includes(q) ||
                    e.policyNumber.toLowerCase().includes(q) ||
                    e.policyHolderName.toLowerCase().includes(q)
                const matchesDate =
                    dateRange === 'all' ||
                    now - new Date(e.requestDate).getTime() <= rangeMs
                return (
                    matchesStatus && matchesType && matchesSearch && matchesDate
                )
            })
        }, [endorsements, statusFilter, typeFilter, searchQuery, dateRange])

        const sorted = useMemo(() => {
            const STATUS_ORDER: Record<string, number> = {
                PENDING: 0,
                IN_REVIEW: 1,
                APPROVED: 2,
                REJECTED: 3,
            }
            return [...filtered].sort((a, b) => {
                let cmp = 0
                if (sortField === 'requestDate') {
                    cmp =
                        new Date(a.requestDate).getTime() -
                        new Date(b.requestDate).getTime()
                } else if (sortField === 'premium') {
                    cmp =
                        a.additionalPremium -
                        a.refundPremium -
                        (b.additionalPremium - b.refundPremium)
                } else if (sortField === 'status') {
                    cmp =
                        (STATUS_ORDER[a.endorsementStatus] ?? 0) -
                        (STATUS_ORDER[b.endorsementStatus] ?? 0)
                }
                return sortDir === 'asc' ? cmp : -cmp
            })
        }, [filtered, sortField, sortDir])

        const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
        const paged = sorted.slice(
            (currentPage - 1) * PAGE_SIZE,
            currentPage * PAGE_SIZE
        )

        // KPI calculations
        const kpi = useMemo(() => {
            const pending = endorsements.filter(
                (e) =>
                    e.endorsementStatus === 'PENDING' ||
                    e.endorsementStatus === 'IN_REVIEW'
            ).length
            const approvedThisMonth = endorsements.filter((e) => {
                if (e.endorsementStatus !== 'APPROVED') return false
                const d = new Date(e.approvedDate ?? e.requestDate)
                const now = new Date()
                return (
                    d.getMonth() === now.getMonth() &&
                    d.getFullYear() === now.getFullYear()
                )
            }).length
            const netPremium = endorsements.reduce(
                (s, e) => s + e.additionalPremium - e.refundPremium,
                0
            )
            return {
                total: endorsements.length,
                pending,
                approvedThisMonth,
                netPremium,
            }
        }, [endorsements])

        return (
            <ErrorBoundary label="Health Endorsement Workspace">
                <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                    {/* Header */}
                    <div className="mb-6">
                        <button
                            type="button"
                            onClick={() =>
                                navigate('/product/health-ins/workspace')
                            }
                            className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t(
                                'health.endorsement.backToWorkspace',
                                'Back to Workspace'
                            )}
                        </button>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                    {t(
                                        'health.endorsement.workspace.title',
                                        'Endorsements'
                                    )}
                                </h1>
                                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                                    {t(
                                        'health.endorsement.workspace.subtitle',
                                        'Manage health insurance policy endorsements'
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
                                {t('health.endorsement.new', 'New Endorsement')}
                            </button>
                        </div>
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3">
                            <div className="flex items-center gap-2 mb-1">
                                <ClipboardList className="w-4 h-4 text-primary-500" />
                                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    Total
                                </span>
                            </div>
                            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
                                {kpi.total}
                            </p>
                        </div>
                        <div className="rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-900/10 px-4 py-3">
                            <div className="flex items-center gap-2 mb-1">
                                <Clock className="w-4 h-4 text-amber-500" />
                                <span className="text-[10px] font-medium uppercase tracking-wider text-amber-500 dark:text-amber-400">
                                    Pending Review
                                </span>
                            </div>
                            <p className="text-xl font-bold text-amber-700 dark:text-amber-300">
                                {kpi.pending}
                            </p>
                        </div>
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-900/10 px-4 py-3">
                            <div className="flex items-center gap-2 mb-1">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-500 dark:text-emerald-400">
                                    Approved (Month)
                                </span>
                            </div>
                            <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
                                {kpi.approvedThisMonth}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3">
                            <div className="flex items-center gap-2 mb-1">
                                <IndianRupee className="w-4 h-4 text-primary-500" />
                                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    Net Premium
                                </span>
                            </div>
                            <p
                                className={`text-xl font-bold ${kpi.netPremium >= 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}
                            >
                                {kpi.netPremium >= 0 ? '+' : ''}
                                {new Intl.NumberFormat('en-IN', {
                                    style: 'currency',
                                    currency: 'INR',
                                    maximumFractionDigits: 0,
                                }).format(kpi.netPremium)}
                            </p>
                        </div>
                    </div>

                    {/* Filter bar */}
                    <div className="flex flex-wrap gap-3 mb-5">
                        {/* Date range pills */}
                        <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
                            {(
                                [
                                    ['all', 'All'],
                                    ['7d', '7 Days'],
                                    ['30d', '30 Days'],
                                    ['90d', '90 Days'],
                                ] as const
                            ).map(([val, lbl]) => (
                                <button
                                    key={val}
                                    type="button"
                                    onClick={() => setDateRange(val)}
                                    className={`px-3 py-2 text-xs font-medium transition-colors ${
                                        dateRange === val
                                            ? 'bg-primary-600 text-white dark:bg-primary-500'
                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    {lbl}
                                </button>
                            ))}
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className={SELECT_CLASS}
                            aria-label={t(
                                'health.endorsement.filterStatus',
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
                                'health.endorsement.filterType',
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
                                    'health.endorsement.searchPlaceholder',
                                    'Search policy no, member name, endorsement no…'
                                )}
                                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                            />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {filtered.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-center">
                                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mb-4 animate-pulse">
                                    <ClipboardList className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                </div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'health.endorsement.noEndorsements',
                                        'No endorsements found'
                                    )}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
                                    {t(
                                        'health.endorsement.noEndorsementsHint',
                                        'Try adjusting your filters or create a new endorsement'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStatusFilter('')
                                        setTypeFilter('')
                                        setSearchQuery('')
                                        setDateRange('all')
                                        setCurrentPage(1)
                                    }}
                                    className="mt-4 text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium"
                                >
                                    Clear all filters
                                </button>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'health.endorsement.col.number',
                                                    'Endorsement No'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'health.endorsement.col.policy',
                                                    'Policy / Plan'
                                                )}
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'health.endorsement.col.type',
                                                    'Type'
                                                )}
                                            </th>
                                            <th
                                                className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                                onClick={() =>
                                                    handleSort('requestDate')
                                                }
                                            >
                                                <span className="inline-flex items-center gap-1">
                                                    {t(
                                                        'health.endorsement.col.requestDate',
                                                        'Request Date'
                                                    )}
                                                    <SortIcon field="requestDate" />
                                                </span>
                                            </th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'health.endorsement.col.effectiveDate',
                                                    'Eff. Date'
                                                )}
                                            </th>
                                            <th
                                                className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                                onClick={() =>
                                                    handleSort('premium')
                                                }
                                            >
                                                <span className="inline-flex items-center gap-1">
                                                    {t(
                                                        'health.endorsement.col.premium',
                                                        'Δ Premium'
                                                    )}
                                                    <SortIcon field="premium" />
                                                </span>
                                            </th>
                                            <th
                                                className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                                onClick={() =>
                                                    handleSort('status')
                                                }
                                            >
                                                <span className="inline-flex items-center gap-1">
                                                    {t(
                                                        'health.endorsement.col.status',
                                                        'Status'
                                                    )}
                                                    <SortIcon field="status" />
                                                </span>
                                            </th>
                                            <th className="px-4 py-3" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                        {paged.map((endorsement) => (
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

                    {/* Pagination + count */}
                    <div className="mt-3 flex items-center justify-between">
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            {t('health.endorsement.showing', 'Showing')}{' '}
                            {Math.min(
                                (currentPage - 1) * PAGE_SIZE + 1,
                                sorted.length
                            )}
                            –{Math.min(currentPage * PAGE_SIZE, sorted.length)}{' '}
                            {t('health.endorsement.of', 'of')} {sorted.length}{' '}
                            {t(
                                'health.endorsement.endorsements',
                                'endorsements'
                            )}
                        </p>
                        {totalPages > 1 && (
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() =>
                                        setCurrentPage(currentPage - 1)
                                    }
                                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                    Prev
                                </button>
                                {Array.from(
                                    { length: totalPages },
                                    (_, i) => i + 1
                                ).map((pg) => (
                                    <button
                                        key={pg}
                                        type="button"
                                        onClick={() => setCurrentPage(pg)}
                                        className={`w-8 h-8 text-xs font-medium rounded-lg transition-colors ${
                                            pg === currentPage
                                                ? 'bg-primary-600 text-white dark:bg-primary-500'
                                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        {pg}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() =>
                                        setCurrentPage(currentPage + 1)
                                    }
                                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Policy Selection Modal */}
                    <Modal
                        isOpen={isPolicyModalOpen}
                        onClose={() => setIsPolicyModalOpen(false)}
                        title={t(
                            'health.endorsement.selectPolicy',
                            'Select Policy for Endorsement'
                        )}
                        size="lg"
                    >
                        <div className="space-y-4">
                            {/* Search */}
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={policySearchQuery}
                                    onChange={(e) =>
                                        setPolicySearchQuery(e.target.value)
                                    }
                                    placeholder={t(
                                        'health.endorsement.searchPolicy',
                                        'Search by policy number, holder name, or plan…'
                                    )}
                                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                                    autoFocus
                                />
                            </div>

                            {/* Policy List */}
                            <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg">
                                {endorsablePolicies.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-center">
                                        <Shield className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t(
                                                'health.endorsement.noPolicies',
                                                'No active policies found'
                                            )}
                                        </p>
                                    </div>
                                ) : (
                                    endorsablePolicies.map((policy) => (
                                        <button
                                            key={policy.policyId}
                                            type="button"
                                            onClick={() =>
                                                handleSelectPolicy(policy)
                                            }
                                            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
                                        >
                                            <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                                                <HeartPulse className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                                                        {
                                                            policy.policyHolderName
                                                        }
                                                    </span>
                                                    <Badge
                                                        variant="success"
                                                        size="xs"
                                                    >
                                                        {policy.planTier}
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center gap-3 mt-0.5">
                                                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                        {policy.policyNumber}
                                                    </span>
                                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                                        {policy.planName}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Users className="w-3 h-3" />
                                                        {policy.members}
                                                    </span>
                                                    <span>
                                                        SI: ₹
                                                        {(
                                                            policy.sumInsured /
                                                            100000
                                                        ).toFixed(0)}
                                                        L
                                                    </span>
                                                    <span>{policy.zone}</span>
                                                    <span>
                                                        {new Date(
                                                            policy.policyStartDate
                                                        ).toLocaleDateString(
                                                            'en-IN',
                                                            {
                                                                day: '2-digit',
                                                                month: 'short',
                                                                year: '2-digit',
                                                            }
                                                        )}
                                                        {' – '}
                                                        {new Date(
                                                            policy.policyEndDate
                                                        ).toLocaleDateString(
                                                            'en-IN',
                                                            {
                                                                day: '2-digit',
                                                                month: 'short',
                                                                year: '2-digit',
                                                            }
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-primary-500 transition-colors flex-shrink-0" />
                                        </button>
                                    ))
                                )}
                            </div>

                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                {t(
                                    'health.endorsement.showingPolicies',
                                    'Showing'
                                )}{' '}
                                {endorsablePolicies.length}{' '}
                                {t(
                                    'health.endorsement.activePolicies',
                                    'active policies'
                                )}
                            </p>
                        </div>
                    </Modal>
                </div>
            </ErrorBoundary>
        )
    }
)
