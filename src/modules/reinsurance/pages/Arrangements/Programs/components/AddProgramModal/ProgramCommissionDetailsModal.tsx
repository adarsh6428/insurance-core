/**
 * ProgramCommissionDetailsModal - Modal for managing commission override details
 * Handles both sliding scale commission and profit commission configuration
 */
import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, Settings, Trash2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { CommissionSetup } from '../../types'
import { SLIDING_SCALE_BASIS_OPTIONS } from '../../types'

interface ProgramCommissionDetailsModalProps {
    isOpen: boolean
    onClose: () => void
    commissionType: 'FIXED' | 'SLIDINGSCALE'
    isProfitCommission: boolean
    commissionSetups: CommissionSetup[]
    onSave: (commissionSetups: CommissionSetup[]) => void
}

// Create empty sliding scale commission
const createEmptySlidingScale = (): CommissionSetup => ({
    id: `temp-${Date.now()}-${Math.random()}`,
    setupType: 'slidingscale',
    commissionRate: 0,
    minPercentage: 0,
    maxPercentage: 0,
    slidingScaleBasis: 'lossratio',
    isActive: true,
})

// Create empty profit commission
const createEmptyProfitCommission = (): CommissionSetup => ({
    id: `temp-${Date.now()}-${Math.random()}`,
    setupType: 'profitcommission',
    commissionRate: 0,
    minPercentage: 0,
    maxPercentage: 0,
    slidingScaleBasis: 'lossratio',
    isActive: true,
})

export function ProgramCommissionDetailsModal({
    isOpen,
    onClose,
    commissionType,
    isProfitCommission,
    commissionSetups: initialSetups,
    onSave,
}: ProgramCommissionDetailsModalProps) {
    const { t } = useTranslation()

    // Local state for editing
    const [setups, setSetups] = useState<CommissionSetup[]>([])

    // Initialize state when modal opens
    useEffect(() => {
        if (isOpen) {
            setSetups(initialSetups.length > 0 ? [...initialSetups] : [])
        }
    }, [isOpen, initialSetups])

    // Get sliding scale and profit commission setups separately
    const slidingScaleSetups = setups.filter(
        (s) => s.setupType === 'slidingscale'
    )
    const profitCommissionSetups = setups.filter(
        (s) => s.setupType === 'profitcommission'
    )

    // Sliding scale handlers
    const addSlidingScaleRow = () => {
        setSetups([...setups, createEmptySlidingScale()])
    }

    const updateSlidingScaleRow = (
        index: number,
        field: keyof CommissionSetup,
        value: number | string | boolean
    ) => {
        const actualIndex = setups.findIndex(
            (s) =>
                s.setupType === 'slidingscale' &&
                slidingScaleSetups.indexOf(s) === index
        )
        if (actualIndex !== -1) {
            const updated = [...setups]
            updated[actualIndex] = { ...updated[actualIndex], [field]: value }
            setSetups(updated)
        }
    }

    const removeSlidingScaleRow = (index: number) => {
        const setupToRemove = slidingScaleSetups[index]
        setSetups(setups.filter((s) => s !== setupToRemove))
    }

    // Profit commission handlers
    const addProfitCommissionRow = () => {
        setSetups([...setups, createEmptyProfitCommission()])
    }

    const updateProfitCommissionRow = (
        index: number,
        field: keyof CommissionSetup,
        value: number | string | boolean
    ) => {
        const actualIndex = setups.findIndex(
            (s) =>
                s.setupType === 'profitcommission' &&
                profitCommissionSetups.indexOf(s) === index
        )
        if (actualIndex !== -1) {
            const updated = [...setups]
            updated[actualIndex] = { ...updated[actualIndex], [field]: value }
            setSetups(updated)
        }
    }

    const removeProfitCommissionRow = (index: number) => {
        const setupToRemove = profitCommissionSetups[index]
        setSetups(setups.filter((s) => s !== setupToRemove))
    }

    const handleSave = () => {
        onSave(setups)
        onClose()
    }

    const showSlidingScale = commissionType === 'SLIDINGSCALE'
    const showProfitCommission = isProfitCommission

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.programs.commissionDetails',
                'Commission & Profit Commission Details'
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
                                        'reinsurance.programs.slidingScaleCommission',
                                        'Sliding Scale Commission'
                                    )}
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                                    {t(
                                        'reinsurance.programs.slidingScaleHint',
                                        'Configure commission rates based on loss ratio bands'
                                    )}
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={addSlidingScaleRow}
                            >
                                {t('common.addRow', 'Add Band')}
                            </Button>
                        </div>

                        {/* Sliding Scale Table */}
                        {slidingScaleSetups.length > 0 ? (
                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800">
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.commissionRate',
                                                    'Commission Rate (%)'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.minLossRatio',
                                                    'Min Loss Ratio (%)'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.maxLossRatio',
                                                    'Max Loss Ratio (%)'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.basis',
                                                    'Basis'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400 w-16">
                                                {t('common.actions', 'Actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {slidingScaleSetups.map(
                                            (setup, index) => (
                                                <tr
                                                    key={setup.id}
                                                    className="border-t border-slate-200 dark:border-slate-700"
                                                >
                                                    <td className="px-4 py-2">
                                                        <input
                                                            type="number"
                                                            value={
                                                                setup.commissionRate
                                                            }
                                                            onChange={(e) =>
                                                                updateSlidingScaleRow(
                                                                    index,
                                                                    'commissionRate',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-full text-sm"
                                                            min={0}
                                                            max={100}
                                                            step={0.01}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2">
                                                        <input
                                                            type="number"
                                                            value={
                                                                setup.minPercentage
                                                            }
                                                            onChange={(e) =>
                                                                updateSlidingScaleRow(
                                                                    index,
                                                                    'minPercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-full text-sm"
                                                            min={0}
                                                            max={100}
                                                            step={0.01}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2">
                                                        <input
                                                            type="number"
                                                            value={
                                                                setup.maxPercentage
                                                            }
                                                            onChange={(e) =>
                                                                updateSlidingScaleRow(
                                                                    index,
                                                                    'maxPercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-full text-sm"
                                                            min={0}
                                                            max={100}
                                                            step={0.01}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2">
                                                        <select
                                                            value={
                                                                setup.slidingScaleBasis
                                                            }
                                                            onChange={(e) =>
                                                                updateSlidingScaleRow(
                                                                    index,
                                                                    'slidingScaleBasis',
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            className="select-base w-full text-sm"
                                                        >
                                                            {SLIDING_SCALE_BASIS_OPTIONS.map(
                                                                (opt) => (
                                                                    <option
                                                                        key={
                                                                            opt.value
                                                                        }
                                                                        value={
                                                                            opt.value
                                                                        }
                                                                    >
                                                                        {
                                                                            opt.label
                                                                        }
                                                                    </option>
                                                                )
                                                            )}
                                                        </select>
                                                    </td>
                                                    <td className="px-4 py-2 text-center">
                                                        <IconButton
                                                            icon={<Trash2 />}
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                removeSlidingScaleRow(
                                                                    index
                                                                )
                                                            }
                                                            className="text-slate-400 hover:text-rose-600!"
                                                            aria-label="Remove band"
                                                        />
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg">
                                <p className="text-sm">
                                    {t(
                                        'reinsurance.programs.noSlidingScaleBands',
                                        'No sliding scale bands configured'
                                    )}
                                </p>
                                <p className="text-xs mt-1">
                                    {t(
                                        'reinsurance.programs.addBandHint',
                                        'Click "Add Band" to configure commission bands'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Profit Commission Section */}
                {showProfitCommission && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                                    {t(
                                        'reinsurance.programs.profitCommission',
                                        'Profit Commission'
                                    )}
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                                    {t(
                                        'reinsurance.programs.profitCommissionHint',
                                        'Configure profit sharing based on loss ratio bands'
                                    )}
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={addProfitCommissionRow}
                            >
                                {t('common.addRow', 'Add Band')}
                            </Button>
                        </div>

                        {/* Profit Commission Table */}
                        {profitCommissionSetups.length > 0 ? (
                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800">
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.fromLossRatio',
                                                    'From Loss Ratio (%)'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.toLossRatio',
                                                    'To Loss Ratio (%)'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {t(
                                                    'reinsurance.programs.profitSharingPercent',
                                                    'Profit Sharing (%)'
                                                )}
                                            </th>
                                            <th className="px-4 py-2 text-center text-xs font-medium text-slate-600 dark:text-slate-400 w-16">
                                                {t('common.actions', 'Actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {profitCommissionSetups.map(
                                            (setup, index) => (
                                                <tr
                                                    key={setup.id}
                                                    className="border-t border-slate-200 dark:border-slate-700"
                                                >
                                                    <td className="px-4 py-2">
                                                        <input
                                                            type="number"
                                                            value={
                                                                setup.minPercentage
                                                            }
                                                            onChange={(e) =>
                                                                updateProfitCommissionRow(
                                                                    index,
                                                                    'minPercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-full text-sm"
                                                            min={0}
                                                            max={100}
                                                            step={0.01}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2">
                                                        <input
                                                            type="number"
                                                            value={
                                                                setup.maxPercentage
                                                            }
                                                            onChange={(e) =>
                                                                updateProfitCommissionRow(
                                                                    index,
                                                                    'maxPercentage',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-full text-sm"
                                                            min={0}
                                                            max={100}
                                                            step={0.01}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2">
                                                        <input
                                                            type="number"
                                                            value={
                                                                setup.commissionRate
                                                            }
                                                            onChange={(e) =>
                                                                updateProfitCommissionRow(
                                                                    index,
                                                                    'commissionRate',
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            }
                                                            className="input-base w-full text-sm"
                                                            min={0}
                                                            max={100}
                                                            step={0.01}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2 text-center">
                                                        <IconButton
                                                            icon={<Trash2 />}
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                removeProfitCommissionRow(
                                                                    index
                                                                )
                                                            }
                                                            className="text-slate-400 hover:text-rose-600!"
                                                            aria-label="Remove band"
                                                        />
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg">
                                <p className="text-sm">
                                    {t(
                                        'reinsurance.programs.noProfitCommissionBands',
                                        'No profit commission bands configured'
                                    )}
                                </p>
                                <p className="text-xs mt-1">
                                    {t(
                                        'reinsurance.programs.addBandHint',
                                        'Click "Add Band" to configure profit sharing bands'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Info message when no sections are shown */}
                {!showSlidingScale && !showProfitCommission && (
                    <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                        <Settings className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">
                            {t(
                                'reinsurance.programs.noCommissionDetailsAvailable',
                                'No commission details available'
                            )}
                        </p>
                        <p className="text-xs mt-1">
                            {t(
                                'reinsurance.programs.enableCommissionDetailsHint',
                                'Select "Sliding Scale" commission type or enable "Profit Commission" to configure details'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </Modal>
    )
}
