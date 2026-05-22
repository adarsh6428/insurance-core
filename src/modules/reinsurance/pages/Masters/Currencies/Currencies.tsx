import { useTranslation } from '@/context/LanguageContext'
import {
    CircleDollarSign,
    Coins,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react'

import { Select } from '@/components/ui'
import { RiPageHeader } from '../../shared'
import { useCurrencies } from './hooks/useCurrencies'

export const Currencies = () => {
    const { t } = useTranslation()
    const {
        data,
        page,
        setPage,
        loadData,
        pageSize,
        isLoading,
        searchTerm,
        totalPages,
        setPageSize,
        setSearchTerm,
    } = useCurrencies()

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title="Currencies"
                subtitle={
                    isLoading
                        ? 'Currency master data'
                        : `${data.total} currencies`
                }
                icon={Coins}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Search currency..."
                onRefresh={loadData}
            />

            <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
                                <th className="text-left px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">
                                    Code
                                </th>
                                <th className="text-left px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-50">
                                    Currency Name
                                </th>
                                <th className="text-left px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">
                                    Symbol
                                </th>
                                <th className="text-left px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">
                                    Decimals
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
                                            Loading currencies...
                                        </div>
                                    </td>
                                </tr>
                            ) : data.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-10 text-center"
                                    >
                                        <Coins className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            No currencies found
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                data.data.map((currency) => (
                                    <tr
                                        key={currency.id}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors text-xs"
                                    >
                                        <td className="px-4 py-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs">
                                                    {currency.currencyCode}
                                                </span>
                                                {currency.isBaseCurrency && (
                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                                        <CircleDollarSign className="w-2.5 h-2.5" />
                                                        BASE
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-2 font-medium text-slate-900 dark:text-white">
                                            {currency.currencyName}
                                        </td>
                                        <td className="px-4 py-2 font-mono text-slate-600 dark:text-slate-300">
                                            {currency.symbol || '—'}
                                        </td>
                                        <td className="px-4 py-2 text-left font-mono text-slate-600 dark:text-slate-300">
                                            {currency.decimalPlaces}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {!isLoading && data.total > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>Show</span>
                            <Select
                                value={String(pageSize)}
                                onChange={(v) => setPageSize(Number(v))}
                                options={[10, 25, 50, 100].map((s) => ({
                                    value: String(s),
                                    label: String(s),
                                }))}
                                size="sm"
                                className="w-16"
                            />
                            <span>of {data.total} currencies</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setPage(page - 1)}
                                disabled={page === 1}
                                className="flex items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-3 h-3" />
                                Previous
                            </button>
                            <span className="px-3 text-xs text-slate-600 dark:text-slate-400">
                                Page {page} of {totalPages || 1}
                            </span>
                            <button
                                onClick={() => setPage(page + 1)}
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

export default Currencies
