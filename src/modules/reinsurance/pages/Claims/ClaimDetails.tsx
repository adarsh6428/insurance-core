/**
 * RI Claim Details Page
 * Displays reinsurance claim details fetched from GetClaimDetails API
 */
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { FileText, Building2, Calendar, IndianRupee } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { RiPageHeader, RiDataTable, viewAction, RiStatusBadge } from '../shared'
import type { Column } from '../shared'
import type { ClaimDetail } from '@/types/reinsurance'
import { claimsService } from '@/services/reinsurance'
import { RI_QUERY_KEYS } from '@/constants/reinsurance/api'

type StatusFilter = 'all' | 'REGISTERED' | 'OPEN' | 'CLOSED'

const formatCurrency = (value: number, currency: string = 'INR'): string => {
    if (value >= 10000000) {
        return `${currency} ${(value / 10000000).toFixed(2)} Cr`
    }
    if (value >= 100000) {
        return `${currency} ${(value / 100000).toFixed(2)} L`
    }
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value)
}

const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

// Default request — fetches all claims for a policy with all sections
const DEFAULT_REQUEST = {
    policyid: '', // will be set by user/context
    companycode: 'KIWI',
    regcode: 'KIWI',
    inforequired: {
        PRELIMINARYLOSSADVICE: {},
        RESERVEINFO: {},
        PAYMENTDETAIL: {},
        RECOVERYDETAIL: {},
    },
}

export function ClaimDetails() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [policyId, setPolicyId] = useState('')
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

    const { data: claims = [], isLoading } = useQuery({
        queryKey: [...RI_QUERY_KEYS.claims, policyId],
        queryFn: () =>
            claimsService.getClaimDetails({
                ...DEFAULT_REQUEST,
                policyid: policyId,
            }),
        enabled: !!policyId,
        staleTime: 2 * 60 * 1000,
    })

    const filteredClaims = claims.filter((c) => {
        if (statusFilter !== 'all' && c.claimstatus !== statusFilter)
            return false
        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            return (
                c.claimid?.toLowerCase().includes(term) ||
                c.policyid?.toLowerCase().includes(term) ||
                c.claimtype?.toLowerCase().includes(term) ||
                c.causeofloss?.toLowerCase().includes(term)
            )
        }
        return true
    })

    const loadData = () =>
        queryClient.invalidateQueries({
            queryKey: [...RI_QUERY_KEYS.claims, policyId],
        })

    const columns: Column<ClaimDetail>[] = [
        {
            key: 'claimid',
            header: t('reinsurance.pages.claimDetails.claimNumber', 'Claim #'),
            width: '160px',
            sortable: true,
            render: (item) => (
                <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
                    {item.claimid}
                </span>
            ),
        },
        {
            key: 'policy',
            header: t('reinsurance.pages.claimDetails.policyInsured', 'Policy'),
            sortable: true,
            render: (item) => (
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg shrink-0">
                        <Building2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                    </div>
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                            {item.policyid}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {item.claimtype ?? '-'}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'dateofloss',
            header: t('reinsurance.pages.claimDetails.lossDate', 'Loss Date'),
            render: (item) => (
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <span className="text-sm text-gray-900 dark:text-white">
                        {formatDate(item.dateofloss)}
                    </span>
                </div>
            ),
        },
        {
            key: 'causeofloss',
            header: t('reinsurance.pages.claimDetails.nature', 'Cause of Loss'),
            render: (item) => (
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {item.causeofloss ?? '-'}
                </span>
            ),
        },
        {
            key: 'covers',
            header: t('reinsurance.pages.claimDetails.covers', 'Covers'),
            render: (item) => (
                <div className="text-sm">
                    {item.coverdetail.map((c) => (
                        <div
                            key={c.claimcoverdetailid}
                            className="flex justify-between gap-4"
                        >
                            <span className="text-gray-700 dark:text-gray-300">
                                {c.coveragecode}
                            </span>
                            <span className="font-medium text-gray-900 dark:text-white">
                                {formatCurrency(
                                    c.estimatedloss,
                                    item.currencycode ?? 'INR'
                                )}
                            </span>
                        </div>
                    ))}
                </div>
            ),
        },
        {
            key: 'reserves',
            header: t(
                'reinsurance.pages.claimDetails.netReserve',
                'Net Reserve'
            ),
            render: (item) => {
                const totalNetReserve =
                    item.claimreserve?.reduce(
                        (sum, r) => sum + (r.netreserve ?? 0),
                        0
                    ) ?? 0
                return (
                    <div className="text-sm">
                        <div className="font-medium text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(
                                totalNetReserve,
                                item.currencycode ?? 'INR'
                            )}
                        </div>
                        {item.claimreserve && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                {item.claimreserve.length} treaty reserve
                                {item.claimreserve.length !== 1 ? 's' : ''}
                            </div>
                        )}
                    </div>
                )
            },
        },
        {
            key: 'claimstatus',
            header: t('reinsurance.common.status', 'Status'),
            width: '120px',
            render: (item) => (
                <RiStatusBadge
                    status={item.claimstatus?.toLowerCase() ?? 'open'}
                />
            ),
        },
    ]

    const filterOptions = [
        {
            label: t('reinsurance.pages.claimDetails.allClaims', 'All Claims'),
            value: 'all',
        },
        {
            label: t('reinsurance.filters.registered', 'Registered'),
            value: 'REGISTERED',
        },
        { label: t('reinsurance.filters.open', 'Open'), value: 'OPEN' },
        { label: t('reinsurance.filters.closed', 'Closed'), value: 'CLOSED' },
    ]

    const totalEstimated = filteredClaims.reduce(
        (sum, c) =>
            sum +
            c.coverdetail.reduce((s, cv) => s + (cv.estimatedloss ?? 0), 0),
        0
    )
    const totalNetReserve = filteredClaims.reduce(
        (sum, c) =>
            sum +
            (c.claimreserve?.reduce((s, r) => s + (r.netreserve ?? 0), 0) ?? 0),
        0
    )

    return (
        <div className="p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.claimDetails.title',
                    'Claim Details'
                )}
                subtitle={t(
                    'reinsurance.pages.claimDetails.subtitle',
                    'View reinsurance claim cession and recovery details'
                )}
                icon={FileText}
                searchPlaceholder={t(
                    'reinsurance.pages.claimDetails.searchPlaceholder',
                    'Search claims...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={loadData}
                filterOptions={filterOptions}
                selectedFilter={statusFilter}
                onFilterChange={(val) => setStatusFilter(val as StatusFilter)}
            />

            {/* Policy ID Input */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t('reinsurance.pages.claimDetails.policyId', 'Policy ID')}
                </label>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={policyId}
                        onChange={(e) => setPolicyId(e.target.value)}
                        placeholder="e.g. POL000000001184"
                        className="block w-72 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
                    />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg">
                            <FileText className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                        </div>
                        <div>
                            <div className="text-2xl font-bold text-slate-700 dark:text-slate-300">
                                {filteredClaims.length}
                            </div>
                            <div className="text-sm text-slate-600 dark:text-slate-400">
                                {t(
                                    'reinsurance.pages.claimDetails.totalClaims',
                                    'Total Claims'
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
                            <IndianRupee className="w-5 h-5 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                            <div className="text-2xl font-bold text-red-700 dark:text-red-300">
                                {formatCurrency(totalEstimated)}
                            </div>
                            <div className="text-sm text-red-600 dark:text-red-400">
                                {t(
                                    'reinsurance.pages.claimDetails.totalEstimated',
                                    'Estimated Loss'
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
                            <IndianRupee className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div>
                            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                                {formatCurrency(totalNetReserve)}
                            </div>
                            <div className="text-sm text-emerald-600 dark:text-emerald-400">
                                {t(
                                    'reinsurance.pages.claimDetails.netReserve',
                                    'Net Reserve'
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <RiDataTable
                data={filteredClaims}
                columns={columns}
                isLoading={isLoading}
                page={1}
                pageSize={filteredClaims.length || 10}
                total={filteredClaims.length}
                onPageChange={() => {}}
                onPageSizeChange={() => {}}
                actions={[
                    viewAction<ClaimDetail>((item) =>
                        navigate(`/reinsurance/claims/${item.claimid}`)
                    ),
                ]}
                onRowClick={(item) =>
                    navigate(`/reinsurance/claims/${item.claimid}`)
                }
                emptyMessage={
                    policyId
                        ? t(
                              'reinsurance.pages.claimDetails.noData',
                              'No claims found'
                          )
                        : t(
                              'reinsurance.pages.claimDetails.enterPolicy',
                              'Enter a Policy ID to view claims'
                          )
                }
            />
        </div>
    )
}

export default ClaimDetails
