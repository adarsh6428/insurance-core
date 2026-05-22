import type { RiCurrency } from '@/types/reinsurance'
import { CircleDollarSign, Pencil, Trash2 } from 'lucide-react'

interface CurrencyCardProps {
    currency: RiCurrency
    onEdit?: (currency: RiCurrency) => void
    onDelete?: (currency: RiCurrency) => void
    showEdit?: boolean
    showDelete?: boolean
}

export const CurrencyCard = ({
    currency,
    onEdit,
    onDelete,
    showEdit = true,
    showDelete = true,
}: CurrencyCardProps) => {
    return (
        <div className="group relative px-4 py-3 border-b border-r border-gray-100 dark:border-slate-700/50 hover:bg-linear-to-r hover:from-primary-50/50 hover:to-transparent dark:hover:from-primary-900/10 transition-all">
            {currency.isBaseCurrency && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-linear-to-b from-primary-400 to-primary-600" />
            )}

            <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-linear-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs">
                    {currency.symbol || currency.currencyCode.charAt(0)}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-sm font-bold text-primary-600 dark:text-primary-400">
                            {currency.currencyCode}
                        </span>
                        <span className="text-sm text-gray-700 dark:text-gray-200 truncate">
                            {currency.currencyName}
                        </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                        <InfoValues
                            label="Symbol:"
                            value={currency.symbol || '-'}
                        />
                        <InfoValues
                            label="Decimals:"
                            value={currency.decimalPlaces}
                        />

                        {currency.isBaseCurrency && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                <CircleDollarSign className="w-3 h-3" />
                                BASE
                            </span>
                        )}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1 self-center ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    {showEdit && (
                        <button
                            onClick={() => onEdit?.(currency)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:text-primary-400 dark:hover:bg-primary-900/30 transition-colors"
                            title="Edit currency"
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                    )}

                    {showDelete && (
                        <button
                            onClick={() => onDelete?.(currency)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/30 transition-colors"
                            title="Delete currency"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

const InfoValues = ({
    label,
    value,
}: {
    label: string
    value: string | number
}) => {
    return (
        <span className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400">
            <span className="font-medium">{label}</span>
            <span className="font-mono text-gray-700 dark:text-gray-300">
                {value}
            </span>
        </span>
    )
}
