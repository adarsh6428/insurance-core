/**
 * Reinsurance PI/GNPI Master Page
 * Premium Income / Gross Net Premium Income for treaty calculations
 */
import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { IconButton } from '@/components/ui/Button'
import {
    TrendingUp,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Filter,
} from 'lucide-react'
import type { PiGnpiMaster, PaginatedResponse } from '@/types/reinsurance'
import { piGnpiService, periodService } from '@/services/reinsurance'
import { Select } from '@/components/ui'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

// Format currency in Indian style (lakhs, crores)
const formatIndianCurrency = (amount: number): string => {
    if (amount >= 10000000) {
        return `₹${(amount / 10000000).toFixed(2)} Cr`
    } else if (amount >= 100000) {
        return `₹${(amount / 100000).toFixed(2)} L`
    }
    return `₹${amount.toLocaleString('en-IN')}`
}

export function PiGnpi() {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [yearFilter, setYearFilter] = useState<string>('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)

    const EMPTY_DATA: PaginatedResponse<PiGnpiMaster> = {
        data: [],
        total: 0,
        page: 1,
        pageSize: 25,
        totalPages: 0,
    }

    // Load accounting years for filter dropdown
    const { data: years = [] } = useQuery({
        queryKey: ['reinsurance', 'periods', 'lookup'],
        queryFn: () => periodService.lookup(),
        ...CACHE_TIMES.STATIC,
    })

    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.piGnpi.list({
            page,
            pageSize,
            searchTerm,
        }),
        queryFn: () => piGnpiService.list({ page, pageSize, searchTerm }),
        ...CACHE_TIMES.STATIC,
    })

    // Filter data by year (client-side for now)
    const filteredData = useMemo(() => {
        if (!yearFilter) return data.data
        return data.data.filter((item) => String(item.yearId) === yearFilter)
    }, [data.data, yearFilter])

    const totalPages = useMemo(
        () => Math.ceil(data.total / pageSize),
        [data.total, pageSize]
    )

    // Calculate totals
    const totals = useMemo(() => {
        return filteredData.reduce(
            (acc, item) => ({
                grossPremium: acc.grossPremium + item.grossPremium,
                netPremium: acc.netPremium + item.netPremium,
                gnpiAmount: acc.gnpiAmount + item.gnpiAmount,
            }),
            { grossPremium: 0, netPremium: 0, gnpiAmount: 0 }
        )
    }, [filteredData])

    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-linear-to-br from-primary-500/20 to-secondary-500/20 dark:from-primary-400/20 dark:to-secondary-400/20 rounded-lg">
                        <TrendingUp className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {t(
                                'reinsurance.pages.piGnpi.title',
                                'PI / GNPI Master'
                            )}
                        </h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">
                            {t(
                                'reinsurance.pages.piGnpi.recordCount',
                                '{{current}} of {{total}} records',
                                {
                                    current: filteredData.length,
                                    total: data.total,
                                }
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {/* Year Filter */}
                    <div className="relative flex items-center gap-2">
                        <Filter className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                        <Select
                            value={yearFilter}
                            onChange={(value) => setYearFilter(value as string)}
                            options={[
                                {
                                    value: '',
                                    label: t(
                                        'reinsurance.pages.piGnpi.allYears',
                                        'All Years'
                                    ),
                                },
                                ...years.map((year) => ({
                                    value: year.value,
                                    label: year.label,
                                })),
                            ]}
                            placeholder={t(
                                'reinsurance.pages.piGnpi.allYears',
                                'All Years'
                            )}
                            size="sm"
                            clearable
                        />
                    </div>

                    {/* Search */}
                    <div className="relative flex-1 sm:flex-none">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t(
                                'reinsurance.pages.piGnpi.searchPlaceholder',
                                'Search LOB...'
                            )}
                            className="w-full sm:w-40 pl-8 pr-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden transition-all"
                        />
                    </div>

                    <IconButton
                        icon={
                            <RefreshCw
                                className={isLoading ? 'animate-spin' : ''}
                            />
                        }
                        variant="ghost"
                        size="sm"
                        onClick={() => refetch()}
                        disabled={isLoading}
                        className="border border-gray-200 dark:border-slate-700 text-gray-500 hover:text-primary-600!"
                        aria-label={t('reinsurance.common.refresh', 'Refresh')}
                    />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-3 mb-5">
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 mb-1">
                        {t(
                            'reinsurance.pages.piGnpi.grossPremium',
                            'Gross Premium'
                        )}
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {formatIndianCurrency(totals.grossPremium)}
                    </p>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 mb-1">
                        {t(
                            'reinsurance.pages.piGnpi.netPremium',
                            'Net Premium'
                        )}
                    </p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {formatIndianCurrency(totals.netPremium)}
                    </p>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 mb-1">
                        {t('reinsurance.pages.piGnpi.totalGnpi', 'Total GNPI')}
                    </p>
                    <p className="text-lg font-semibold text-primary-600 dark:text-primary-400">
                        {formatIndianCurrency(totals.gnpiAmount)}
                    </p>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12">
                    <div className="flex flex-col items-center justify-center gap-3">
                        <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                        <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500">
                            {t(
                                'reinsurance.pages.piGnpi.loading',
                                'Loading PI/GNPI data...'
                            )}
                        </p>
                    </div>
                </div>
            ) : filteredData.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                    <TrendingUp className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500">
                        {searchTerm || yearFilter
                            ? t(
                                  'reinsurance.pages.piGnpi.noMatch',
                                  'No records match your filters'
                              )
                            : t(
                                  'reinsurance.pages.piGnpi.noData',
                                  'No PI/GNPI records found'
                              )}
                    </p>
                </div>
            ) : (
                <>
                    {/* Table */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        {/* Header Row */}
                        <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-4 py-2.5 bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                            <div className="col-span-3">
                                {t(
                                    'reinsurance.tables.headers.lineOfBusiness',
                                    'Line of Business'
                                )}
                            </div>
                            <div className="col-span-2 text-right">
                                {t(
                                    'reinsurance.pages.piGnpi.grossPremium',
                                    'Gross Premium'
                                )}
                            </div>
                            <div className="col-span-2 text-right">
                                {t(
                                    'reinsurance.pages.piGnpi.netPremium',
                                    'Net Premium'
                                )}
                            </div>
                            <div className="col-span-2 text-right">
                                {t(
                                    'reinsurance.pages.piGnpi.piPercent',
                                    'PI %'
                                )}
                            </div>
                            <div className="col-span-3 text-right">
                                {t(
                                    'reinsurance.pages.piGnpi.gnpiAmount',
                                    'GNPI Amount'
                                )}
                            </div>
                        </div>

                        {/* Data Rows */}
                        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
                            {filteredData.map((item) => (
                                <PiGnpiRow key={item.id} item={item} />
                            ))}
                        </div>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-1">
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">
                            <span>{t('reinsurance.common.show', 'Show')}</span>
                            <Select
                                value={String(pageSize)}
                                onChange={(value) => setPageSize(Number(value))}
                                options={[25, 50, 100].map((size) => ({
                                    value: String(size),
                                    label: String(size),
                                }))}
                                size="sm"
                                className="w-20"
                            />
                            <span>
                                {t('reinsurance.common.of', 'of')} {data.total}
                            </span>
                        </div>

                        <div className="flex items-center gap-0.5">
                            <PaginationButton
                                onClick={() => setPage(1)}
                                disabled={page === 1}
                            >
                                <ChevronsLeft className="w-3.5 h-3.5" />
                            </PaginationButton>
                            <PaginationButton
                                onClick={() => setPage(page - 1)}
                                disabled={page === 1}
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </PaginationButton>

                            <span className="px-3 text-xs text-gray-600 dark:text-gray-400 dark:text-gray-500">
                                {t(
                                    'reinsurance.common.pageOf',
                                    'Page {{current}} of {{total}}',
                                    { current: page, total: totalPages || 1 }
                                )}
                            </span>

                            <PaginationButton
                                onClick={() => setPage(page + 1)}
                                disabled={page >= totalPages}
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </PaginationButton>
                            <PaginationButton
                                onClick={() => setPage(totalPages)}
                                disabled={page >= totalPages}
                            >
                                <ChevronsRight className="w-3.5 h-3.5" />
                            </PaginationButton>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

// Row Component
function PiGnpiRow({ item }: { item: PiGnpiMaster }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors">
            {/* LOB */}
            <div className="sm:col-span-3 flex items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                    {item.lobCode}
                </span>
                <span className="text-sm text-gray-900 dark:text-white truncate">
                    {item.lobName}
                </span>
            </div>

            {/* Gross Premium */}
            <div className="sm:col-span-2 flex items-center justify-end">
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatIndianCurrency(item.grossPremium)}
                </span>
            </div>

            {/* Net Premium */}
            <div className="sm:col-span-2 flex items-center justify-end">
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {formatIndianCurrency(item.netPremium)}
                </span>
            </div>

            {/* PI % */}
            <div className="sm:col-span-2 flex items-center justify-end">
                <span className="text-sm font-medium px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                    {item.piPercentage.toFixed(2)}%
                </span>
            </div>

            {/* GNPI Amount */}
            <div className="sm:col-span-3 flex items-center justify-end">
                <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                    {formatIndianCurrency(item.gnpiAmount)}
                </span>
            </div>
        </div>
    )
}

// Pagination Button Component
function PaginationButton({
    children,
    onClick,
    disabled,
}: {
    children: React.ReactNode
    onClick: () => void
    disabled: boolean
}) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-500 dark:text-gray-400 dark:text-gray-500"
        >
            {children}
        </button>
    )
}

export default PiGnpi
