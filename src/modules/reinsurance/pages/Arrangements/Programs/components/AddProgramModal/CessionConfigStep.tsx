/**
 * CessionConfigStep - Step 2 of Add Program Modal
 * Select Treaty Type first, then add treaties under each type
 */
import { Button, IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import { Input } from '@/components/ui/form-inputs/Input'
import { API_ENDPOINTS } from '@/constants/api'
import type { TreatySetup } from '@/types/reinsurance/masters.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import clsx from 'clsx'
import {
    AlertCircle,
    DollarSign,
    GripVertical,
    Layers,
    Loader2,
    Plus,
    Settings,
    Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import type {
    CessionConfigTreaty,
    CessionConfigTreatyType,
    CommissionSetup,
    ProgramFormData,
} from '../../types'
import { getFieldVisibility } from '../../hooks'
import { ProgramCommissionDetailsModal } from './ProgramCommissionDetailsModal'

interface TreatyTypeMaster {
    treatytypeid: string
    treatytypecode: string
    treatytypename: string
    treatycategory: string
    businesstype: string
}

interface CessionConfigStepRHFProps {
    onTrackDeletions: (newTreatyTypes: CessionConfigTreatyType[]) => void
}

export function CessionConfigStep({
    onTrackDeletions,
}: CessionConfigStepRHFProps) {
    const {
        watch,
        setValue,
        formState: { errors },
    } = useFormContext<ProgramFormData>()
    const selectedTreatyTypes = watch('cessionConfig.selectedTreatyTypes')
    const [treatyTypeMasters, setTreatyTypeMasters] = useState<
        TreatyTypeMaster[]
    >([])
    const [treaties, setTreaties] = useState<TreatySetup[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [selectedTreatyTypeCode, setSelectedTreatyTypeCode] =
        useState<string>('')
    const [dragTreatyTypeIndex, setDragTreatyTypeIndex] = useState<
        number | null
    >(null)

    // Helper to update cession config in RHF and track deletions
    const updateTreatyTypes = useCallback(
        (newTypes: CessionConfigTreatyType[]) => {
            onTrackDeletions(newTypes)
            setValue('cessionConfig.selectedTreatyTypes', newTypes)
        },
        [setValue, onTrackDeletions]
    )

    useEffect(() => {
        const loadData = async () => {
            try {
                const { companycode } = getSelectedConfig()
                const [treatyTypeRes, treatyRes] = await Promise.all([
                    apiClient.post(
                        API_ENDPOINTS.REINSURANCE.GET_TREATY_TYPE_MASTER,
                        { companycode }
                    ),
                    apiClient.post(API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP, {
                        companycode,
                    }),
                ])

                if (treatyTypeRes.data?.statusCode === 200) {
                    setTreatyTypeMasters(treatyTypeRes.data.response || [])
                }
                if (treatyRes.data?.statusCode === 200) {
                    setTreaties(
                        (treatyRes.data.response || []).filter(
                            (t: TreatySetup) => t.isactive !== false
                        )
                    )
                }
            } catch (err) {
                console.error('Failed to load data:', err)
                setError('Failed to load data')
            } finally {
                setIsLoading(false)
            }
        }
        loadData()
    }, [])

    // Get available treaty type options (allow multiple instances of the same type)
    const treatyTypeOptions = useMemo(() => {
        // Allow all treaty types to be added multiple times
        return treatyTypeMasters.map((tt) => ({
            value: tt.treatytypecode,
            label: tt.treatytypename,
        }))
    }, [treatyTypeMasters])

    // Get treaties for a specific treaty type (excluding already selected across ALL instances of this type)
    const getTreatyOptions = useCallback(
        (treatyTypeCode: string) => {
            // Collect all treaty codes already selected across ALL instances of this treaty type
            const allSelectedTreatyCodes = new Set<string>()
            selectedTreatyTypes
                .filter((tt) => tt.treatytypecode === treatyTypeCode)
                .forEach((tt) => {
                    tt.selectedTreaties.forEach((t) => {
                        allSelectedTreatyCodes.add(t.treatyCode)
                    })
                })

            return treaties
                .filter(
                    (t) =>
                        t.treatytypecode === treatyTypeCode &&
                        !allSelectedTreatyCodes.has(t.treatycode)
                )
                .map((t) => ({
                    value: t.treatycode,
                    label: `${t.treatyname} (${t.treatycode})`,
                }))
        },
        [treaties, selectedTreatyTypes]
    )

    // Add treaty type handler - supports multiple instances of the same treaty type
    const handleAddTreatyType = useCallback(() => {
        if (!selectedTreatyTypeCode) return
        const tt = treatyTypeMasters.find(
            (t) => t.treatytypecode === selectedTreatyTypeCode
        )
        if (!tt) return

        // Check if this is NETRETENTION treaty type
        const isNetRetention = tt.treatytypecode === 'NETRETENTION'

        // Generate unique instance ID to allow multiple instances of the same treaty type
        const instanceId = `${tt.treatytypecode}-${Date.now()}`

        // Count existing instances of this treaty type for display numbering
        const existingCount = selectedTreatyTypes.filter(
            (existing) => existing.treatytypecode === tt.treatytypecode
        ).length

        const newTreatyType: CessionConfigTreatyType = {
            treatytypeid: tt.treatytypeid,
            treatytypecode: tt.treatytypecode,
            treatytypename:
                existingCount > 0
                    ? `${tt.treatytypename} (${existingCount + 1})`
                    : tt.treatytypename,
            treatycategory: tt.treatycategory,
            businesstype: tt.businesstype,
            instanceId, // Unique instance identifier for multiple instances
            selectedTreaties: isNetRetention
                ? [
                      {
                          id: `temp-retention-${Date.now()}`,
                          treatyId: 'RETENTION',
                          treatyCode: 'RETENTION',
                          treatyName: 'Net Retention',
                          treatyTypeCode: tt.treatytypecode,
                          treatyTypeName: tt.treatytypename,
                          sequence: 1,
                          cessionpercentage: null,
                          maxcessionlimit: null,
                          retentionamount: null,
                          surpluslinesize: null,
                          nooflines: null,
                          surplustotalcapacity: null,
                          businesstype: tt.businesstype,
                          treatytypecode: tt.treatytypecode,
                          // Commission overrides
                          commissionOverrides: [],
                      },
                  ]
                : [],
            isExpanded: true,
        }
        updateTreatyTypes([...selectedTreatyTypes, newTreatyType])
        setSelectedTreatyTypeCode('')
    }, [
        selectedTreatyTypeCode,
        treatyTypeMasters,
        selectedTreatyTypes,
        updateTreatyTypes,
    ])

    // Remove treaty type handler - uses instanceId for unique identification
    const handleRemoveTreatyType = useCallback(
        (instanceIdOrCode: string) => {
            updateTreatyTypes(
                selectedTreatyTypes.filter((tt) =>
                    // Support both instanceId (new) and treatytypecode (legacy)
                    tt.instanceId
                        ? tt.instanceId !== instanceIdOrCode
                        : tt.treatytypecode !== instanceIdOrCode
                )
            )
        },
        [selectedTreatyTypes, updateTreatyTypes]
    )

    // Add treaty to a treaty type - uses instanceId for unique identification
    const handleAddTreaty = useCallback(
        (instanceIdOrCode: string, treatyCode: string) => {
            const treaty = treaties.find((t) => t.treatycode === treatyCode)
            // Find the treaty type instance by instanceId or treatytypecode
            const existingTreatyType = selectedTreatyTypes.find((tt) =>
                tt.instanceId
                    ? tt.instanceId === instanceIdOrCode
                    : tt.treatytypecode === instanceIdOrCode
            )
            const treatyType = treatyTypeMasters.find(
                (tt) => tt.treatytypecode === existingTreatyType?.treatytypecode
            )
            if (!treaty || !treatyType || !existingTreatyType) return

            // Calculate next sequence number based on existing treaties in this treaty type
            const nextSequence = existingTreatyType.selectedTreaties.length + 1

            const newTreaty: CessionConfigTreaty = {
                id: `temp-${Date.now()}`,
                treatyId: treaty.treatyid,
                treatyCode: treaty.treatycode,
                treatyName: treaty.treatyname,
                treatyTypeCode: existingTreatyType.treatytypecode,
                treatyTypeName: treatyType.treatytypename,
                sequence: nextSequence,
                cessionpercentage: null,
                maxcessionlimit: null,
                retentionamount: null,
                surpluslinesize: null,
                nooflines: null,
                surplustotalcapacity: null,
                businesstype: treatyType.businesstype,
                treatytypecode: treatyType.treatytypecode,
                // Commission overrides
                commissionOverrides: [],
            }

            updateTreatyTypes(
                selectedTreatyTypes.map((tt) =>
                    (
                        tt.instanceId
                            ? tt.instanceId === instanceIdOrCode
                            : tt.treatytypecode === instanceIdOrCode
                    )
                        ? {
                              ...tt,
                              selectedTreaties: [
                                  ...tt.selectedTreaties,
                                  newTreaty,
                              ],
                          }
                        : tt
                )
            )
        },
        [treaties, treatyTypeMasters, selectedTreatyTypes, updateTreatyTypes]
    )

    // Remove treaty handler - uses instanceId for unique identification
    const handleRemoveTreaty = useCallback(
        (instanceIdOrCode: string, treatyCode: string) => {
            updateTreatyTypes(
                selectedTreatyTypes.map((tt) =>
                    (
                        tt.instanceId
                            ? tt.instanceId === instanceIdOrCode
                            : tt.treatytypecode === instanceIdOrCode
                    )
                        ? {
                              ...tt,
                              selectedTreaties: tt.selectedTreaties
                                  .filter((t) => t.treatyCode !== treatyCode)
                                  // Resequence remaining treaties
                                  .map((t, idx) => ({
                                      ...t,
                                      sequence: idx + 1,
                                  })),
                          }
                        : tt
                )
            )
        },
        [selectedTreatyTypes, updateTreatyTypes]
    )

    // Treaty type reordering handlers
    const handleTreatyTypeDragStart = (index: number) => {
        setDragTreatyTypeIndex(index)
    }

    const handleTreatyTypeDragEnter = (index: number) => {
        if (dragTreatyTypeIndex === null || dragTreatyTypeIndex === index)
            return
        const reordered = [...selectedTreatyTypes]
        const [removed] = reordered.splice(dragTreatyTypeIndex, 1)
        reordered.splice(index, 0, removed)
        updateTreatyTypes(reordered)
        setDragTreatyTypeIndex(index)
    }

    const handleTreatyTypeDragEnd = () => {
        setDragTreatyTypeIndex(null)
    }

    // Reorder treaties within a treaty type - updates sequences automatically
    const handleReorderTreaties = useCallback(
        (
            instanceIdOrCode: string,
            reorderedTreaties: CessionConfigTreaty[]
        ) => {
            updateTreatyTypes(
                selectedTreatyTypes.map((tt) =>
                    (
                        tt.instanceId
                            ? tt.instanceId === instanceIdOrCode
                            : tt.treatytypecode === instanceIdOrCode
                    )
                        ? {
                              ...tt,
                              selectedTreaties: reorderedTreaties,
                          }
                        : tt
                )
            )
        },
        [selectedTreatyTypes, updateTreatyTypes]
    )

    // Update treaty field handler - uses instanceId for unique identification
    const handleUpdateTreatyField = useCallback(
        (
            instanceIdOrCode: string,
            treatyCode: string,
            field: keyof CessionConfigTreaty,
            value: CessionConfigTreaty[keyof CessionConfigTreaty]
        ) => {
            console.log('handleUpdateTreatyField:', {
                instanceIdOrCode,
                treatyCode,
                field,
                value,
            })

            const updatedTypes = selectedTreatyTypes.map((tt) =>
                (
                    tt.instanceId
                        ? tt.instanceId === instanceIdOrCode
                        : tt.treatytypecode === instanceIdOrCode
                )
                    ? {
                          ...tt,
                          selectedTreaties: tt.selectedTreaties.map((t) =>
                              t.treatyCode === treatyCode
                                  ? { ...t, [field]: value }
                                  : t
                          ),
                      }
                    : tt
            )

            console.log('Updated types:', updatedTypes)

            updateTreatyTypes(updatedTypes)
        },
        [selectedTreatyTypes, updateTreatyTypes]
    )

    const totalTypes = selectedTreatyTypes.length
    const totalTreaties = selectedTreatyTypes.reduce(
        (a, tt) => a + tt.selectedTreaties.length,
        0
    )

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
                <span className="ml-2 text-sm text-slate-500">Loading...</span>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex items-center justify-center py-12 text-red-500">
                <AlertCircle className="w-5 h-5 mr-2" />
                <span className="text-sm">{error}</span>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {/* Header - Add Treaty Type */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Cession Config
                    </span>
                    {totalTypes > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                            {totalTypes} type{totalTypes !== 1 ? 's' : ''} ·{' '}
                            {totalTreaties} layer
                            {totalTreaties !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>

                {/* Add Treaty Type */}
                <div className="flex items-center gap-3">
                    <Select
                        value={selectedTreatyTypeCode}
                        onChange={(v) => setSelectedTreatyTypeCode(v as string)}
                        options={treatyTypeOptions}
                        placeholder="Select layer type..."
                        size="md"
                        className="w-80"
                        disabled={treatyTypeOptions.length === 0}
                    />
                    <Button
                        variant="primary"
                        size="md"
                        onClick={handleAddTreatyType}
                        disabled={!selectedTreatyTypeCode}
                        icon={<Plus className="w-4 h-4" />}
                        className="whitespace-nowrap min-w-[120px]"
                    >
                        Add Type
                    </Button>
                </div>
            </div>

            {/* Error */}
            {errors.cessionConfig?.selectedTreatyTypes?.message && (
                <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 dark:bg-red-900/20 px-2 py-1.5 rounded">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.cessionConfig.selectedTreatyTypes.message as string}
                </div>
            )}

            {/* Treaty Types List */}
            {selectedTreatyTypes.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                    <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-1" />
                    <p className="text-xs text-slate-500">
                        No layer types added. Select a treaty type above.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {selectedTreatyTypes.map((tt, idx) => {
                        // Use instanceId if available, fallback to treatytypecode for legacy
                        const instanceKey = tt.instanceId || tt.treatytypecode
                        return (
                            <TreatyTypeSection
                                key={instanceKey}
                                treatyType={tt}
                                index={idx}
                                isDraggingType={dragTreatyTypeIndex === idx}
                                treatyOptions={getTreatyOptions(
                                    tt.treatytypecode
                                )}
                                onRemoveType={() =>
                                    handleRemoveTreatyType(instanceKey)
                                }
                                onAddTreaty={(code) =>
                                    handleAddTreaty(instanceKey, code)
                                }
                                onRemoveTreaty={(code) =>
                                    handleRemoveTreaty(instanceKey, code)
                                }
                                onUpdateField={(code, field, val) =>
                                    handleUpdateTreatyField(
                                        instanceKey,
                                        code,
                                        field,
                                        val
                                    )
                                }
                                onTypeDragStart={handleTreatyTypeDragStart}
                                onTypeDragEnter={handleTreatyTypeDragEnter}
                                onTypeDragEnd={handleTreatyTypeDragEnd}
                                onReorderTreaties={(reorderedTreaties) =>
                                    handleReorderTreaties(
                                        instanceKey,
                                        reorderedTreaties
                                    )
                                }
                            />
                        )
                    })}
                </div>
            )}
        </div>
    )
}

// ============================================================================
// TREATY TYPE SECTION (No Accordion - Always Expanded)
// ============================================================================

interface TreatyTypeSectionProps {
    treatyType: CessionConfigTreatyType
    index: number
    isDraggingType: boolean
    treatyOptions: Array<{ value: string; label: string }>
    onRemoveType: () => void
    onAddTreaty: (code: string) => void
    onRemoveTreaty: (code: string) => void
    onUpdateField: (
        code: string,
        field: keyof CessionConfigTreaty,
        val: CessionConfigTreaty[keyof CessionConfigTreaty]
    ) => void
    onTypeDragStart: (index: number) => void
    onTypeDragEnter: (index: number) => void
    onTypeDragEnd: () => void
    onReorderTreaties: (reorderedTreaties: CessionConfigTreaty[]) => void
}

function TreatyTypeSection({
    treatyType,
    index,
    isDraggingType,
    treatyOptions,
    onRemoveType,
    onAddTreaty,
    onRemoveTreaty,
    onUpdateField,
    onTypeDragStart,
    onTypeDragEnter,
    onTypeDragEnd,
    onReorderTreaties,
}: TreatyTypeSectionProps) {
    const [selectedTreatyCode, setSelectedTreatyCode] = useState('')
    const [editingCommissionTreaty, setEditingCommissionTreaty] = useState<
        string | null
    >(null)
    const [isDragOver, setIsDragOver] = useState(false)
    // Treaty drag state for reordering individual treaties
    const [dragTreatyIndex, setDragTreatyIndex] = useState<number | null>(null)
    const isProp = treatyType.treatycategory.toLowerCase() === 'proportional'
    const isNetRetention = treatyType.treatytypecode === 'NETRETENTION'
    const fieldVis = getFieldVisibility(treatyType.treatytypecode)

    // Treaty reordering handlers
    const handleTreatyDragStart = (treatyIndex: number) => {
        setDragTreatyIndex(treatyIndex)
    }

    const handleTreatyDragEnter = (treatyIndex: number) => {
        if (dragTreatyIndex === null || dragTreatyIndex === treatyIndex) return
        const reordered = [...treatyType.selectedTreaties]
        const [removed] = reordered.splice(dragTreatyIndex, 1)
        reordered.splice(treatyIndex, 0, removed)
        // Update sequence numbers after reorder
        const resequenced = reordered.map((t, idx) => ({
            ...t,
            sequence: idx + 1,
        }))
        onReorderTreaties(resequenced)
        setDragTreatyIndex(treatyIndex)
    }

    const handleTreatyDragEnd = () => {
        setDragTreatyIndex(null)
    }

    const handleAdd = () => {
        if (selectedTreatyCode) {
            onAddTreaty(selectedTreatyCode)
            setSelectedTreatyCode('')
        }
    }

    const handleOpenCommissionModal = (treatyCode: string) => {
        setEditingCommissionTreaty(treatyCode)
    }

    const handleCloseCommissionModal = () => {
        setEditingCommissionTreaty(null)
    }

    const handleSaveCommission = (overrides: any[]) => {
        if (editingCommissionTreaty) {
            console.log(
                'Saving commission overrides for treaty:',
                editingCommissionTreaty,
                overrides
            )
            onUpdateField(
                editingCommissionTreaty,
                'commissionOverrides',
                overrides
            )
        }
        setEditingCommissionTreaty(null)
    }

    const editingTreaty = editingCommissionTreaty
        ? treatyType.selectedTreaties.find(
              (t) => t.treatyCode === editingCommissionTreaty
          )
        : null

    return (
        <div
            className={clsx(
                'rounded-lg border overflow-hidden transition-all',
                isProp
                    ? 'border-emerald-200 dark:border-emerald-800'
                    : 'border-violet-200 dark:border-violet-800',
                isDraggingType &&
                    'opacity-50 border-blue-400 bg-blue-50 dark:bg-blue-900/20',
                isDragOver &&
                    !isDraggingType &&
                    'border-blue-400 border-2 bg-blue-50/50 dark:bg-blue-900/10'
            )}
            onDragOver={(e) => {
                e.preventDefault()
                e.stopPropagation()
            }}
            onDragEnter={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(true)
                onTypeDragEnter(index)
            }}
            onDragLeave={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(false)
            }}
            onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(false)
                onTypeDragEnd()
            }}
        >
            {/* Header with integrated search */}
            <div
                className={clsx(
                    'flex items-center justify-between gap-2 px-2 py-1.5',
                    isProp
                        ? 'bg-emerald-50 dark:bg-emerald-900/10'
                        : 'bg-violet-50 dark:bg-violet-900/10'
                )}
            >
                <div className="flex items-center gap-1.5 min-w-0">
                    {/* Drag Handle for Treaty Type */}
                    <div
                        draggable
                        onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'move'
                            e.dataTransfer.setData('text/plain', String(index))
                            onTypeDragStart(index)
                        }}
                        onDragEnd={(e) => {
                            e.stopPropagation()
                            setIsDragOver(false)
                            onTypeDragEnd()
                        }}
                        className="flex items-center justify-center w-5 h-5 bg-white dark:bg-slate-700 rounded text-slate-400 cursor-grab active:cursor-grabbing hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors shadow-xs"
                        title="Drag to reorder layer type"
                    >
                        <GripVertical className="w-3 h-3" />
                    </div>

                    <span className="w-4 h-4 shrink-0 flex items-center justify-center rounded text-[10px] font-bold bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 shadow-xs">
                        {index + 1}
                    </span>
                    <span className="text-xs font-medium text-slate-800 dark:text-white truncate">
                        {treatyType.treatytypename}
                    </span>
                </div>

                {/* Compact Search & Add - Hide for NETRETENTION */}
                <div className="flex items-center gap-1">
                    {!isNetRetention && (
                        <>
                            <Select
                                value={selectedTreatyCode}
                                onChange={(v) =>
                                    setSelectedTreatyCode(v as string)
                                }
                                options={treatyOptions}
                                placeholder="Add Layer..."
                                size="sm"
                                className="w-32 text-xs"
                                disabled={treatyOptions.length === 0}
                            />
                            <button
                                onClick={handleAdd}
                                disabled={!selectedTreatyCode}
                                className={clsx(
                                    'p-1 rounded',
                                    selectedTreatyCode
                                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                                        : 'bg-slate-200 text-slate-400 dark:bg-slate-600 cursor-not-allowed'
                                )}
                                title="Add Layer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                            </button>
                        </>
                    )}
                    <IconButton
                        icon={<Trash2 />}
                        variant="ghost"
                        size="sm"
                        onClick={onRemoveType}
                        className="text-slate-400 hover:text-red-500!"
                        aria-label="Remove Type"
                    />
                </div>
            </div>

            {/* Treaties Table */}
            {treatyType.selectedTreaties.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400 bg-white dark:bg-slate-800">
                    {isNetRetention
                        ? 'Configure retention settings below.'
                        : 'No Layers added. Search and add above.'}
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-800 overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-700/30 text-slate-600 dark:text-slate-400">
                                {!isNetRetention && (
                                    <th className="px-1 py-1.5 text-center font-medium w-8">
                                        {/* Drag handle column */}
                                    </th>
                                )}
                                <th className="px-3 py-1.5 text-left font-medium">
                                    Layer
                                </th>
                                {fieldVis.showCessionPercentage && (
                                    <th className="px-2 py-1.5 text-center font-medium w-20">
                                        Cession%
                                    </th>
                                )}
                                {fieldVis.showMaxCessionLimit && (
                                    <th className="px-2 py-1.5 text-center font-medium w-24">
                                        MaxLimit
                                    </th>
                                )}
                                {fieldVis.showRetentionAmount && (
                                    <th className="px-2 py-1.5 text-center font-medium w-24">
                                        Retention
                                    </th>
                                )}
                                {fieldVis.showSurplusLineSize && (
                                    <th className="px-2 py-1.5 text-center font-medium w-20">
                                        LineSize
                                    </th>
                                )}
                                {fieldVis.showNoOfLines && (
                                    <th className="px-2 py-1.5 text-center font-medium w-16">
                                        Lines
                                    </th>
                                )}
                                {fieldVis.showSurplusTotalCapacity && (
                                    <th className="px-2 py-1.5 text-center font-medium w-24">
                                        Capacity
                                    </th>
                                )}

                                <th className="px-2 py-1.5 text-center font-medium w-24">
                                    {!isNetRetention ? 'Actions' : ''}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {treatyType.selectedTreaties.map(
                                (treaty, treatyIdx) => (
                                    <TreatyRow
                                        key={treaty.treatyCode}
                                        treaty={treaty}
                                        index={treatyIdx}
                                        fieldVis={fieldVis}
                                        isNetRetention={isNetRetention}
                                        isDragging={
                                            dragTreatyIndex === treatyIdx
                                        }
                                        onRemove={() =>
                                            onRemoveTreaty(treaty.treatyCode)
                                        }
                                        onUpdate={(f, v) =>
                                            onUpdateField(
                                                treaty.treatyCode,
                                                f,
                                                v
                                            )
                                        }
                                        onOpenCommission={() =>
                                            handleOpenCommissionModal(
                                                treaty.treatyCode
                                            )
                                        }
                                        onDragStart={() =>
                                            handleTreatyDragStart(treatyIdx)
                                        }
                                        onDragEnter={() =>
                                            handleTreatyDragEnter(treatyIdx)
                                        }
                                        onDragEnd={handleTreatyDragEnd}
                                    />
                                )
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Commission Override Modal */}
            {editingTreaty && (
                <CommissionOverrideModal
                    isOpen={!!editingCommissionTreaty}
                    treatyCode={editingTreaty.treatyCode}
                    treatyName={editingTreaty.treatyName}
                    commissionOverrides={
                        editingTreaty.commissionOverrides || []
                    }
                    onSave={handleSaveCommission}
                    onClose={handleCloseCommissionModal}
                />
            )}
        </div>
    )
}

// ============================================================================
// COMMISSION OVERRIDE MODAL
// ============================================================================

interface CommissionOverrideModalProps {
    isOpen: boolean
    treatyCode: string
    treatyName: string
    commissionOverrides: any[]
    onSave: (overrides: any[]) => void
    onClose: () => void
}

function CommissionOverrideModal({
    isOpen,
    treatyCode,
    treatyName,
    commissionOverrides: initialOverrides,
    onSave,
    onClose,
}: CommissionOverrideModalProps) {
    const [overrides, setOverrides] = useState<any[]>(initialOverrides || [])
    const [reinsurersByTreaty, setReinsurersByTreaty] = useState<
        Array<{ value: string; label: string }>
    >([])
    const [isLoadingReinsurers, setIsLoadingReinsurers] = useState(false)
    const [editingCommissionDetailIndex, setEditingCommissionDetailIndex] =
        useState<number | null>(null)

    // Load reinsurers for this treaty
    useEffect(() => {
        if (isOpen && treatyCode) {
            loadReinsurersForTreaty()
        }
    }, [isOpen, treatyCode])

    const loadReinsurersForTreaty = async () => {
        setIsLoadingReinsurers(true)
        try {
            const { treatyService } = await import('@/services/reinsurance')
            const { apiClient, getSelectedConfig } =
                await import('@/utils/apiClient')
            const { API_ENDPOINTS } = await import('@/constants/api')
            const { companycode } = getSelectedConfig()

            // Get reinsurer distribution for this treaty
            const distributionResponse =
                await treatyService.getReinsurerDistribution({
                    treatycode: treatyCode,
                })

            if (
                distributionResponse?.data &&
                distributionResponse.data.length > 0
            ) {
                // Get reinsurer master to get names
                const masterResponse = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
                    { companycode }
                )

                if (
                    masterResponse.data?.statusCode === 200 &&
                    masterResponse.data?.response
                ) {
                    const reinsurerMasterList =
                        masterResponse.data.response || []
                    const options = distributionResponse.data.map(
                        (dist: any) => {
                            const master = reinsurerMasterList.find(
                                (m: any) =>
                                    m.reinsurercode === dist.reinsurercode
                            )
                            return {
                                value: dist.reinsurercode,
                                label:
                                    master?.reinsurername || dist.reinsurercode,
                            }
                        }
                    )
                    setReinsurersByTreaty(options)
                }
            }
        } catch (error) {
            console.error('Failed to load reinsurers:', error)
        } finally {
            setIsLoadingReinsurers(false)
        }
    }

    const handleAddOverride = () => {
        const newOverride = {
            id: `temp-${Date.now()}`,
            reinsurerCode: '',
            reinsurerName: '',
            commissionType: 'FIXED' as const,
            fixedCommissionRate: null,
            isProfitCommission: false,
            commissionSetups: [],
        }
        setOverrides([...overrides, newOverride])
    }

    const handleRemoveOverride = (index: number) => {
        setOverrides(overrides.filter((_, i) => i !== index))
    }

    const handleUpdateOverride = (index: number, field: string, value: any) => {
        const updated = overrides.map((override, i) => {
            if (i !== index) return override

            // If reinsurer is changed, update name too
            if (field === 'reinsurerCode') {
                const reinsurer = reinsurersByTreaty.find(
                    (r) => r.value === value
                )
                return {
                    ...override,
                    reinsurerCode: value,
                    reinsurerName: reinsurer?.label || value,
                }
            }

            return { ...override, [field]: value }
        })
        setOverrides(updated)
    }

    const handleSave = () => {
        // Filter out incomplete overrides (no reinsurer selected)
        const validOverrides = overrides.filter((o) => o.reinsurerCode)
        onSave(validOverrides)
    }

    const handleOpenCommissionDetails = (index: number) => {
        setEditingCommissionDetailIndex(index)
    }

    const handleCloseCommissionDetails = () => {
        setEditingCommissionDetailIndex(null)
    }

    const handleSaveCommissionDetails = (
        commissionSetups: CommissionSetup[]
    ) => {
        if (editingCommissionDetailIndex !== null) {
            handleUpdateOverride(
                editingCommissionDetailIndex,
                'commissionSetups',
                commissionSetups
            )
        }
        setEditingCommissionDetailIndex(null)
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Commission Overrides
                    </h3>
                    <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                            <span className="font-medium">{treatyName}</span>
                            <span className="text-slate-500 dark:text-slate-400">
                                {' '}
                                ({treatyCode})
                            </span>
                        </p>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {isLoadingReinsurers ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
                            <span className="ml-2 text-sm text-slate-500">
                                Loading reinsurers...
                            </span>
                        </div>
                    ) : overrides.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                            <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">
                                No commission overrides configured
                            </p>
                            <p className="text-xs mt-1">
                                Click "Add Override" to configure
                                reinsurer-specific commissions
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {overrides.map((override, index) => (
                                <div
                                    key={override.id}
                                    className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-slate-50 dark:bg-slate-800/50"
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                                            Override #{index + 1}
                                        </span>
                                        <IconButton
                                            icon={<Trash2 />}
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleRemoveOverride(index)
                                            }
                                            className="text-slate-400 hover:text-red-500!"
                                            aria-label="Remove override"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        {/* Reinsurer */}
                                        <div className="col-span-2">
                                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                Reinsurer *
                                            </label>
                                            <select
                                                value={override.reinsurerCode}
                                                onChange={(e) =>
                                                    handleUpdateOverride(
                                                        index,
                                                        'reinsurerCode',
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="">
                                                    Select Reinsurer
                                                </option>
                                                {reinsurersByTreaty.map((r) => (
                                                    <option
                                                        key={r.value}
                                                        value={r.value}
                                                    >
                                                        {r.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Commission Type */}
                                        <div>
                                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                Commission Type
                                            </label>
                                            <select
                                                value={override.commissionType}
                                                onChange={(e) =>
                                                    handleUpdateOverride(
                                                        index,
                                                        'commissionType',
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="FIXED">
                                                    Fixed
                                                </option>
                                                <option value="SLIDINGSCALE">
                                                    Sliding Scale
                                                </option>
                                            </select>
                                        </div>

                                        {/* Fixed Rate */}
                                        {override.commissionType ===
                                            'FIXED' && (
                                            <div>
                                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                    Rate (%)
                                                </label>
                                                <input
                                                    type="number"
                                                    value={
                                                        override.fixedCommissionRate ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        handleUpdateOverride(
                                                            index,
                                                            'fixedCommissionRate',
                                                            e.target.value
                                                                ? parseFloat(
                                                                      e.target
                                                                          .value
                                                                  )
                                                                : null
                                                        )
                                                    }
                                                    className="w-full px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 focus:ring-2 focus:ring-blue-500"
                                                    placeholder="0.00"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                />
                                            </div>
                                        )}

                                        {/* Profit Commission */}
                                        <div className="col-span-2">
                                            <label className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        override.isProfitCommission
                                                    }
                                                    onChange={(e) =>
                                                        handleUpdateOverride(
                                                            index,
                                                            'isProfitCommission',
                                                            e.target.checked
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                                    Profit Commission
                                                </span>
                                            </label>
                                        </div>

                                        {/* Commission Details Button */}
                                        {(override.commissionType ===
                                            'SLIDINGSCALE' ||
                                            override.isProfitCommission) && (
                                            <div className="col-span-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    icon={
                                                        <Settings className="w-3.5 h-3.5" />
                                                    }
                                                    onClick={() =>
                                                        handleOpenCommissionDetails(
                                                            index
                                                        )
                                                    }
                                                    className="text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700 hover:bg-amber-50! dark:hover:bg-amber-900/20! text-xs"
                                                >
                                                    Commission Details
                                                    {override.commissionSetups &&
                                                        override
                                                            .commissionSetups
                                                            .length > 0 && (
                                                            <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-amber-100 dark:bg-amber-900/50 rounded-full">
                                                                {
                                                                    override
                                                                        .commissionSetups
                                                                        .length
                                                                }
                                                            </span>
                                                        )}
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Commission Details Modal */}
                    {editingCommissionDetailIndex !== null &&
                        overrides[editingCommissionDetailIndex] && (
                            <ProgramCommissionDetailsModal
                                isOpen={true}
                                commissionType={
                                    overrides[editingCommissionDetailIndex]
                                        .commissionType
                                }
                                isProfitCommission={
                                    overrides[editingCommissionDetailIndex]
                                        .isProfitCommission
                                }
                                commissionSetups={
                                    overrides[editingCommissionDetailIndex]
                                        .commissionSetups || []
                                }
                                onSave={handleSaveCommissionDetails}
                                onClose={handleCloseCommissionDetails}
                            />
                        )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-3 p-6 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={handleAddOverride}
                        disabled={isLoadingReinsurers}
                    >
                        Add Override
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSave}
                        >
                            Save Overrides
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// TREATY ROW
// ============================================================================

interface FieldVis {
    showCessionPercentage: boolean
    showMaxCessionLimit: boolean
    showRetentionAmount: boolean
    showSurplusLineSize: boolean
    showNoOfLines: boolean
    showSurplusTotalCapacity: boolean
}

interface TreatyRowProps {
    treaty: CessionConfigTreaty
    index: number
    fieldVis: FieldVis
    isNetRetention?: boolean
    isDragging?: boolean
    onRemove: () => void
    onUpdate: (
        f: keyof CessionConfigTreaty,
        v: CessionConfigTreaty[keyof CessionConfigTreaty]
    ) => void
    onOpenCommission: () => void
    onDragStart: () => void
    onDragEnter: () => void
    onDragEnd: () => void
}

function TreatyRow({
    treaty,
    fieldVis,
    isNetRetention,
    isDragging,
    onRemove,
    onUpdate,
    onOpenCommission,
    onDragEnter,
    onDragEnd,
}: TreatyRowProps) {
    return (
        <tr
            className={clsx(
                'hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-all',
                isDragging && 'opacity-50 bg-blue-50 dark:bg-blue-900/20'
            )}
            onDragOver={(e) => {
                e.preventDefault()
                e.stopPropagation()
            }}
            onDragEnter={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onDragEnter()
            }}
            onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onDragEnd()
            }}
        >
            {/* Drag Handle - Only for non-Net Retention */}
            {!isNetRetention && (
                <td className="px-1 py-1.5 text-center">
                    {/* <div
                        // draggable
                        onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'move'
                            e.dataTransfer.setData('text/plain', String(index))
                            onDragStart()
                        }}
                        onDragEnd={(e) => {
                            e.stopPropagation()
                            onDragEnd()
                        }}
                        className="flex items-center justify-center w-5 h-5 mx-auto bg-slate-100 dark:bg-slate-700 rounded text-slate-400 cursor-grab active:cursor-grabbing hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                        title="Drag to reorder layer"
                    >
                        <GripVertical className="w-3 h-3" />
                    </div> */}
                </td>
            )}
            {/* Treaty Name */}
            <td className="px-3 py-1.5">
                <span className="font-medium text-slate-800 dark:text-white">
                    {treaty.treatyName}
                </span>
                <span className="ml-1 text-slate-400">
                    ({treaty.treatyCode})
                </span>
            </td>

            {fieldVis.showCessionPercentage && (
                <td className="px-2 py-1">
                    <Input
                        type="number"
                        value={treaty.cessionpercentage ?? ''}
                        onChange={(e) => {
                            const value = e.target.value
                                ? parseFloat(e.target.value)
                                : null
                            // Enforce maximum of 100 for cession percentage
                            if (value !== null && value > 100) {
                                onUpdate('cessionpercentage', 100)
                            } else {
                                onUpdate('cessionpercentage', value)
                            }
                        }}
                        size="sm"
                        placeholder="0"
                        min={0}
                        max={100}
                        step={1}
                        inputClassName="text-center"
                    />
                </td>
            )}

            {fieldVis.showMaxCessionLimit && (
                <td className="px-2 py-1">
                    <Input
                        type="number"
                        value={treaty.maxcessionlimit ?? ''}
                        onChange={(e) =>
                            onUpdate(
                                'maxcessionlimit',
                                e.target.value
                                    ? parseFloat(e.target.value)
                                    : null
                            )
                        }
                        size="sm"
                        placeholder="0"
                        min={0}
                        step={1}
                        inputClassName="text-center"
                    />
                </td>
            )}

            {fieldVis.showRetentionAmount && (
                <td className="px-2 py-1">
                    <Input
                        type="number"
                        value={treaty.retentionamount ?? ''}
                        onChange={(e) =>
                            onUpdate(
                                'retentionamount',
                                e.target.value
                                    ? parseFloat(e.target.value)
                                    : null
                            )
                        }
                        size="sm"
                        placeholder="0"
                        min={0}
                        step={0.01}
                        inputClassName="text-center"
                    />
                </td>
            )}

            {fieldVis.showSurplusLineSize && (
                <td className="px-2 py-1">
                    <Input
                        type="number"
                        value={treaty.surpluslinesize ?? ''}
                        onChange={(e) => {
                            const v = e.target.value
                                ? parseFloat(e.target.value)
                                : null
                            onUpdate('surpluslinesize', v)
                            if (v !== null && treaty.nooflines !== null)
                                onUpdate(
                                    'surplustotalcapacity',
                                    v * treaty.nooflines
                                )
                        }}
                        size="sm"
                        placeholder="0"
                        min={0}
                        step={0.01}
                        inputClassName="text-center"
                    />
                </td>
            )}

            {fieldVis.showNoOfLines && (
                <td className="px-2 py-1">
                    <Input
                        type="number"
                        value={treaty.nooflines ?? ''}
                        onChange={(e) => {
                            const v = e.target.value
                                ? parseInt(e.target.value)
                                : null
                            onUpdate('nooflines', v)
                            if (treaty.surpluslinesize !== null && v !== null)
                                onUpdate(
                                    'surplustotalcapacity',
                                    treaty.surpluslinesize * v
                                )
                        }}
                        size="sm"
                        placeholder="0"
                        min={0}
                        step={1}
                        inputClassName="text-center"
                    />
                </td>
            )}

            {fieldVis.showSurplusTotalCapacity && (
                <td className="px-2 py-1">
                    <Input
                        type="number"
                        value={treaty.surplustotalcapacity ?? ''}
                        readOnly
                        size="sm"
                        placeholder="Auto"
                        inputClassName="text-center bg-slate-100 dark:bg-slate-600 text-slate-500"
                    />
                </td>
            )}

            {/* Actions Column */}
            <td className="px-2 py-1">
                {!isNetRetention && (
                    <div className="flex items-center justify-center gap-1">
                        <button
                            onClick={onOpenCommission}
                            className={clsx(
                                'p-1 rounded transition-colors relative',
                                treaty.commissionOverrides &&
                                    treaty.commissionOverrides.length > 0
                                    ? 'bg-green-100 text-green-600 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50'
                                    : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                            )}
                            title={`Commission Override${treaty.commissionOverrides && treaty.commissionOverrides.length > 0 ? ` (${treaty.commissionOverrides.length})` : ''}`}
                        >
                            <DollarSign className="w-3.5 h-3.5" />
                            {treaty.commissionOverrides &&
                                treaty.commissionOverrides.length > 0 && (
                                    <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 bg-green-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                                        {treaty.commissionOverrides.length}
                                    </span>
                                )}
                        </button>
                        <IconButton
                            icon={<Trash2 />}
                            variant="ghost"
                            size="sm"
                            onClick={onRemove}
                            className="text-slate-400 hover:text-red-500!"
                            aria-label="Remove Treaty"
                        />
                    </div>
                )}
            </td>
        </tr>
    )
}

export default CessionConfigStep
