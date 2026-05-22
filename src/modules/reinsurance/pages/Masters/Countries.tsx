import { useTranslation } from '@/context/LanguageContext'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { countryService, riMockServices } from '@/services/reinsurance'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Globe } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Select } from '@/components/ui'
import { RiPageHeader } from '../shared'

export function Countries() {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)

    const { data: currencyMap = {} } = useQuery({
        queryKey: queryKeys.reinsurance.currencies.list({ map: true }),
        queryFn: async () => {
            const result = await riMockServices.currency.list({
                page: 1,
                pageSize: 500,
            })
            const map: Record<string, string> = {}
            result.data.forEach((c) => {
                map[c.currencyCode] = c.currencyName
            })
            return map
        },
        ...CACHE_TIMES.STATIC,
    })

    const {
        data: allData = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.countries.list({ all: true }),
        queryFn: async () => {
            const result = await countryService.list({
                page: 1,
                pageSize: Number.MAX_SAFE_INTEGER,
            })
            return result.data
        },
        ...CACHE_TIMES.STATIC,
    })

    const { rows, total, totalPages } = useMemo(() => {
        let filtered = allData
        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            filtered = allData.filter(
                (c) =>
                    c.countryCode?.toLowerCase().includes(term) ||
                    c.countryName?.toLowerCase().includes(term) ||
                    c.shortName?.toLowerCase().includes(term) ||
                    c.currencyCode?.toLowerCase().includes(term) ||
                    (c.currencyCode &&
                        currencyMap[c.currencyCode]
                            ?.toLowerCase()
                            .includes(term))
            )
        }
        const total = filtered.length
        const totalPages = Math.ceil(total / pageSize) || 1
        const start = (page - 1) * pageSize
        return {
            rows: filtered.slice(start, start + pageSize),
            total,
            totalPages,
        }
    }, [allData, searchTerm, page, pageSize, currencyMap])

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.pages.countries.title', 'Countries')}
                subtitle={
                    isLoading
                        ? 'Country and currency reference data'
                        : `${total} countries`
                }
                icon={Globe}
                searchValue={searchTerm}
                onSearchChange={(v) => {
                    setSearchTerm(v)
                    setPage(1)
                }}
                searchPlaceholder="Search by country, currency code or name..."
                onRefresh={() => refetch()}
            />

            <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">
                                    Country Code
                                </th>
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-50">
                                    Name
                                </th>
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">
                                    Currency Code
                                </th>
                                <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">
                                    Currency Name
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-10 text-center"
                                    >
                                        <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                                            <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                                            Loading countries...
                                        </div>
                                    </td>
                                </tr>
                            ) : rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-10 text-center"
                                    >
                                        <Globe className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            No countries found
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                rows.map((country) => {
                                    const currencyName = country.currencyCode
                                        ? currencyMap[country.currencyCode] ||
                                          '—'
                                        : '—'
                                    return (
                                        <tr
                                            key={country.id}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors text-xs"
                                        >
                                            <td className="px-4 py-2">
                                                <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs">
                                                    {country.countryCode}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">
                                                {country.countryName}
                                            </td>
                                            <td className="px-4 py-2">
                                                {country.currencyCode ? (
                                                    <span className="font-mono text-xs font-medium text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/20 px-1.5 py-0.5 rounded border border-primary-100 dark:border-primary-800">
                                                        {country.currencyCode}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                            <td
                                                className="px-4 py-2.5 text-slate-500 dark:text-slate-400 truncate max-w-[200px]"
                                                title={currencyName}
                                            >
                                                {currencyName}
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {!isLoading && total > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>Show</span>
                            <Select
                                value={String(pageSize)}
                                onChange={(v) => {
                                    setPageSize(Number(v))
                                    setPage(1)
                                }}
                                options={[25, 50, 100, 200].map((s) => ({
                                    value: String(s),
                                    label: String(s),
                                }))}
                                size="sm"
                                className="w-16"
                            />
                            <span>of {total} countries</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() =>
                                    setPage((p) => Math.max(1, p - 1))
                                }
                                disabled={page === 1}
                                className="flex items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-3 h-3" />
                                Previous
                            </button>
                            <span className="px-3 text-xs text-slate-600 dark:text-slate-400">
                                Page {page} of {totalPages}
                            </span>
                            <button
                                onClick={() =>
                                    setPage((p) => Math.min(totalPages, p + 1))
                                }
                                disabled={page >= totalPages}
                                className="flex items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Next
                                <ChevronRight className="w-3 h-3" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Countries
