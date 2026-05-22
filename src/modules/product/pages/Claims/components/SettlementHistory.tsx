import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { CreditCard, Plus } from 'lucide-react'
import { formatAmount } from '@/utils/formatters'
import { getSettlementStatusLabel } from '@/services/claimService'
import type { ClaimSettlement } from '@/services/claimService'

interface ISettlementHistoryProps {
    settlements: ClaimSettlement[]
    onNewSettlement: () => void
}

export const SettlementHistory: React.FC<ISettlementHistoryProps> = ({
    settlements,
    onNewSettlement,
}) => {
    const { t } = useTranslation()

    return (
        <div>
            <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {t('claims.settlement.history', 'Settlement History')}
                </h4>
                <button
                    type="button"
                    onClick={onNewSettlement}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    {t('claims.settlement.newSettlement', 'New Settlement')}
                </button>
            </div>

            {settlements.length === 0 ? (
                <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                    <CreditCard className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">
                        {t(
                            'claims.settlement.noHistory',
                            'No settlement records'
                        )}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700">
                                <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t('claims.settlement.colId', 'ID')}
                                </th>
                                <th className="text-right py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t('claims.settlement.colAmount', 'Amount')}
                                </th>
                                <th className="text-right py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'claims.settlement.colDeductions',
                                        'Deductions'
                                    )}
                                </th>
                                <th className="text-right py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'claims.settlement.colNetPayable',
                                        'Net Payable'
                                    )}
                                </th>
                                <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t('claims.settlement.colPayee', 'Payee')}
                                </th>
                                <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t('claims.settlement.colMode', 'Mode')}
                                </th>
                                <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                    {t('claims.settlement.colStatus', 'Status')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {settlements.map((s: ClaimSettlement) => (
                                <tr
                                    key={s.settlementid || s.payeename}
                                    className="border-b border-slate-100 dark:border-slate-800"
                                >
                                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-mono text-xs">
                                        {s.settlementid || '-'}
                                    </td>
                                    <td className="py-2 px-3 text-right font-medium text-slate-700 dark:text-slate-300">
                                        {s.settlementamount != null
                                            ? formatAmount(s.settlementamount)
                                            : '-'}
                                    </td>
                                    <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-400">
                                        {s.deductions != null
                                            ? formatAmount(s.deductions)
                                            : '-'}
                                    </td>
                                    <td className="py-2 px-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                                        {s.netpayable != null
                                            ? formatAmount(s.netpayable)
                                            : '-'}
                                    </td>
                                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                                        {s.payeename || '-'}
                                    </td>
                                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                                        {s.paymentmode || '-'}
                                    </td>
                                    <td className="py-2 px-3">
                                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                            {s.status
                                                ? getSettlementStatusLabel(
                                                      s.status
                                                  )
                                                : '-'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
