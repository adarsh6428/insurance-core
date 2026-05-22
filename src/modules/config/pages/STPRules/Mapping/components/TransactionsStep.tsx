import { useState } from 'react'
import { clsx } from 'clsx'
import { ArrowLeftRight, Search } from 'lucide-react'

import { Input } from '@/components/ui'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import type { ITransactionsStepProps } from '../../../../types/STPRules/stpRuleDetail.types'

export function TransactionsStep({
    transactions,
    isLoading,
    selectedCodes,
    onToggle,
    summary,
}: ITransactionsStepProps) {
    const { t } = useTranslation()
    const [search, setSearch] = useState('')

    const filtered = search.trim()
        ? transactions.filter(
              (tr) =>
                  tr.transactionname
                      .toLowerCase()
                      .includes(search.toLowerCase()) ||
                  tr.transactioncode
                      .toLowerCase()
                      .includes(search.toLowerCase())
          )
        : transactions

    if (isLoading) return <SectionLoader />

    return (
        <div className="space-y-3">
            {/* Select Transactions */}
            <ListingHeader
                icon={ArrowLeftRight}
                title={t(
                    'config.stp.mapping.selectTransactions',
                    'Select Transactions'
                )}
                subtitle={t(
                    'config.stp.mapping.selectTransactionsDesc',
                    'Which transaction types should this mapping apply to?'
                )}
            />

            <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                    'config.stp.mapping.searchTransactions',
                    'Search transactions...'
                )}
                leftIcon={<Search />}
                size="sm"
            />

            {filtered.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-400">
                    {t(
                        'config.stp.mapping.noTransactions',
                        'No transactions found'
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filtered.map((tr) => {
                        const isSelected = selectedCodes.includes(
                            tr.transactioncode
                        )
                        return (
                            <label
                                key={tr.transactioncode}
                                className={clsx(
                                    'flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 min-h-10 cursor-pointer transition-all',
                                    isSelected
                                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-400 ring-1 ring-primary-500/20'
                                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                                )}
                            >
                                <Checkbox
                                    checked={isSelected}
                                    onChange={() =>
                                        onToggle(tr.transactioncode)
                                    }
                                    size="sm"
                                />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1 truncate">
                                    {tr.transactionname}
                                </span>
                                <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                                    {tr.transactioncode}
                                </span>
                            </label>
                        )
                    })}
                </div>
            )}

            {/* Mapping Summary */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        {t(
                            'config.stp.mapping.mappingSummary',
                            'Mapping Summary'
                        )}
                    </span>
                </div>
                <div className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                    <SummaryRow
                        label={t('config.stp.mapping.subLob', 'Sub LOB')}
                        value={summary.subLobLabel}
                    />
                    <SummaryRow
                        label={t('config.stp.mapping.products', 'Products')}
                        value={
                            summary.productNames.length > 0
                                ? summary.productNames.join(', ')
                                : '-'
                        }
                    />
                    <SummaryRow
                        label={t('config.stp.mapping.ruleSet', 'Rule Set')}
                        value={summary.ruleSetName}
                    />
                    <SummaryRow
                        label={t(
                            'config.stp.mapping.transactions',
                            'Transactions'
                        )}
                        value={
                            summary.transactionNames.length > 0
                                ? summary.transactionNames.join(', ')
                                : '-'
                        }
                    />
                </div>
            </div>
        </div>
    )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-baseline gap-3 px-3 py-1.5">
            <span className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 uppercase tracking-wider w-24 shrink-0">
                {label}
            </span>
            <span className="text-xs text-slate-700 dark:text-slate-200">
                {value}
            </span>
        </div>
    )
}
