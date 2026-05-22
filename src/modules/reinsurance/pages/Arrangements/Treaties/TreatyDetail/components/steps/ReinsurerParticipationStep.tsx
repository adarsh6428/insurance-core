/**
 * ReinsurerParticipationStep - Step 2 of AddTreatyModal
 * Uses useFormContext for form state (Phase 4A migration)
 */
import { Button, IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import { Modal } from '@/components/ui/Modal'
import type { Broker, Reinsurer } from '@/types/reinsurance/masters.types'
import { clsx } from 'clsx'
import { AlertCircle, Edit2, Plus, Settings, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    type TreatyTypeFormData,
    type ReinsurerParticipation,
    type CollateralType,
    type SlidingScaleCommission,
    type ProfitSharingBand,
    INITIAL_REINSURER,
    REINSURER_ROLE_OPTIONS,
    COMMISSION_TYPE_OPTIONS,
    SETTLEMENT_WITH_OPTIONS,
    SLIDING_SCALE_BASIS_OPTIONS,
    COLLATERAL_TYPE_OPTIONS,
} from '../../../types'
import { CommissionDetailsModal } from '../CommissionDetailsModal'

interface ReinsurerParticipationStepProps {
    reinsurerMasters: Reinsurer[]
    brokerMasters: Broker[]
    isViewMode?: boolean
}

export function ReinsurerParticipationStep({
    reinsurerMasters,
    brokerMasters,
    isViewMode = false,
}: ReinsurerParticipationStepProps) {
    const { t } = useTranslation()
    const {
        watch,
        setValue,
        formState: { errors },
    } = useFormContext<TreatyTypeFormData>()
    const reinsurers = watch('reinsurers')
    const deletedReinsurerIds = watch('deletedReinsurerIds')
    const reinsurerError = errors.reinsurers
        ? typeof errors.reinsurers === 'object' &&
          'message' in errors.reinsurers
            ? (errors.reinsurers.message as string)
            : ''
        : ''

    // Reinsurer form state
    const [currentReinsurer, setCurrentReinsurer] =
        useState<ReinsurerParticipation>(INITIAL_REINSURER)
    const [editingIndex, setEditingIndex] = useState<number | null>(null)
    const [showReinsurerForm, setShowReinsurerForm] = useState(false)
    const [showCommissionModal, setShowCommissionModal] = useState(false)
    const [showValidationModal, setShowValidationModal] = useState(false)
    const [validationMessage, setValidationMessage] = useState('')
    const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false)
    const [reinsurerToDelete, setReinsurerToDelete] = useState<{
        index: number
        reinsurer: ReinsurerParticipation
    } | null>(null)

    // Check if commission details button should be shown
    const shouldShowCommissionDetailsButton =
        currentReinsurer.commissiontype === 'SLIDINGSCALE' ||
        currentReinsurer.isprofitcommission

    // Handle saving commission and profit sharing details
    const handleSaveCommissionDetails = (
        commissions: SlidingScaleCommission[],
        profitSharingBands: ProfitSharingBand[]
    ) => {
        setCurrentReinsurer((prev) => ({
            ...prev,
            commissions,
            profitSharingBands,
        }))
    }

    // Calculate total participation
    const totalParticipation = reinsurers.reduce(
        (sum, r) => sum + (r.participationpercent || 0),
        0
    )

    // Reinsurer handlers
    const handleReinsurerFieldChange = <K extends keyof ReinsurerParticipation>(
        field: K,
        value: ReinsurerParticipation[K]
    ) => {
        setCurrentReinsurer((prev) => ({ ...prev, [field]: value }))

        // Auto-fill name when code selected
        if (field === 'reinsurercode') {
            const master = reinsurerMasters.find(
                (r) => r.reinsurercode === value
            )
            if (master) {
                setCurrentReinsurer((prev) => ({
                    ...prev,
                    reinsurercode: value as string,
                    reinsurername: master.reinsurername,
                }))
            }
        }
        if (field === 'brokercode') {
            const master = brokerMasters.find((b) => b.brokerCode === value)
            if (master) {
                setCurrentReinsurer((prev) => ({
                    ...prev,
                    brokercode: value as string,
                    brokername: master.brokerName,
                }))
            }
        }
        // Reset collateral type and withheld percentage when collateral flag is unchecked
        if (field === 'collateralflag' && value === false) {
            setCurrentReinsurer((prev) => ({
                ...prev,
                collateralflag: false,
                collateraltype: '',
                withheldpercentage: '',
            }))
        }
        // Reset withheld percentage when collateral type changes
        if (field === 'collateraltype' && value !== 'withheld') {
            setCurrentReinsurer((prev) => ({
                ...prev,
                collateraltype: value as CollateralType | '',
                withheldpercentage: '',
            }))
        }
        // Clear sliding scale commissions when commission type changes to FIXED
        if (field === 'commissiontype' && value === 'FIXED') {
            setCurrentReinsurer((prev) => ({
                ...prev,
                commissiontype: 'FIXED',
                commissions: [],
                slidingscalebasis: '',
            }))
        }
        // Clear profit commission bands when profit commission checkbox is unchecked
        if (field === 'isprofitcommission' && value === false) {
            setCurrentReinsurer((prev) => ({
                ...prev,
                isprofitcommission: false,
                profitSharingBands: [],
            }))
        }
    }

    const addOrUpdateReinsurer = () => {
        // Validation
        if (
            !currentReinsurer.reinsurercode ||
            !currentReinsurer.participationpercent
        ) {
            return
        }
        // Commission rate required for fixed commission type
        if (
            currentReinsurer.commissiontype === 'FIXED' &&
            !currentReinsurer.fixedcommissionrate
        ) {
            return
        }
        // Withheld percentage required when collateral type is withheld
        if (
            currentReinsurer.collateralflag &&
            currentReinsurer.collateraltype === 'withheld' &&
            !currentReinsurer.withheldpercentage
        ) {
            return
        }

        // Calculate total participation after adding/updating this reinsurer
        const otherReinsurersTotal = reinsurers
            .filter((_, index) => index !== editingIndex)
            .reduce((sum, r) => sum + (r.participationpercent || 0), 0)

        const newTotal =
            otherReinsurersTotal + (currentReinsurer.participationpercent || 0)

        // Prevent adding/updating if total would exceed 100%
        if (newTotal > 100) {
            setValidationMessage(
                t(
                    'reinsurance.validation.participationExceeds100',
                    `Total participation cannot exceed 100%. Current total: ${otherReinsurersTotal.toFixed(2)}%. Adding ${currentReinsurer.participationpercent}% would result in ${newTotal.toFixed(2)}%.`
                )
            )
            setShowValidationModal(true)
            return
        }

        const newReinsurers = [...reinsurers]

        if (editingIndex !== null) {
            newReinsurers[editingIndex] = { ...currentReinsurer }
        } else {
            newReinsurers.push({ ...currentReinsurer })
        }

        setValue('reinsurers', newReinsurers)
        resetReinsurerForm()
    }

    const editReinsurer = (index: number) => {
        setCurrentReinsurer({ ...reinsurers[index] })
        setEditingIndex(index)
        setShowReinsurerForm(true)
    }

    const removeReinsurer = (index: number) => {
        const reinsurer = reinsurers[index]
        setReinsurerToDelete({ index, reinsurer })
        setShowDeleteConfirmModal(true)
    }

    const handleConfirmDelete = () => {
        if (!reinsurerToDelete) return

        const { index, reinsurer } = reinsurerToDelete

        // Track deleted reinsurer for API cleanup during save
        if (
            reinsurer.participationid &&
            !reinsurer.participationid.startsWith('temp-')
        ) {
            // Store the full reinsurer object for deletion during save
            setValue('deletedReinsurerIds', [
                ...deletedReinsurerIds,
                reinsurer.participationid,
            ])
        }

        // Remove from local state
        const newReinsurers = reinsurers.filter((_, i) => i !== index)
        setValue('reinsurers', newReinsurers)

        // Close modal and reset state
        setShowDeleteConfirmModal(false)
        setReinsurerToDelete(null)
    }

    const resetReinsurerForm = () => {
        setCurrentReinsurer(INITIAL_REINSURER)
        setEditingIndex(null)
        setShowReinsurerForm(false)
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t(
                        'reinsurance.treaty.sections.reinsurers',
                        'Reinsurer Participation'
                    )}
                </h3>
            </div>

            {/* Participation Summary */}
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex items-center gap-4">
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.treaty.totalParticipation',
                            'Total Participation'
                        )}
                        :
                    </span>
                    <span
                        className={clsx(
                            'text-lg font-bold',
                            totalParticipation === 100
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : totalParticipation > 100
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                        )}
                    >
                        {totalParticipation.toFixed(2)}%
                    </span>
                    {totalParticipation !== 100 && (
                        <span className="text-xs text-slate-500">
                            ({totalParticipation < 100 ? 'Under' : 'Over'} by{' '}
                            {Math.abs(100 - totalParticipation).toFixed(2)}%)
                        </span>
                    )}
                </div>
                {!isViewMode && totalParticipation < 100 && (
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => {
                            resetReinsurerForm()
                            setShowReinsurerForm(true)
                        }}
                    >
                        {t('reinsurance.treaty.addReinsurer', 'Add Reinsurer')}
                    </Button>
                )}
            </div>

            {reinsurerError && (
                <p className="text-sm text-rose-500 px-1">{reinsurerError}</p>
            )}

            {/* Reinsurer List */}
            {reinsurers.length > 0 && (
                <div className="space-y-2">
                    {reinsurers.map((reinsurer, index) => (
                        <div
                            key={index}
                            className="flex items-center justify-between p-4 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg"
                        >
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                        {reinsurer.reinsurername ||
                                            reinsurer.reinsurercode}
                                    </span>
                                    <span
                                        className={clsx(
                                            'px-2 py-0.5 text-xs rounded-full',
                                            reinsurer.reinsurerrole === 'LEAD'
                                                ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                                                : 'bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                                        )}
                                    >
                                        {reinsurer.reinsurerrole === 'LEAD'
                                            ? 'Leader'
                                            : 'Follower'}
                                    </span>
                                    {reinsurer.collateralflag && (
                                        <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300">
                                            Collateral
                                        </span>
                                    )}
                                </div>
                                <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                    {reinsurer.participationpercent}%
                                    participation •{' '}
                                    {reinsurer.commissiontype === 'FIXED'
                                        ? `${reinsurer.fixedcommissionrate}% commission`
                                        : 'Sliding scale commission'}
                                    {reinsurer.brokername &&
                                        ` • Broker: ${reinsurer.brokername}`}
                                    {reinsurer.collateralflag &&
                                        reinsurer.collateraltype &&
                                        ` • ${reinsurer.collateraltype === 'letterofcredit' ? 'Letter of Credit' : `Withheld ${reinsurer.withheldpercentage}%`}`}
                                </div>
                            </div>
                            {!isViewMode && (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => editReinsurer(index)}
                                        className="p-2 rounded-lg text-primary-600 hover:bg-primary-100 dark:text-primary-400 dark:hover:bg-primary-900/30 transition-colors"
                                        aria-label="Edit reinsurer"
                                    >
                                        <Edit2 className="w-5 h-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeReinsurer(index)}
                                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-900/30 transition-colors"
                                        aria-label="Remove reinsurer"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Reinsurer Add/Edit Form */}
            {showReinsurerForm && !isViewMode && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg space-y-4">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-slate-700 dark:text-slate-300">
                            {editingIndex !== null
                                ? t(
                                      'reinsurance.treaty.editReinsurer',
                                      'Edit Reinsurer'
                                  )
                                : t(
                                      'reinsurance.treaty.addReinsurer',
                                      'Add Reinsurer'
                                  )}
                        </h4>
                        {shouldShowCommissionDetailsButton && (
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Settings className="w-4 h-4" />}
                                onClick={() => setShowCommissionModal(true)}
                                className="text-amber-600 border-amber-300 hover:bg-amber-50 dark:text-amber-400 dark:border-amber-700 dark:hover:bg-amber-900/20"
                            >
                                {t(
                                    'reinsurance.treaty.configureCommissionDetail',
                                    'Configure Commission Detail'
                                )}
                                {(currentReinsurer.commissions.length > 0 ||
                                    currentReinsurer.profitSharingBands.length >
                                        0) && (
                                    <span className="ml-1 px-1.5 py-0.5 text-xs bg-amber-100 dark:bg-amber-900/50 rounded-full">
                                        {currentReinsurer.commissions.length +
                                            currentReinsurer.profitSharingBands
                                                .length}
                                    </span>
                                )}
                            </Button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Reinsurer Code */}
                        <div>
                            <Select
                                label={t(
                                    'reinsurance.treaty.reinsurer',
                                    'Reinsurer'
                                )}
                                value={currentReinsurer.reinsurercode}
                                onChange={(val) =>
                                    handleReinsurerFieldChange(
                                        'reinsurercode',
                                        val as string
                                    )
                                }
                                options={reinsurerMasters.map((r) => ({
                                    value: r.reinsurercode,
                                    label: r.reinsurername,
                                }))}
                                placeholder={t('common.select', 'Select...')}
                                searchable
                                required
                                size="sm"
                            />
                        </div>

                        {/* Role */}
                        <div>
                            <Select
                                label={t('reinsurance.treaty.role', 'Role')}
                                value={currentReinsurer.reinsurerrole}
                                onChange={(val) =>
                                    handleReinsurerFieldChange(
                                        'reinsurerrole',
                                        val as 'LEAD' | 'FOLLOW'
                                    )
                                }
                                options={REINSURER_ROLE_OPTIONS.map((opt) => ({
                                    value: opt.value,
                                    label:
                                        opt.value === 'LEAD'
                                            ? 'Leader'
                                            : 'Follower',
                                }))}
                                required
                                size="sm"
                            />
                        </div>

                        {/* Participation % */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.treaty.participation',
                                    'Participation %'
                                )}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="number"
                                value={
                                    currentReinsurer.participationpercent || ''
                                }
                                onChange={(e) =>
                                    handleReinsurerFieldChange(
                                        'participationpercent',
                                        parseFloat(e.target.value) || 0
                                    )
                                }
                                className="input-base w-full"
                                min={0}
                                max={100}
                                step="0.01"
                            />
                        </div>

                        {/* Commission Type */}
                        <div>
                            <Select
                                label={t(
                                    'reinsurance.treaty.commissionType',
                                    'Commission Type'
                                )}
                                value={currentReinsurer.commissiontype}
                                onChange={(val) =>
                                    handleReinsurerFieldChange(
                                        'commissiontype',
                                        val as 'FIXED' | 'SLIDINGSCALE'
                                    )
                                }
                                options={COMMISSION_TYPE_OPTIONS.map((opt) => ({
                                    value: opt.value,
                                    label:
                                        opt.value === 'FIXED'
                                            ? 'Fixed'
                                            : 'Sliding Scale',
                                }))}
                                required
                                size="sm"
                            />
                        </div>

                        {/* Fixed Commission Rate - Required when commission type is FIXED */}
                        {currentReinsurer.commissiontype === 'FIXED' && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.treaty.commissionRate',
                                        'Commission Rate %'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    value={
                                        currentReinsurer.fixedcommissionrate ||
                                        ''
                                    }
                                    onChange={(e) =>
                                        handleReinsurerFieldChange(
                                            'fixedcommissionrate',
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                    className="input-base w-full"
                                    min={0}
                                    max={100}
                                    step="0.0001"
                                />
                            </div>
                        )}

                        {/* Sliding Scale Fields */}
                        {currentReinsurer.commissiontype === 'SLIDINGSCALE' && (
                            <div>
                                <Select
                                    label={t(
                                        'reinsurance.treaty.slidingBasis',
                                        'Sliding Scale Basis'
                                    )}
                                    value={currentReinsurer.slidingscalebasis}
                                    onChange={(val) =>
                                        handleReinsurerFieldChange(
                                            'slidingscalebasis',
                                            val as 'LOSS' | 'PREMIUM' | ''
                                        )
                                    }
                                    options={SLIDING_SCALE_BASIS_OPTIONS.map(
                                        (opt) => ({
                                            value: opt.value,
                                            label: opt.label,
                                        })
                                    )}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                    size="sm"
                                />
                            </div>
                        )}

                        {/* Broker */}
                        <div>
                            <Select
                                label={t('reinsurance.treaty.broker', 'Broker')}
                                value={currentReinsurer.brokercode}
                                onChange={(val) =>
                                    handleReinsurerFieldChange(
                                        'brokercode',
                                        val as string
                                    )
                                }
                                options={brokerMasters.map((b) => ({
                                    value: b.brokerCode,
                                    label: b.brokerName,
                                }))}
                                placeholder={t('common.none', 'None')}
                                searchable
                                clearable
                                size="sm"
                            />
                        </div>

                        {/* Broker Percentage */}
                        {currentReinsurer.brokercode && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.treaty.brokerPercentage',
                                        'Brokerage %'
                                    )}
                                </label>
                                <input
                                    type="number"
                                    value={
                                        currentReinsurer.brokerpercentage || ''
                                    }
                                    onChange={(e) =>
                                        handleReinsurerFieldChange(
                                            'brokerpercentage',
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                    className="input-base w-full"
                                    min={0}
                                    max={100}
                                    step="0.0001"
                                />
                            </div>
                        )}

                        {/* Settlement With */}
                        <div>
                            <Select
                                label={t(
                                    'reinsurance.treaty.settlementWith',
                                    'Settlement With'
                                )}
                                value={currentReinsurer.settlementwith}
                                onChange={(val) =>
                                    handleReinsurerFieldChange(
                                        'settlementwith',
                                        val as 'REINSURER' | 'BROKER'
                                    )
                                }
                                options={SETTLEMENT_WITH_OPTIONS.map((opt) => ({
                                    value: opt.value,
                                    label:
                                        opt.value === 'REINSURER'
                                            ? 'Reinsurer'
                                            : 'Broker',
                                }))}
                                size="sm"
                            />
                        </div>
                    </div>

                    {/* Checkboxes Section - Below the grid */}
                    <div className="flex flex-wrap gap-6 pt-4">
                        {/* Profit Commission Checkbox */}
                        <div className="flex items-center">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={
                                        currentReinsurer.isprofitcommission
                                    }
                                    onChange={(e) =>
                                        handleReinsurerFieldChange(
                                            'isprofitcommission',
                                            e.target.checked
                                        )
                                    }
                                    className="w-5 h-5 rounded border-2 border-slate-300 dark:border-slate-500 text-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 transition-all duration-200 cursor-pointer hover:border-primary-400 dark:hover:border-primary-500"
                                />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {t(
                                        'reinsurance.treaty.profitCommission',
                                        'Profit Commission'
                                    )}
                                </span>
                            </label>
                        </div>

                        {/* Collateral Flag Checkbox */}
                        <div className="flex items-center">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={currentReinsurer.collateralflag}
                                    onChange={(e) =>
                                        handleReinsurerFieldChange(
                                            'collateralflag',
                                            e.target.checked
                                        )
                                    }
                                    className="w-5 h-5 rounded border-2 border-slate-300 dark:border-slate-500 text-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 transition-all duration-200 cursor-pointer hover:border-primary-400 dark:hover:border-primary-500"
                                />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {t(
                                        'reinsurance.treaty.collateralFlag',
                                        'Collateral Required'
                                    )}
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* Conditional Fields - Collateral Details */}
                    {currentReinsurer.collateralflag && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                            {/* Collateral Type */}
                            <div>
                                <Select
                                    label={t(
                                        'reinsurance.treaty.collateralType',
                                        'Collateral Type'
                                    )}
                                    value={currentReinsurer.collateraltype}
                                    onChange={(val) =>
                                        handleReinsurerFieldChange(
                                            'collateraltype',
                                            val as CollateralType | ''
                                        )
                                    }
                                    options={COLLATERAL_TYPE_OPTIONS.map(
                                        (opt) => ({
                                            value: opt.value,
                                            label: opt.label,
                                        })
                                    )}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                    required
                                    size="sm"
                                />
                            </div>

                            {/* Withheld Percentage - Visible when collateraltype is 'withheld' */}
                            {currentReinsurer.collateraltype === 'withheld' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        {t(
                                            'reinsurance.treaty.withheldPercentage',
                                            'Withheld Percentage %'
                                        )}{' '}
                                        <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        value={
                                            currentReinsurer.withheldpercentage ||
                                            ''
                                        }
                                        onChange={(e) =>
                                            handleReinsurerFieldChange(
                                                'withheldpercentage',
                                                parseFloat(e.target.value) || ''
                                            )
                                        }
                                        className="input-base w-full"
                                        min={0}
                                        max={100}
                                        step="0.01"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Form Actions */}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={resetReinsurerForm}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={addOrUpdateReinsurer}
                            disabled={
                                !currentReinsurer.reinsurercode ||
                                !currentReinsurer.participationpercent ||
                                (currentReinsurer.commissiontype === 'FIXED' &&
                                    !currentReinsurer.fixedcommissionrate) ||
                                (currentReinsurer.collateralflag &&
                                    !currentReinsurer.collateraltype) ||
                                (currentReinsurer.collateralflag &&
                                    currentReinsurer.collateraltype ===
                                        'withheld' &&
                                    !currentReinsurer.withheldpercentage)
                            }
                        >
                            {editingIndex !== null
                                ? t('common.update', 'Update')
                                : t('common.add', 'Add')}
                        </Button>
                    </div>
                </div>
            )}

            {reinsurers.length === 0 && !showReinsurerForm && (
                <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>
                        {t(
                            'reinsurance.treaty.noReinsurers',
                            'No reinsurers added yet'
                        )}
                    </p>
                    <p className="text-sm">
                        {t(
                            'reinsurance.treaty.addReinsurerHint',
                            'Click "Add Reinsurer" to add participation details'
                        )}
                    </p>
                </div>
            )}

            {/* Commission Details Modal */}
            <CommissionDetailsModal
                isOpen={showCommissionModal}
                onClose={() => setShowCommissionModal(false)}
                commissionType={currentReinsurer.commissiontype}
                isProfitCommission={currentReinsurer.isprofitcommission}
                commissions={currentReinsurer.commissions}
                profitSharingBands={currentReinsurer.profitSharingBands}
                onSave={handleSaveCommissionDetails}
            />

            {/* Validation Error Modal */}
            <Modal
                isOpen={showValidationModal}
                onClose={() => setShowValidationModal(false)}
                title={t('reinsurance.validation.error', 'Validation Error')}
                size="sm"
            >
                <div className="p-6">
                    <div className="flex items-start gap-4">
                        <div className="shrink-0">
                            <AlertCircle className="w-12 h-12 text-rose-500" />
                        </div>
                        <div className="flex-1">
                            <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">
                                {validationMessage}
                            </p>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button
                            variant="primary"
                            onClick={() => setShowValidationModal(false)}
                        >
                            {t('common.ok', 'OK')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={showDeleteConfirmModal}
                onClose={() => setShowDeleteConfirmModal(false)}
                title={t(
                    'reinsurance.treaty.confirmDeleteReinsurer',
                    'Confirm Delete'
                )}
                size="sm"
            >
                <div className="p-6">
                    <div className="flex items-start gap-4">
                        <div className="shrink-0">
                            <AlertCircle className="w-12 h-12 text-amber-500" />
                        </div>
                        <div className="flex-1">
                            <p className="text-slate-700 dark:text-slate-300 mb-2">
                                {t(
                                    'reinsurance.treaty.deleteReinsurerMessage',
                                    'Are you sure you want to remove this reinsurer participation?'
                                )}
                            </p>
                            {reinsurerToDelete && (
                                <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                        {reinsurerToDelete.reinsurer
                                            .reinsurername ||
                                            reinsurerToDelete.reinsurer
                                                .reinsurercode}
                                    </p>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">
                                        {
                                            reinsurerToDelete.reinsurer
                                                .participationpercent
                                        }
                                        % participation
                                    </p>
                                </div>
                            )}
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                                {t(
                                    'reinsurance.treaty.deleteReinsurerNote',
                                    'Note: This will be permanently deleted when you save the treaty.'
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button
                            variant="outline"
                            onClick={() => setShowDeleteConfirmModal(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button variant="danger" onClick={handleConfirmDelete}>
                            {t('common.remove', 'Remove')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}
