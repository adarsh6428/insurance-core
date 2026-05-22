/**
 * ClaimReserveTab - Reserve management with history table and update form
 */
import React, { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { DollarSign, Plus, Loader2 } from 'lucide-react'
import { formatAmount, formatDate } from '@/utils/formatters'
import { getApprovalStatusLabel } from '@/services/claimService'
import { useClaimActions } from '../hooks/useClaimActions'
import type { ClaimItem, ClaimReserve } from '@/services/claimService'

interface IClaimReserveTabProps {
    claim: ClaimItem
    onReserveUpdate?: () => void
}

const RESERVE_TYPE_KEYS = [
    {
        value: 'INIT',
        labelKey: 'claims.reserve.typeInitial',
        labelFallback: 'Initial',
    },
    {
        value: 'REVISED',
        labelKey: 'claims.reserve.typeRevised',
        labelFallback: 'Revised',
    },
    {
        value: 'FINAL',
        labelKey: 'claims.reserve.typeFinal',
        labelFallback: 'Final',
    },
]

const ClaimReserveTab: React.FC<IClaimReserveTabProps> = ({
    claim,
    onReserveUpdate,
}) => {
    const { t } = useTranslation()
    const { handleSaveReserve, isProcessing } = useClaimActions()
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [reserveType, setReserveType] = useState('REVISED')
    const [amount, setAmount] = useState('')
    const [remarks, setRemarks] = useState('')

    const reserves = claim.reserves || []
    const currentReserve = claim.reserveamount

    const handleSubmit = useCallback(async () => {
        if (!amount || parseFloat(amount) <= 0) return
        const success = await handleSaveReserve({
            claimId: claim.claimid,
            reserveType,
            amount: parseFloat(amount),
            remarks,
        })
        if (success) {
            setIsFormOpen(false)
            setAmount('')
            setRemarks('')
            onReserveUpdate?.()
        }
    }, [
        claim.claimid,
        reserveType,
        amount,
        remarks,
        handleSaveReserve,
        onReserveUpdate,
    ])

    return (
        <div className="space-y-6">
            {/* Current reserve highlight */}
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 flex items-center justify-between">
                <div>
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                        {t(
                            'claims.reserve.currentReserve',
                            'Current Reserve Amount'
                        )}
                    </p>
                    <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                        {currentReserve != null
                            ? formatAmount(currentReserve)
                            : '-'}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setIsFormOpen(!isFormOpen)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    {t('claims.reserve.updateReserve', 'Update Reserve')}
                </button>
            </div>

            {/* Update form */}
            {isFormOpen && (
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-4">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {t('claims.reserve.newReserve', 'New Reserve Entry')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t('claims.reserve.type', 'Reserve Type')}
                            </label>
                            <select
                                value={reserveType}
                                onChange={(e) => setReserveType(e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            >
                                {RESERVE_TYPE_KEYS.map((rt) => (
                                    <option key={rt.value} value={rt.value}>
                                        {t(rt.labelKey, rt.labelFallback)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t('claims.reserve.amount', 'Amount')}
                            </label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            {t('claims.reserve.remarks', 'Remarks')}
                        </label>
                        <textarea
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setIsFormOpen(false)}
                            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={
                                isProcessing ||
                                !amount ||
                                parseFloat(amount) <= 0
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors disabled:opacity-50"
                        >
                            {isProcessing && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            {t('common.save', 'Save')}
                        </button>
                    </div>
                </div>
            )}

            {/* Reserve history */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
                    {t('claims.reserve.history', 'Reserve History')}
                </h4>
                {reserves.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                        <DollarSign className="w-8 h-8 mx-auto mb-2" />
                        <p className="text-sm">
                            {t(
                                'claims.reserve.noHistory',
                                'No reserve history'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-700">
                                    <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                        {t('claims.reserve.colDate', 'Date')}
                                    </th>
                                    <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                        {t('claims.reserve.colType', 'Type')}
                                    </th>
                                    <th className="text-right py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                        {t(
                                            'claims.reserve.colAmount',
                                            'Amount'
                                        )}
                                    </th>
                                    <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                        {t(
                                            'claims.reserve.colStatus',
                                            'Status'
                                        )}
                                    </th>
                                    <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                        {t(
                                            'claims.reserve.colRemarks',
                                            'Remarks'
                                        )}
                                    </th>
                                    <th className="text-left py-2 px-3 font-medium text-slate-500 dark:text-slate-400">
                                        {t(
                                            'claims.reserve.colCreatedBy',
                                            'Created By'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {reserves.map((r: ClaimReserve) => (
                                    <tr
                                        key={
                                            r.reserveid ||
                                            `${r.reservetype}-${r.createdon}-${r.amount}`
                                        }
                                        className="border-b border-slate-100 dark:border-slate-800"
                                    >
                                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                                            {r.createdon
                                                ? formatDate(r.createdon)
                                                : '-'}
                                        </td>
                                        <td className="py-2 px-3">
                                            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                                {r.reservetype || '-'}
                                            </span>
                                        </td>
                                        <td className="py-2 px-3 text-right font-medium text-slate-700 dark:text-slate-300">
                                            {r.amount != null
                                                ? formatAmount(r.amount)
                                                : '-'}
                                        </td>
                                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                                            {r.approvalstatus
                                                ? getApprovalStatusLabel(
                                                      r.approvalstatus
                                                  )
                                                : '-'}
                                        </td>
                                        <td className="py-2 px-3 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                                            {r.remarks || '-'}
                                        </td>
                                        <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                                            {r.createdby || '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export { ClaimReserveTab }
