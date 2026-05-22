/**
 * CommissionOverridesStep - Step 4 of Add Program Modal
 * Allows configuring commission overrides for specific treaty-reinsurer combinations
 */
import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select, Checkbox } from '@/components/ui/form-inputs'
import { FormField } from '@/components/ui'
import { Plus, Trash2, DollarSign, TrendingUp, Settings } from 'lucide-react'
import { useState } from 'react'
import type {
    CommissionOverride,
    ProgramFormData,
    CommissionSetup,
} from '../../types'
import { COMMISSION_TYPE_OPTIONS } from '../../types'
import { ProgramCommissionDetailsModal } from './ProgramCommissionDetailsModal'

interface CommissionOverridesStepProps {
    formData: ProgramFormData
    onUpdateField: (
        field: 'commissionOverrides',
        value: CommissionOverride[]
    ) => void
    errors: Record<string, string>
}

export function CommissionOverridesStep({
    formData,
    onUpdateField,
    errors,
}: CommissionOverridesStepProps) {
    const { t } = useTranslation()
    const [showAddForm, setShowAddForm] = useState(false)
    const [reinsurersByTreaty, setReinsurersByTreaty] = useState<
        Record<string, Array<{ value: string; label: string }>>
    >({})
    const [showCommissionModal, setShowCommissionModal] = useState(false)
    const [editingCommissionIndex, setEditingCommissionIndex] = useState<
        number | null
    >(null)

    const handleAdd = () => {
        const newOverride: CommissionOverride = {
            id: `temp-${Date.now()}`,
            treatyCode: '',
            reinsurerCode: '',
            commissionType: 'FIXED',
            fixedCommissionRate: null,
            isProfitCommission: false,
            isActive: true,
            commissionSetups: [],
        }

        onUpdateField('commissionOverrides', [
            ...formData.commissionOverrides,
            newOverride,
        ])
        setShowAddForm(false)
    }

    const handleRemove = (index: number) => {
        const updated = formData.commissionOverrides.filter(
            (_, i) => i !== index
        )
        onUpdateField('commissionOverrides', updated)
    }

    const handleOpenCommissionModal = (index: number) => {
        setEditingCommissionIndex(index)
        setShowCommissionModal(true)
    }

    const handleSaveCommissionDetails = (
        commissionSetups: CommissionSetup[]
    ) => {
        if (editingCommissionIndex === null) return

        const updated = formData.commissionOverrides.map((item, i) => {
            if (i !== editingCommissionIndex) return item
            return { ...item, commissionSetups }
        })
        onUpdateField('commissionOverrides', updated)
        setShowCommissionModal(false)
        setEditingCommissionIndex(null)
    }

    const fetchReinsurersForTreaty = async (treatyCode: string) => {
        if (reinsurersByTreaty[treatyCode]) {
            console.log('Reinsurers already cached for treaty:', treatyCode)
            return // Already fetched
        }

        console.log('Fetching reinsurers for treaty:', treatyCode)

        try {
            const { treatyService } = await import('@/services/reinsurance')
            const { apiClient, getSelectedConfig } =
                await import('@/utils/apiClient')
            const { API_ENDPOINTS } = await import('@/constants/api')

            const { companycode, regcode } = getSelectedConfig()

            // Step 1: Get reinsurer distribution for this treaty
            console.log('Calling GetReinsurerDistribution...')
            const distributionResponse =
                await treatyService.getReinsurerDistribution({
                    treatycode: treatyCode,
                })

            console.log('Distribution response:', distributionResponse)

            if (
                !distributionResponse ||
                !distributionResponse.data ||
                distributionResponse.data.length === 0
            ) {
                console.warn('No reinsurers found for treaty:', treatyCode)
                setReinsurersByTreaty((prev) => ({ ...prev, [treatyCode]: [] }))
                return
            }

            // Step 2: Get reinsurer master to get names
            console.log('Calling GetReinsurerMaster...')
            const masterResponse = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
                { companycode, regcode }
            )

            console.log('Master response:', masterResponse)

            if (
                masterResponse.data?.statusCode === 200 &&
                masterResponse.data?.response
            ) {
                const reinsurerMasterList = masterResponse.data.response || []

                // Step 3: Match distribution with master data to get names
                const options = distributionResponse.data.map((dist: any) => {
                    const master = reinsurerMasterList.find(
                        (m: any) => m.reinsurercode === dist.reinsurercode
                    )
                    return {
                        value: dist.reinsurercode,
                        label: master?.reinsurername || dist.reinsurercode,
                    }
                })

                console.log('Final reinsurer options:', options)
                setReinsurersByTreaty((prev) => ({
                    ...prev,
                    [treatyCode]: options,
                }))
            } else {
                console.error('Failed to fetch reinsurer master')
            }
        } catch (error) {
            console.error('Failed to load reinsurers for treaty:', error)
        }
    }

    const handleUpdate = (
        index: number,
        field: keyof CommissionOverride,
        value: unknown,
        additionalUpdates?: Partial<CommissionOverride>
    ) => {
        console.log('handleUpdate called:', {
            index,
            field,
            value,
            additionalUpdates,
        })

        const updated = formData.commissionOverrides.map((item, i) => {
            if (i !== index) return item
            const newItem = { ...item, [field]: value, ...additionalUpdates }
            console.log('Updated item:', newItem)
            return newItem
        })

        console.log('Calling onUpdateField with updated array:', updated)
        onUpdateField('commissionOverrides', updated)

        // Fetch reinsurers when treaty is selected
        if (field === 'treatyCode' && typeof value === 'string' && value) {
            console.log('Condition met - calling fetchReinsurersForTreaty')
            fetchReinsurersForTreaty(value)
        } else {
            console.log('Condition NOT met for fetching reinsurers:', {
                field,
                isTreatyCode: field === 'treatyCode',
                isString: typeof value === 'string',
                hasTruthyValue: !!value,
            })
        }
    }

    // Get available treaty codes from cession config (exclude RETENTION)
    const treatyCodes = formData.cessionConfig.selectedTreatyTypes
        .flatMap((tt) => tt.selectedTreaties)
        .filter((t) => t.treatyCode !== 'RETENTION')
        .map((t) => ({
            value: t.treatyCode,
            label: `${t.treatyCode} - ${t.treatyName}`,
        }))

    // Debug: Log available treaties
    console.log('Commission Overrides - Available Treaties:', treatyCodes)
    console.log(
        'Commission Overrides - All Treaty Types:',
        formData.cessionConfig.selectedTreatyTypes
    )

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.programs.form.commissionOverridesHint',
                            'Override commission rates for specific treaty-reinsurer combinations (Optional)'
                        )}
                    </p>
                </div>
                {!showAddForm && (
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => setShowAddForm(true)}
                        disabled={treatyCodes.length === 0}
                    >
                        {t('common.add', 'Add Override')}
                    </Button>
                )}
            </div>

            {errors.commissionOverrides && (
                <p className="text-sm text-rose-600">
                    {errors.commissionOverrides}
                </p>
            )}

            {/* Warning when no treaties are configured */}
            {treatyCodes.length === 0 && (
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                        {t(
                            'reinsurance.programs.noTreatiesWarning',
                            'No treaties configured. Please add treaty types and treaties in Step 2 (Cession Config) before adding commission overrides.'
                        )}
                    </p>
                </div>
            )}

            {/* List of commission overrides */}
            {formData.commissionOverrides.length > 0 && (
                <div className="space-y-3">
                    {formData.commissionOverrides.map((override, index) => (
                        <div
                            key={override.id}
                            className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-white dark:bg-slate-800"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <DollarSign className="w-4 h-4 text-blue-500" />
                                    <span className="font-medium text-sm">
                                        Override #{index + 1}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {(override.commissionType ===
                                        'SLIDINGSCALE' ||
                                        override.isProfitCommission) && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            icon={
                                                <Settings className="w-4 h-4" />
                                            }
                                            onClick={() =>
                                                handleOpenCommissionModal(index)
                                            }
                                            className="text-amber-600 border-amber-300 hover:bg-amber-50 dark:text-amber-400 dark:border-amber-700 dark:hover:bg-amber-900/20 text-xs"
                                        >
                                            Commission Detail
                                            {override.commissionSetups.length >
                                                0 && (
                                                <span className="ml-1 px-1.5 py-0.5 text-xs bg-amber-100 dark:bg-amber-900/50 rounded-full">
                                                    {
                                                        override
                                                            .commissionSetups
                                                            .length
                                                    }
                                                </span>
                                            )}
                                        </Button>
                                    )}
                                    <IconButton
                                        icon={<Trash2 />}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemove(index)}
                                        className="text-slate-400 hover:text-rose-600!"
                                        aria-label="Remove override"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <FormField label="Treaty Code">
                                    <Select
                                        options={treatyCodes}
                                        value={override.treatyCode || ''}
                                        onChange={(value) => {
                                            console.log(
                                                '=== TREATY SELECTION START ==='
                                            )
                                            console.log(
                                                'Treaty selected value:',
                                                value
                                            )
                                            console.log(
                                                'Treaty selected type:',
                                                typeof value
                                            )
                                            console.log(
                                                'Override index:',
                                                index
                                            )
                                            console.log(
                                                'Current override:',
                                                override
                                            )

                                            // Update treaty and clear reinsurer in one call
                                            handleUpdate(
                                                index,
                                                'treatyCode',
                                                value,
                                                { reinsurerCode: '' }
                                            )

                                            console.log(
                                                '=== TREATY SELECTION END ==='
                                            )
                                        }}
                                        placeholder="Select Treaty"
                                    />
                                </FormField>

                                <FormField label="Reinsurer Code">
                                    <Select
                                        options={
                                            override.treatyCode &&
                                            reinsurersByTreaty[
                                                override.treatyCode
                                            ]
                                                ? reinsurersByTreaty[
                                                      override.treatyCode
                                                  ]
                                                : []
                                        }
                                        value={override.reinsurerCode || ''}
                                        onChange={(value) => {
                                            console.log(
                                                'Reinsurer selected:',
                                                value
                                            )
                                            handleUpdate(
                                                index,
                                                'reinsurerCode',
                                                value
                                            )
                                        }}
                                        placeholder={
                                            override.treatyCode
                                                ? 'Select Reinsurer'
                                                : 'Select Treaty first'
                                        }
                                        disabled={!override.treatyCode}
                                    />
                                </FormField>

                                <FormField label="Commission Type">
                                    <Select
                                        options={COMMISSION_TYPE_OPTIONS}
                                        value={
                                            override.commissionType || 'FIXED'
                                        }
                                        onChange={(value) => {
                                            console.log(
                                                'Commission Type selected:',
                                                value
                                            )
                                            handleUpdate(
                                                index,
                                                'commissionType',
                                                value
                                            )
                                        }}
                                    />
                                </FormField>

                                {override.commissionType === 'FIXED' && (
                                    <FormField label="Fixed Rate (%)">
                                        <Input
                                            type="number"
                                            value={
                                                override.fixedCommissionRate ??
                                                ''
                                            }
                                            onChange={(e) =>
                                                handleUpdate(
                                                    index,
                                                    'fixedCommissionRate',
                                                    e.target.value
                                                        ? parseFloat(
                                                              e.target.value
                                                          )
                                                        : null
                                                )
                                            }
                                            placeholder="0.00"
                                            min={0}
                                            max={100}
                                            step={0.01}
                                        />
                                    </FormField>
                                )}
                            </div>

                            <div className="mt-3">
                                <Checkbox
                                    label="Profit Commission"
                                    checked={override.isProfitCommission}
                                    onChange={(e) =>
                                        handleUpdate(
                                            index,
                                            'isProfitCommission',
                                            e.target.checked
                                        )
                                    }
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add form */}
            {showAddForm && (
                <div className="border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-lg p-4 bg-blue-50/50 dark:bg-blue-900/10">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-400">
                            New Commission Override
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="primary" size="sm" onClick={handleAdd}>
                            {t('common.add', 'Add')}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAddForm(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                    </div>
                </div>
            )}

            {formData.commissionOverrides.length === 0 && !showAddForm && (
                <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                    <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                        {t(
                            'reinsurance.programs.noCommissionOverrides',
                            'No commission overrides added (Optional)'
                        )}
                    </p>
                </div>
            )}

            {/* Commission Details Modal */}
            {editingCommissionIndex !== null && (
                <ProgramCommissionDetailsModal
                    isOpen={showCommissionModal}
                    onClose={() => {
                        setShowCommissionModal(false)
                        setEditingCommissionIndex(null)
                    }}
                    commissionType={
                        formData.commissionOverrides[editingCommissionIndex]
                            .commissionType
                    }
                    isProfitCommission={
                        formData.commissionOverrides[editingCommissionIndex]
                            .isProfitCommission
                    }
                    commissionSetups={
                        formData.commissionOverrides[editingCommissionIndex]
                            .commissionSetups
                    }
                    onSave={handleSaveCommissionDetails}
                />
            )}
        </div>
    )
}

export default CommissionOverridesStep
