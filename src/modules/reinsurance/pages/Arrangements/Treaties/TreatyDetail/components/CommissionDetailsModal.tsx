/**
 * CommissionDetailsModal - Modal for managing sliding scale commission and profit sharing bands
 */
import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, Settings, Trash2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { SlidingScaleCommission, ProfitSharingBand } from '../../types'

interface CommissionDetailsModalProps {
    isOpen: boolean
    onClose: () => void
    commissionType: 'FIXED' | 'SLIDINGSCALE'
    isProfitCommission: boolean
    commissions: SlidingScaleCommission[]
    profitSharingBands: ProfitSharingBand[]
    onSave: (
        commissions: SlidingScaleCommission[],
        profitSharingBands: ProfitSharingBand[]
    ) => void
}

// Initial empty commission row
const createEmptyCommission = (): SlidingScaleCommission => ({
    commissionrate: 0,
    setuptype: 'slidingscale',
    minpercentage: 0,
    maxpercentage: 0,
    slidingscalebasis: 'lossratio',
    fromeffectivedate: '',
    toeffectivedate: '',
    isactive: true,
})

// Initial empty profit sharing row
const createEmptyProfitSharing = (): ProfitSharingBand => ({
    fromlossratio: 0,
    tolossratio: 0,
    profitsharingpercentage: 0,
    isactive: true,
})

export function CommissionDetailsModal({
    isOpen,
    onClose,
    commissionType,
    isProfitCommission,
    commissions: initialCommissions,
    profitSharingBands: initialProfitSharing,
    onSave,
}: CommissionDetailsModalProps) {
    const { t } = useTranslation()

    // Local state for editing
    const [commissions, setCommissions] = useState<SlidingScaleCommission[]>([])
    const [profitSharingBands, setProfitSharingBands] = useState<
        ProfitSharingBand[]
    >([])

    // Initialize state when modal opens
    useEffect(() => {
        if (isOpen) {
            setCommissions(
                initialCommissions.length > 0 ? [...initialCommissions] : []
            )
            setProfitSharingBands(
                initialProfitSharing.length > 0 ? [...initialProfitSharing] : []
            )
        }
    }, [isOpen, initialCommissions, initialProfitSharing])

    // Commission handlers
    const addCommissionRow = () => {
        setCommissions([...commissions, createEmptyCommission()])
    }

    const updateCommissionRow = (
        index: number,
        field: keyof SlidingScaleCommission,
        value: number | string | boolean
    ) => {
        const updated = [...commissions]
        updated[index] = { ...updated[index], [field]: value }
        setCommissions(updated)
    }

    const removeCommissionRow = (index: number) => {
        setCommissions(commissions.filter((_, i) => i !== index))
    }

    // Profit sharing handlers
    const addProfitSharingRow = () => {
        setProfitSharingBands([
            ...profitSharingBands,
            createEmptyProfitSharing(),
        ])
    }

    const updateProfitSharingRow = (
        index: number,
        field: keyof ProfitSharingBand,
        value: number | boolean
    ) => {
        const updated = [...profitSharingBands]
        updated[index] = { ...updated[index], [field]: value }
        setProfitSharingBands(updated)
    }

    const removeProfitSharingRow = (index: number) => {
        setProfitSharingBands(profitSharingBands.filter((_, i) => i !== index))
    }

    const handleSave = () => {
        onSave(commissions, profitSharingBands)
        onClose()
    }

    const showSlidingScale = commissionType === 'SLIDINGSCALE'
    const showProfitSharing = isProfitCommission

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.treaty.commissionDetails',
                'Commission & Profit Sharing Details'
            )}
            icon={<Settings className="w-5 h-5" />}
            size="xl"
            footer={
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button variant="primary" onClick={handleSave}>
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-6">
                {/* Sliding Scale Commission Section */}
                {showSlidingScale && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="text-base font-semibold text-amber-600 dark:text-amber-400">
                                    {t(
                                        'reinsurance.treaty.commissionDetails',
                                        'Commission Details'
                                    )}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'reinsurance.treaty.commissionType',
                                            'Commission Type'
                                        )}
                                    </span>
                                    <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                        Sliding Scale
                                    </span>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={addCommissionRow}
                            >
                                {t('common.addRow', 'Add Row')}
                            </Button>
                        </div>

                        {/* Commission Table */}
                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-800">
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'reinsurance.treaty.fromLossRatio',
                                                'From Loss Ratio'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'reinsurance.treaty.toLossRatio',
                                                'To Loss Ratio'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'reinsurance.treaty.commPercentage',
                                                'Comm %age'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 w-16"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {commissions.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                                            >
                                                {t(
                                                    'reinsurance.treaty.noCommissionBands',
                                                    'No commission bands added. Click "Add Row" to add.'
                                                )}
                                            </td>
                                        </tr>
                                    ) : (
                                        commissions.map((row, index) => (
                                            <tr
                                                key={index}
                                                className="bg-white dark:bg-slate-900"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={
                                                                row.minpercentage ||
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                updateCommissionRow(
                                                                    index,
                                                                    'minpercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-24 text-sm"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                        />
                                                        <span className="ml-1 text-slate-500">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={
                                                                row.maxpercentage ||
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                updateCommissionRow(
                                                                    index,
                                                                    'maxpercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-24 text-sm"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                        />
                                                        <span className="ml-1 text-slate-500">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={
                                                                row.commissionrate ||
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                updateCommissionRow(
                                                                    index,
                                                                    'commissionrate',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-24 text-sm"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                        />
                                                        <span className="ml-1 text-slate-500">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <IconButton
                                                        icon={<Trash2 />}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            removeCommissionRow(
                                                                index
                                                            )
                                                        }
                                                        className="text-slate-400 hover:text-rose-600!"
                                                        aria-label="Remove row"
                                                    />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Profit Sharing Section */}
                {showProfitSharing && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="text-base font-semibold text-amber-600 dark:text-amber-400">
                                    {t(
                                        'reinsurance.treaty.profitSharingDetails',
                                        'Profit Sharing Details'
                                    )}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t(
                                            'reinsurance.treaty.profitSharing',
                                            'Profit Sharing'
                                        )}
                                    </span>
                                    <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                        Yes
                                    </span>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={addProfitSharingRow}
                            >
                                {t('common.addRow', 'Add Row')}
                            </Button>
                        </div>

                        {/* Profit Sharing Table */}
                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-800">
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'reinsurance.treaty.fromLossRatio',
                                                'From Loss Ratio'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'reinsurance.treaty.toLossRatio',
                                                'To Loss Ratio'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'reinsurance.treaty.profitSharingPercentage',
                                                'Profit Sharing %age'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 w-16"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {profitSharingBands.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                                            >
                                                {t(
                                                    'reinsurance.treaty.noProfitSharingBands',
                                                    'No profit sharing bands added. Click "Add Row" to add.'
                                                )}
                                            </td>
                                        </tr>
                                    ) : (
                                        profitSharingBands.map((row, index) => (
                                            <tr
                                                key={index}
                                                className="bg-white dark:bg-slate-900"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={
                                                                row.fromlossratio ||
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                updateProfitSharingRow(
                                                                    index,
                                                                    'fromlossratio',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-24 text-sm"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                        />
                                                        <span className="ml-1 text-slate-500">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={
                                                                row.tolossratio ||
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                updateProfitSharingRow(
                                                                    index,
                                                                    'tolossratio',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-24 text-sm"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                        />
                                                        <span className="ml-1 text-slate-500">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={
                                                                row.profitsharingpercentage ||
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                updateProfitSharingRow(
                                                                    index,
                                                                    'profitsharingpercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-24 text-sm"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                        />
                                                        <span className="ml-1 text-slate-500">
                                                            %
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <IconButton
                                                        icon={<Trash2 />}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            removeProfitSharingRow(
                                                                index
                                                            )
                                                        }
                                                        className="text-slate-400 hover:text-rose-600!"
                                                        aria-label="Remove row"
                                                    />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Empty state when nothing to show */}
                {!showSlidingScale && !showProfitSharing && (
                    <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                        <Settings className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>
                            {t(
                                'reinsurance.treaty.noCommissionDetailsNeeded',
                                'No commission details configuration needed.'
                            )}
                        </p>
                        <p className="text-sm mt-1">
                            {t(
                                'reinsurance.treaty.selectSlidingOrProfit',
                                'Select Sliding Scale commission type or enable Profit Commission to configure details.'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </Modal>
    )
}
