/**
 * Mixed Facultative Component
 * Contains both Proportionate and Non-Proportionate sections for mixed treaty type
 */
import { Select } from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { ChevronDown, ChevronUp, Edit, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'

interface ReinsurerEntry {
    id: string
    reinsurerName: string
    si: number
    ogrPrem: number
    premiumType: string
    finalPrem: number
    netEarning: number
}

interface ReinsurerInTreaty {
    id: string
    name: string
    percentage: number
}

interface TreatyEntry {
    id: string
    treatyName: string
    treatyProgram: string
    type: 'Surplus' | 'Quota'
    deductible: number
    limit: number
    runOffCleanCut: string
    effectiveFrom: string
    effectiveTo: string
    commissionType: string
    commissionPercentage: number
    isExpanded: boolean
    reinsurers: ReinsurerInTreaty[]
    newReinsurerName: string
    newReinsurerPercentage: number
}

interface LayerEntry {
    id: string
    layerNumber: number
    treatyType: string
    effectiveFrom: string
    effectiveTo: string
    runOffCleanCut: string
    cashCallLimit: number
    commissionType: string
    commissionPercentage: number
    treaties: TreatyEntry[]
    isExpanded: boolean
}

interface LayerGroup {
    id: string
    groupNumber: number
    deductible: number
    limit: number
    layers: LayerEntry[]
    isExpanded: boolean
}

// Mock data for dropdowns
const reinsurerOptions = [
    { value: 'gen', label: 'Gen Reinsurer' },
    { value: 'scor', label: 'Scor Reinsurer' },
    { value: 'siu', label: 'SIU Reinsurer' },
    { value: 'swiss', label: 'Swiss Re' },
    { value: 'munich', label: 'Munich Re' },
]

const facPremTypeOptions = [
    { value: 'OGR', label: 'OGR' },
    { value: 'ONR', label: 'ONR' },
    { value: 'NET', label: 'NET' },
]

const treatyTypeOptions = [
    { value: 'surplus', label: 'Surplus' },
    { value: 'quota', label: 'Quota Share' },
    { value: 'xl', label: 'Excess of Loss' },
]

const runOffOptions = [
    { value: 'runoff', label: 'Run-off' },
    { value: 'cleancut', label: 'Clean Cut' },
]

const commissionTypeOptions = [
    { value: 'sliding', label: 'Sliding Scale' },
    { value: 'fixed', label: 'Fixed' },
    { value: 'provisional', label: 'Provisional' },
]

const commissionPercentageOptions = [
    { value: '5', label: '5%' },
    { value: '10', label: '10%' },
    { value: '15', label: '15%' },
    { value: '20', label: '20%' },
    { value: '25', label: '25%' },
]

const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('en-IN').format(value)
}

interface MixedFacultativeProps {
    proportionateSA: string
    setProportionateSA: (value: string) => void
    nonProportionateSA: string
    setNonProportionateSA: (value: string) => void
}

export function MixedFacultative({
    proportionateSA,
    setProportionateSA,
    nonProportionateSA,
    setNonProportionateSA,
}: MixedFacultativeProps) {
    const { t } = useTranslation()

    // ==================== PROPORTIONATE STATE ====================
    const [propReinsurer, setPropReinsurer] = useState('')
    const [propSIAmount, setPropSIAmount] = useState('')
    const [propFacPremType, setPropFacPremType] = useState('')
    const [propFinalPrem, setPropFinalPrem] = useState('')
    const [propDistributionExpanded, setPropDistributionExpanded] =
        useState(false)
    const [propReinsurers, setPropReinsurers] = useState<ReinsurerEntry[]>([])
    // Validation errors for Proportionate form
    const [propFormErrors, setPropFormErrors] = useState<
        Record<string, string>
    >({})

    // ==================== NON-PROPORTIONATE STATE ====================
    const [npDeductible, setNpDeductible] = useState('')
    const [npLimit, setNpLimit] = useState('')
    const [layerGroups, setLayerGroups] = useState<LayerGroup[]>([])
    const [showLayerGroupForm, setShowLayerGroupForm] = useState(false)
    const [showTreatyFormForLayer, setShowTreatyFormForLayer] = useState<
        string | null
    >(null)
    const [showReinsurerFormForTreaty, setShowReinsurerFormForTreaty] =
        useState<string | null>(null)

    // Edit mode states
    const [editingLayerGroupId, setEditingLayerGroupId] = useState<
        string | null
    >(null)
    const [editingTreatyId, setEditingTreatyId] = useState<string | null>(null)
    const [editingReinsurerId, setEditingReinsurerId] = useState<string | null>(
        null
    )
    const [editLayerGroupDeductible, setEditLayerGroupDeductible] = useState('')
    const [editLayerGroupLimit, setEditLayerGroupLimit] = useState('')

    // ==================== PROPORTIONATE HANDLERS ====================
    const handleAddPropReinsurer = () => {
        // Validate mandatory fields
        const errors: Record<string, string> = {}
        if (!propReinsurer) {
            errors.reinsurer = t(
                'reinsurance.validation.reinsurerRequired',
                'Reinsurer is required'
            )
        }
        if (!propSIAmount) {
            errors.siAmount = t(
                'reinsurance.validation.siAmountRequired',
                'SI Amount is required'
            )
        }

        // Check for duplicate combination of reinsurer + premium type
        const premType = propFacPremType || 'OGR'
        const reinsurerName =
            reinsurerOptions.find((r) => r.value === propReinsurer)?.label || ''

        if (propReinsurer) {
            const isDuplicate = propReinsurers.some(
                (r) =>
                    r.reinsurerName === reinsurerName &&
                    r.premiumType === premType
            )
            if (isDuplicate) {
                errors.duplicate = t(
                    'reinsurance.validation.duplicateReinsurerPremType',
                    'This reinsurer and premium type combination already exists'
                )
            }
        }

        if (Object.keys(errors).length > 0) {
            setPropFormErrors(errors)
            return
        }

        // Clear errors
        setPropFormErrors({})

        const calculatedOgrPrem = Math.round(parseInt(propSIAmount) * 0.01)
        const finalPremValue =
            premType === 'ONR' && propFinalPrem
                ? parseFloat(propFinalPrem)
                : calculatedOgrPrem

        const newEntry: ReinsurerEntry = {
            id: Date.now().toString(),
            reinsurerName,
            si: parseInt(propSIAmount),
            ogrPrem: calculatedOgrPrem,
            premiumType: premType,
            finalPrem: finalPremValue,
            netEarning: 0,
        }
        setPropReinsurers([...propReinsurers, newEntry])
        setPropReinsurer('')
        setPropSIAmount('')
        setPropFinalPrem('')
        setPropFacPremType('')
    }

    const handleDeletePropReinsurer = (id: string) => {
        setPropReinsurers(propReinsurers.filter((r) => r.id !== id))
    }

    // ==================== NON-PROPORTIONATE HANDLERS ====================
    const handleSaveLayerDetails = () => {
        if (!npDeductible && !npLimit) return

        const newLayerGroup: LayerGroup = {
            id: Date.now().toString(),
            groupNumber: layerGroups.length + 1,
            deductible: parseFloat(npDeductible) || 0,
            limit: parseFloat(npLimit) || 0,
            layers: [],
            isExpanded: true,
        }
        setLayerGroups([...layerGroups, newLayerGroup])
        setNpDeductible('')
        setNpLimit('')
        setShowLayerGroupForm(false)
    }

    const toggleLayerGroupExpanded = (groupId: string) => {
        setLayerGroups(
            layerGroups.map((g) =>
                g.id === groupId ? { ...g, isExpanded: !g.isExpanded } : g
            )
        )
    }

    const handleDeleteLayerGroup = (groupId: string) => {
        setLayerGroups(
            layerGroups
                .filter((g) => g.id !== groupId)
                .map((g, idx) => ({ ...g, groupNumber: idx + 1 }))
        )
    }

    const handleEditLayerGroup = (groupId: string) => {
        const group = layerGroups.find((g) => g.id === groupId)
        if (group) {
            setEditLayerGroupDeductible(String(group.deductible))
            setEditLayerGroupLimit(String(group.limit))
            setEditingLayerGroupId(groupId)
        }
    }

    const handleSaveLayerGroupEdit = (groupId: string) => {
        setLayerGroups(
            layerGroups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          deductible: parseFloat(editLayerGroupDeductible) || 0,
                          limit: parseFloat(editLayerGroupLimit) || 0,
                      }
                    : g
            )
        )
        setEditingLayerGroupId(null)
        setEditLayerGroupDeductible('')
        setEditLayerGroupLimit('')
    }

    const handleCancelLayerGroupEdit = () => {
        setEditingLayerGroupId(null)
        setEditLayerGroupDeductible('')
        setEditLayerGroupLimit('')
    }

    const handleAddLayer = (groupId: string) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                const newLayer: LayerEntry = {
                    id: Date.now().toString(),
                    layerNumber: g.layers.length + 1,
                    treatyType: '',
                    effectiveFrom: '',
                    effectiveTo: '',
                    runOffCleanCut: '',
                    cashCallLimit: 0,
                    commissionType: '',
                    commissionPercentage: 0,
                    treaties: [],
                    isExpanded: true,
                }
                return { ...g, layers: [...g.layers, newLayer] }
            })
        )
    }

    const handleDeleteLayer = (groupId: string, layerId: string) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers
                        .filter((l) => l.id !== layerId)
                        .map((l, idx) => ({ ...l, layerNumber: idx + 1 })),
                }
            })
        )
    }

    const toggleLayerExpanded = (groupId: string, layerId: string) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? { ...l, isExpanded: !l.isExpanded }
                            : l
                    ),
                }
            })
        )
    }

    const updateLayer = (
        groupId: string,
        layerId: string,
        field: keyof LayerEntry,
        value: unknown
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId ? { ...l, [field]: value } : l
                    ),
                }
            })
        )
    }

    const handleAddTreaty = (groupId: string, layerId: string) => {
        const group = layerGroups.find((g) => g.id === groupId)
        const layer = group?.layers.find((l) => l.id === layerId)
        if (!layer?.treatyType) return

        const newTreaty: TreatyEntry = {
            id: Date.now().toString(),
            treatyName: `Treaty ${layer.treaties.length + 1}`,
            treatyProgram: '',
            type: layer.treatyType === 'surplus' ? 'Surplus' : 'Quota',
            deductible: 0,
            limit: 0,
            runOffCleanCut: layer.runOffCleanCut,
            effectiveFrom: layer.effectiveFrom,
            effectiveTo: layer.effectiveTo,
            commissionType: layer.commissionType,
            commissionPercentage: layer.commissionPercentage,
            isExpanded: true,
            reinsurers: [],
            newReinsurerName: '',
            newReinsurerPercentage: 0,
        }

        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: [...l.treaties, newTreaty],
                                  treatyType: '',
                                  runOffCleanCut: '',
                                  commissionType: '',
                                  commissionPercentage: 0,
                              }
                            : l
                    ),
                }
            })
        )
        setShowTreatyFormForLayer(null)
    }

    const handleDeleteTreaty = (
        groupId: string,
        layerId: string,
        treatyId: string
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.filter(
                                      (t) => t.id !== treatyId
                                  ),
                              }
                            : l
                    ),
                }
            })
        )
    }

    const toggleTreatyExpanded = (
        groupId: string,
        layerId: string,
        treatyId: string
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.map((t) =>
                                      t.id === treatyId
                                          ? { ...t, isExpanded: !t.isExpanded }
                                          : t
                                  ),
                              }
                            : l
                    ),
                }
            })
        )
    }

    const updateTreatyField = (
        groupId: string,
        layerId: string,
        treatyId: string,
        field: keyof TreatyEntry,
        value: unknown
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.map((t) =>
                                      t.id === treatyId
                                          ? { ...t, [field]: value }
                                          : t
                                  ),
                              }
                            : l
                    ),
                }
            })
        )
    }

    const handleAddReinsurerToTreaty = (
        groupId: string,
        layerId: string,
        treatyId: string
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.map((t) => {
                                      if (
                                          t.id !== treatyId ||
                                          !t.newReinsurerName ||
                                          !t.newReinsurerPercentage
                                      )
                                          return t
                                      return {
                                          ...t,
                                          reinsurers: [
                                              ...t.reinsurers,
                                              {
                                                  id: Date.now().toString(),
                                                  name: t.newReinsurerName,
                                                  percentage:
                                                      t.newReinsurerPercentage,
                                              },
                                          ],
                                          newReinsurerName: '',
                                          newReinsurerPercentage: 0,
                                      }
                                  }),
                              }
                            : l
                    ),
                }
            })
        )
        setShowReinsurerFormForTreaty(null)
    }

    const handleDeleteReinsurerFromTreaty = (
        groupId: string,
        layerId: string,
        treatyId: string,
        reinsurerId: string
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.map((t) =>
                                      t.id === treatyId
                                          ? {
                                                ...t,
                                                reinsurers: t.reinsurers.filter(
                                                    (r) => r.id !== reinsurerId
                                                ),
                                            }
                                          : t
                                  ),
                              }
                            : l
                    ),
                }
            })
        )
    }

    const handleEditReinsurerInTreaty = (
        groupId: string,
        layerId: string,
        treatyId: string,
        reinsurerId: string
    ) => {
        const group = layerGroups.find((g) => g.id === groupId)
        const layer = group?.layers.find((l) => l.id === layerId)
        const treaty = layer?.treaties.find((t) => t.id === treatyId)
        const reinsurer = treaty?.reinsurers.find((r) => r.id === reinsurerId)
        if (treaty && reinsurer) {
            setLayerGroups(
                layerGroups.map((g) => {
                    if (g.id !== groupId) return g
                    return {
                        ...g,
                        layers: g.layers.map((l) =>
                            l.id === layerId
                                ? {
                                      ...l,
                                      treaties: l.treaties.map((t) =>
                                          t.id === treatyId
                                              ? {
                                                    ...t,
                                                    newReinsurerName:
                                                        reinsurer.name,
                                                    newReinsurerPercentage:
                                                        reinsurer.percentage,
                                                }
                                              : t
                                      ),
                                  }
                                : l
                        ),
                    }
                })
            )
            setEditingReinsurerId(reinsurerId)
            setShowReinsurerFormForTreaty(treatyId)
        }
    }

    const handleSaveReinsurerEdit = (
        groupId: string,
        layerId: string,
        treatyId: string,
        reinsurerId: string
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.map((t) => {
                                      if (t.id !== treatyId) return t
                                      return {
                                          ...t,
                                          reinsurers: t.reinsurers.map((r) =>
                                              r.id === reinsurerId
                                                  ? {
                                                        ...r,
                                                        name: t.newReinsurerName,
                                                        percentage:
                                                            t.newReinsurerPercentage,
                                                    }
                                                  : r
                                          ),
                                          newReinsurerName: '',
                                          newReinsurerPercentage: 0,
                                      }
                                  }),
                              }
                            : l
                    ),
                }
            })
        )
        setEditingReinsurerId(null)
        setShowReinsurerFormForTreaty(null)
    }

    const handleCancelReinsurerEdit = (
        groupId: string,
        layerId: string,
        treatyId: string
    ) => {
        setLayerGroups(
            layerGroups.map((g) => {
                if (g.id !== groupId) return g
                return {
                    ...g,
                    layers: g.layers.map((l) =>
                        l.id === layerId
                            ? {
                                  ...l,
                                  treaties: l.treaties.map((t) =>
                                      t.id === treatyId
                                          ? {
                                                ...t,
                                                newReinsurerName: '',
                                                newReinsurerPercentage: 0,
                                            }
                                          : t
                                  ),
                              }
                            : l
                    ),
                }
            })
        )
        setEditingReinsurerId(null)
        setShowReinsurerFormForTreaty(null)
    }

    return (
        <div className="space-y-8">
            {/* SA Fields for Mixed */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.facultative.proportionateSA',
                            'Proportionate SA'
                        )}
                    </label>
                    <input
                        type="text"
                        value={proportionateSA}
                        onChange={(e) => setProportionateSA(e.target.value)}
                        placeholder={t(
                            'reinsurance.pages.facultative.proportionateSA',
                            'Enter Proportionate SA'
                        )}
                        className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.facultative.nonProportionateSA',
                            'Non - Proportionate SA'
                        )}
                    </label>
                    <input
                        type="text"
                        value={nonProportionateSA}
                        onChange={(e) => setNonProportionateSA(e.target.value)}
                        placeholder={t(
                            'reinsurance.pages.facultative.nonProportionateSA',
                            'Enter Non - Proportionate SA'
                        )}
                        className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden"
                    />
                </div>
            </div>

            {/* ==================== PROPORTIONATE SECTION ==================== */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {t(
                            'reinsurance.pages.facultative.proportionateDistribution',
                            'Proportionate Facultative Distribution'
                        )}
                    </h2>
                    <span className="text-sm text-primary-600 dark:text-primary-400">
                        SA : {proportionateSA || '20L'}
                    </span>
                </div>

                {/* Facultative Distribution Form */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-xl mb-4">
                    <button
                        onClick={() =>
                            setPropDistributionExpanded(
                                !propDistributionExpanded
                            )
                        }
                        className="w-full flex items-center justify-between px-4 py-3 text-left"
                    >
                        <span className="font-medium text-gray-900 dark:text-white">
                            {t(
                                'reinsurance.pages.facultative.facultativeDistribution',
                                'Facultative Distribution'
                            )}
                        </span>
                        {propDistributionExpanded ? (
                            <ChevronUp className="w-5 h-5 text-gray-400" />
                        ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                        )}
                    </button>

                    {propDistributionExpanded && (
                        <div className="px-4 pb-4 space-y-4 border-t border-gray-100 dark:border-slate-700 pt-4">
                            {/* Duplicate combination error */}
                            {propFormErrors.duplicate && (
                                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                                    <p className="text-red-600 dark:text-red-400 text-sm">
                                        {propFormErrors.duplicate}
                                    </p>
                                </div>
                            )}
                            <div className="flex items-end gap-4">
                                <div className="w-1/2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        {t(
                                            'reinsurance.pages.facultative.reinsurer',
                                            'Reinsurer'
                                        )}{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <Select
                                        value={propReinsurer}
                                        onChange={(v) => {
                                            setPropReinsurer(v as string)
                                            if (
                                                propFormErrors.reinsurer ||
                                                propFormErrors.duplicate
                                            ) {
                                                setPropFormErrors((prev) => {
                                                    const {
                                                        reinsurer,
                                                        duplicate,
                                                        ...rest
                                                    } = prev
                                                    return rest
                                                })
                                            }
                                        }}
                                        options={reinsurerOptions}
                                        placeholder={t(
                                            'reinsurance.pages.facultative.reinsurer',
                                            'Select Reinsurer'
                                        )}
                                        searchable
                                        minWidth={200}
                                    />
                                    {propFormErrors.reinsurer && (
                                        <p className="text-red-500 text-xs mt-1">
                                            {propFormErrors.reinsurer}
                                        </p>
                                    )}
                                </div>
                                <div className="w-1/2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        {t(
                                            'reinsurance.pages.facultative.siAmountPlaced',
                                            'SI Amount placed'
                                        )}{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        value={propSIAmount}
                                        onChange={(e) => {
                                            setPropSIAmount(e.target.value)
                                            if (propFormErrors.siAmount) {
                                                setPropFormErrors((prev) => {
                                                    const {
                                                        siAmount,
                                                        ...rest
                                                    } = prev
                                                    return rest
                                                })
                                            }
                                        }}
                                        placeholder={t(
                                            'reinsurance.pages.facultative.enterSIAmount',
                                            'Enter SI Amount'
                                        )}
                                        className={`w-full px-3 py-2.5 bg-white dark:bg-slate-800 border rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-hidden ${
                                            propFormErrors.siAmount
                                                ? 'border-red-500 dark:border-red-500'
                                                : 'border-gray-200 dark:border-slate-700'
                                        }`}
                                    />
                                    {propFormErrors.siAmount && (
                                        <p className="text-red-500 text-xs mt-1">
                                            {propFormErrors.siAmount}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-end gap-4 ">
                                <div className="w-60">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        {t(
                                            'reinsurance.pages.facultative.facPremType',
                                            'Fac prem type'
                                        )}
                                    </label>
                                    <Select
                                        value={propFacPremType}
                                        onChange={(v) => {
                                            setPropFacPremType(v as string)
                                            if (propFormErrors.duplicate) {
                                                setPropFormErrors((prev) => {
                                                    const {
                                                        duplicate,
                                                        ...rest
                                                    } = prev
                                                    return rest
                                                })
                                            }
                                        }}
                                        options={facPremTypeOptions}
                                        placeholder={t(
                                            'reinsurance.pages.facultative.facPremType',
                                            'Select Fac prem type'
                                        )}
                                        minWidth={200}
                                    />
                                </div>
                                {propFacPremType === 'ONR' && (
                                    <div className="w-120">
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            {t(
                                                'reinsurance.pages.facultative.finalPrem',
                                                'Final Prem'
                                            )}
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={propFinalPrem}
                                            onChange={(e) =>
                                                setPropFinalPrem(e.target.value)
                                            }
                                            placeholder={t(
                                                'reinsurance.pages.facultative.enterFinalPrem',
                                                'Enter Final Prem'
                                            )}
                                            className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-hidden"
                                        />
                                    </div>
                                )}
                                <Button
                                    variant="outline"
                                    onClick={handleAddPropReinsurer}
                                >
                                    {t('Add')}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Facultative Calculation Table */}
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">
                        {t(
                            'reinsurance.pages.facultative.facultativeCalculation',
                            'FACULTATIVE CALCULATION'
                        )}
                    </h3>
                </div>
                <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-slate-800">
                                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.facultative.reinsurer',
                                        'Reinsurer'
                                    )}
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.facultative.si',
                                        'SI'
                                    )}
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.facultative.ogrPrem',
                                        'OGR Prem'
                                    )}
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.facultative.premiumType',
                                        'Premium Type'
                                    )}
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.facultative.finalPrem',
                                        'Final Prem'
                                    )}
                                </th>
                                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t(
                                        'reinsurance.pages.facultative.netEarning',
                                        'Net Earning'
                                    )}
                                </th>
                                <th className="w-12 px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                            {propReinsurers.length > 0 ? (
                                propReinsurers.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50"
                                    >
                                        <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium">
                                            {row.reinsurerName}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                                            {formatCurrency(row.si)}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                                            {formatCurrency(row.ogrPrem)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                    row.premiumType === 'OGR'
                                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                        : row.premiumType ===
                                                            'ONR'
                                                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                          : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                                                }`}
                                            >
                                                {row.premiumType}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                                            {formatCurrency(row.finalPrem)}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                                            {row.netEarning}
                                        </td>
                                        <td className="px-4 py-3">
                                            <IconButton
                                                icon={<Trash2 />}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    handleDeletePropReinsurer(
                                                        row.id
                                                    )
                                                }
                                                className="text-gray-400 hover:text-red-500!"
                                            />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                                    >
                                        {t(
                                            'reinsurance.pages.facultative.noReinsurers',
                                            'No reinsurers added yet'
                                        )}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ==================== NON-PROPORTIONATE SECTION ==================== */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {t(
                            'reinsurance.pages.facultative.nonProportionateDistribution',
                            'Non - Proportionate Facultative Distribution'
                        )}
                    </h2>
                    <span className="text-sm text-primary-600 dark:text-primary-400">
                        SA : {nonProportionateSA || '30L'}
                    </span>
                </div>

                {/* Layer Group Header with Add Button */}
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">
                        {t(
                            'reinsurance.pages.facultative.layerGroups',
                            'LAYER GROUPS'
                        )}
                    </h3>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus />}
                        onClick={() =>
                            setShowLayerGroupForm(!showLayerGroupForm)
                        }
                    >
                        {t(
                            'reinsurance.pages.facultative.addLayerGroup',
                            'Add Layer Group'
                        )}
                    </Button>
                </div>

                {/* Layer Group Form */}
                {showLayerGroupForm && (
                    <div className="border border-primary-200 dark:border-primary-800 rounded-xl overflow-hidden mb-4 bg-primary-50 dark:bg-primary-900/10 p-4">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                                {t(
                                    'reinsurance.pages.facultative.createLayerGroup',
                                    'Create Layer Group'
                                )}
                            </span>
                        </div>
                        <div className="flex items-end gap-4">
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.facultative.deductible',
                                        'Deductible'
                                    )}
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    value={npDeductible}
                                    onChange={(e) =>
                                        setNpDeductible(e.target.value)
                                    }
                                    placeholder={t(
                                        'reinsurance.pages.facultative.enterDeductible',
                                        'Enter Deductible Amount'
                                    )}
                                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-hidden"
                                />
                            </div>
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.facultative.limit',
                                        'Limit'
                                    )}
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    value={npLimit}
                                    onChange={(e) => setNpLimit(e.target.value)}
                                    placeholder={t(
                                        'reinsurance.pages.facultative.enterLimit',
                                        'Enter Limit'
                                    )}
                                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-hidden"
                                />
                            </div>
                            <Button
                                variant="primary"
                                onClick={handleSaveLayerDetails}
                            >
                                {t(
                                    'reinsurance.pages.facultative.submitLayerGroup',
                                    'Submit Layer Group'
                                )}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => setShowLayerGroupForm(false)}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Layer Groups List */}
                {layerGroups.length > 0 && (
                    <div className="space-y-4">
                        {layerGroups.map((group) => (
                            <div
                                key={group.id}
                                className="border-2 border-primary-200 dark:border-primary-800 rounded-xl overflow-hidden"
                            >
                                {/* LayerGroup Header */}
                                <div className="flex items-center justify-between px-4 py-3 bg-primary-50 dark:bg-primary-900/20">
                                    <div className="flex items-center gap-4">
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                            {t(
                                                'reinsurance.pages.facultative.layerGroup',
                                                'Layer Group'
                                            )}{' '}
                                            {group.groupNumber}
                                        </span>
                                        {editingLayerGroupId === group.id ? (
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs text-gray-600 dark:text-gray-400">
                                                        {t(
                                                            'reinsurance.pages.facultative.deductible',
                                                            'Deductible'
                                                        )}
                                                        :
                                                    </span>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        value={
                                                            editLayerGroupDeductible
                                                        }
                                                        onChange={(e) =>
                                                            setEditLayerGroupDeductible(
                                                                e.target.value
                                                            )
                                                        }
                                                        className="w-24 px-2 py-1 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded text-gray-900 dark:text-white"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    />
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs text-gray-600 dark:text-gray-400">
                                                        {t(
                                                            'reinsurance.pages.facultative.limit',
                                                            'Limit'
                                                        )}
                                                        :
                                                    </span>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        value={
                                                            editLayerGroupLimit
                                                        }
                                                        onChange={(e) =>
                                                            setEditLayerGroupLimit(
                                                                e.target.value
                                                            )
                                                        }
                                                        className="w-24 px-2 py-1 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded text-gray-900 dark:text-white"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    />
                                                </div>
                                                <Button
                                                    variant="primary"
                                                    size="xs"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleSaveLayerGroupEdit(
                                                            group.id
                                                        )
                                                    }}
                                                >
                                                    {t('common.save', 'Save')}
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleCancelLayerGroupEdit()
                                                    }}
                                                >
                                                    {t(
                                                        'common.cancel',
                                                        'Cancel'
                                                    )}
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-md">
                                                        {t(
                                                            'reinsurance.pages.facultative.deductible',
                                                            'Deductible'
                                                        )}
                                                        :{' '}
                                                        {formatCurrency(
                                                            group.deductible
                                                        )}
                                                    </span>
                                                    <span className="text-xs px-2 py-1 bg-secondary-100 dark:bg-secondary-900/30 text-secondary-700 dark:text-secondary-300 rounded-md">
                                                        {t(
                                                            'reinsurance.pages.facultative.limit',
                                                            'Limit'
                                                        )}
                                                        : {group.limit}
                                                    </span>
                                                </div>
                                                {group.layers.length > 0 && (
                                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                                        ({group.layers.length}{' '}
                                                        {group.layers.length ===
                                                        1
                                                            ? 'layer'
                                                            : 'layers'}
                                                        )
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {editingLayerGroupId !== group.id && (
                                            <IconButton
                                                icon={<Edit />}
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleEditLayerGroup(
                                                        group.id
                                                    )
                                                }}
                                                className="text-gray-400 hover:text-primary-500! dark:hover:text-primary-400!"
                                                title={t('common.edit', 'Edit')}
                                            />
                                        )}
                                        <IconButton
                                            icon={<Trash2 />}
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleDeleteLayerGroup(group.id)
                                            }
                                            className="text-gray-400 hover:text-red-500! dark:hover:text-red-400!"
                                        />
                                        <button
                                            onClick={() =>
                                                toggleLayerGroupExpanded(
                                                    group.id
                                                )
                                            }
                                            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                        >
                                            {group.isExpanded ? (
                                                <ChevronUp className="w-5 h-5" />
                                            ) : (
                                                <ChevronDown className="w-5 h-5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* LayerGroup Content */}
                                {group.isExpanded && (
                                    <div className="p-4 space-y-4 bg-white dark:bg-slate-900">
                                        {/* Add Layer Button */}
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">
                                                {t(
                                                    'reinsurance.pages.facultative.layers',
                                                    'LAYERS'
                                                )}
                                            </h3>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                icon={<Plus />}
                                                onClick={() =>
                                                    handleAddLayer(group.id)
                                                }
                                            >
                                                {t(
                                                    'reinsurance.pages.facultative.addLayer',
                                                    'Add Layer'
                                                )}
                                            </Button>
                                        </div>

                                        {/* Layers Accordion List */}
                                        {group.layers.length > 0 && (
                                            <div className="space-y-3">
                                                {group.layers.map((layer) => (
                                                    <div
                                                        key={layer.id}
                                                        className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden"
                                                    >
                                                        {/* Layer Header */}
                                                        <div
                                                            className="flex items-center justify-between px-4 py-3 bg-gray-100 dark:bg-slate-800 cursor-pointer hover:bg-gray-150 dark:hover:bg-slate-750 transition-colors"
                                                            onClick={() =>
                                                                toggleLayerExpanded(
                                                                    group.id,
                                                                    layer.id
                                                                )
                                                            }
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <span className="font-semibold text-sm text-gray-900 dark:text-white">
                                                                    {t(
                                                                        'reinsurance.pages.facultative.layer',
                                                                        'Layer'
                                                                    )}{' '}
                                                                    {
                                                                        layer.layerNumber
                                                                    }
                                                                </span>
                                                                <span className="bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-xs px-2 py-0.5 rounded-full">
                                                                    {
                                                                        layer
                                                                            .treaties
                                                                            .length
                                                                    }{' '}
                                                                    {layer
                                                                        .treaties
                                                                        .length ===
                                                                    1
                                                                        ? 'treaty'
                                                                        : 'treaties'}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <IconButton
                                                                    icon={
                                                                        <Trash2 />
                                                                    }
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={(
                                                                        e
                                                                    ) => {
                                                                        e.stopPropagation()
                                                                        handleDeleteLayer(
                                                                            group.id,
                                                                            layer.id
                                                                        )
                                                                    }}
                                                                    className="text-gray-400 hover:text-red-500! hover:bg-red-50! dark:hover:bg-red-900/20!"
                                                                />
                                                                <div className="p-1.5 text-gray-400">
                                                                    {layer.isExpanded ? (
                                                                        <ChevronUp className="w-5 h-5" />
                                                                    ) : (
                                                                        <ChevronDown className="w-5 h-5" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Layer Expanded Content */}
                                                        {layer.isExpanded && (
                                                            <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-700">
                                                                {/* Add Treaty Header */}
                                                                <div className="flex items-center justify-between mb-4">
                                                                    <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                                                                        {t(
                                                                            'reinsurance.pages.facultative.treaties',
                                                                            'Treaties'
                                                                        )}
                                                                    </h4>
                                                                    <Button
                                                                        variant="primary"
                                                                        size="xs"
                                                                        icon={
                                                                            <Plus />
                                                                        }
                                                                        onClick={() =>
                                                                            setShowTreatyFormForLayer(
                                                                                showTreatyFormForLayer ===
                                                                                    layer.id
                                                                                    ? null
                                                                                    : layer.id
                                                                            )
                                                                        }
                                                                    >
                                                                        {t(
                                                                            'reinsurance.pages.facultative.addTreaty',
                                                                            'Add Treaty'
                                                                        )}
                                                                    </Button>
                                                                </div>

                                                                {/* Treaty Form */}
                                                                {showTreatyFormForLayer ===
                                                                    layer.id && (
                                                                    <div className="bg-primary-50 dark:bg-primary-900/10 rounded-xl p-4 border border-primary-200 dark:border-primary-800 mb-4">
                                                                        <div className="flex items-center gap-2 mb-4">
                                                                            <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                                                                                {t(
                                                                                    'reinsurance.pages.facultative.createTreaty',
                                                                                    'Create New Treaty'
                                                                                )}
                                                                            </span>
                                                                        </div>
                                                                        <div className="grid grid-cols-4 gap-4 mb-4">
                                                                            <div>
                                                                                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                                                    {t(
                                                                                        'reinsurance.pages.facultative.treatyTypeLabel',
                                                                                        'Treaty Type'
                                                                                    )}{' '}
                                                                                    *
                                                                                </label>
                                                                                <Select
                                                                                    value={
                                                                                        layer.treatyType
                                                                                    }
                                                                                    onChange={(
                                                                                        v
                                                                                    ) =>
                                                                                        updateLayer(
                                                                                            group.id,
                                                                                            layer.id,
                                                                                            'treatyType',
                                                                                            v
                                                                                        )
                                                                                    }
                                                                                    options={
                                                                                        treatyTypeOptions
                                                                                    }
                                                                                    placeholder="Select Type"
                                                                                    minWidth={
                                                                                        140
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <div>
                                                                                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                                                    {t(
                                                                                        'reinsurance.pages.facultative.runOffCleanCut',
                                                                                        'Run-off/Clean Cut'
                                                                                    )}
                                                                                </label>
                                                                                <Select
                                                                                    value={
                                                                                        layer.runOffCleanCut
                                                                                    }
                                                                                    onChange={(
                                                                                        v
                                                                                    ) =>
                                                                                        updateLayer(
                                                                                            group.id,
                                                                                            layer.id,
                                                                                            'runOffCleanCut',
                                                                                            v
                                                                                        )
                                                                                    }
                                                                                    options={
                                                                                        runOffOptions
                                                                                    }
                                                                                    placeholder="Select"
                                                                                    minWidth={
                                                                                        120
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                                                            <div>
                                                                                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                                                    {t(
                                                                                        'reinsurance.pages.facultative.commissionType',
                                                                                        'Commission Type'
                                                                                    )}
                                                                                </label>
                                                                                <Select
                                                                                    value={
                                                                                        layer.commissionType
                                                                                    }
                                                                                    onChange={(
                                                                                        v
                                                                                    ) =>
                                                                                        updateLayer(
                                                                                            group.id,
                                                                                            layer.id,
                                                                                            'commissionType',
                                                                                            v
                                                                                        )
                                                                                    }
                                                                                    options={
                                                                                        commissionTypeOptions
                                                                                    }
                                                                                    placeholder="Select"
                                                                                    minWidth={
                                                                                        120
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <div>
                                                                                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                                                    {t(
                                                                                        'reinsurance.pages.facultative.commissionPercent',
                                                                                        'Commission %'
                                                                                    )}
                                                                                </label>
                                                                                <Select
                                                                                    value={String(
                                                                                        layer.commissionPercentage ||
                                                                                            ''
                                                                                    )}
                                                                                    onChange={(
                                                                                        v
                                                                                    ) =>
                                                                                        updateLayer(
                                                                                            group.id,
                                                                                            layer.id,
                                                                                            'commissionPercentage',
                                                                                            v
                                                                                        )
                                                                                    }
                                                                                    options={
                                                                                        commissionPercentageOptions
                                                                                    }
                                                                                    placeholder="%"
                                                                                    minWidth={
                                                                                        100
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex justify-end gap-2">
                                                                            <Button
                                                                                variant="outline"
                                                                                size="sm"
                                                                                onClick={() =>
                                                                                    setShowTreatyFormForLayer(
                                                                                        null
                                                                                    )
                                                                                }
                                                                            >
                                                                                {t(
                                                                                    'common.cancel',
                                                                                    'Cancel'
                                                                                )}
                                                                            </Button>
                                                                            <Button
                                                                                variant="primary"
                                                                                size="sm"
                                                                                onClick={() =>
                                                                                    handleAddTreaty(
                                                                                        group.id,
                                                                                        layer.id
                                                                                    )
                                                                                }
                                                                            >
                                                                                {t(
                                                                                    'reinsurance.pages.facultative.submitTreaty',
                                                                                    'Submit Treaty'
                                                                                )}
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                {/* Treaties Accordion List */}
                                                                {layer.treaties
                                                                    .length >
                                                                    0 && (
                                                                    <div className="space-y-3">
                                                                        {layer.treaties.map(
                                                                            (
                                                                                treaty
                                                                            ) => (
                                                                                <div
                                                                                    key={
                                                                                        treaty.id
                                                                                    }
                                                                                    className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden"
                                                                                >
                                                                                    {/* Treaty Header */}
                                                                                    <div
                                                                                        className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-slate-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-750 transition-colors"
                                                                                        onClick={() =>
                                                                                            toggleTreatyExpanded(
                                                                                                group.id,
                                                                                                layer.id,
                                                                                                treaty.id
                                                                                            )
                                                                                        }
                                                                                    >
                                                                                        <div className="flex items-center gap-3 flex-1">
                                                                                            <span className="font-semibold text-sm text-gray-900 dark:text-white">
                                                                                                {
                                                                                                    treaty.treatyName
                                                                                                }
                                                                                            </span>
                                                                                            <span
                                                                                                className={`px-2 py-0.5 rounded-full text-xs font-medium ${treaty.type === 'Surplus' ? 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900-20 dark:text-secondary-300' : 'bg-primary-100 text-primary-700 dark:bg-primary-900-20 dark:text-primary-300'}`}
                                                                                            >
                                                                                                {
                                                                                                    treaty.type
                                                                                                }
                                                                                            </span>
                                                                                            {treaty.commissionPercentage >
                                                                                                0 && (
                                                                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                                                                    Commission:{' '}
                                                                                                    {
                                                                                                        treaty.commissionPercentage
                                                                                                    }

                                                                                                    %
                                                                                                </span>
                                                                                            )}
                                                                                            <span className="bg-primary-100 dark:bg-primary-900-20 text-primary-700 dark:text-primary-300 text-xs px-2 py-0.5 rounded-full">
                                                                                                {
                                                                                                    treaty
                                                                                                        .reinsurers
                                                                                                        .length
                                                                                                }{' '}
                                                                                                {treaty
                                                                                                    .reinsurers
                                                                                                    .length ===
                                                                                                1
                                                                                                    ? 'reinsurer'
                                                                                                    : 'reinsurers'}
                                                                                            </span>
                                                                                        </div>
                                                                                        <div className="flex items-center gap-2">
                                                                                            <IconButton
                                                                                                icon={
                                                                                                    <Edit />
                                                                                                }
                                                                                                variant="ghost"
                                                                                                size="sm"
                                                                                                onClick={(
                                                                                                    e
                                                                                                ) => {
                                                                                                    e.stopPropagation()
                                                                                                    setEditingTreatyId(
                                                                                                        editingTreatyId ===
                                                                                                            treaty.id
                                                                                                            ? null
                                                                                                            : treaty.id
                                                                                                    )
                                                                                                }}
                                                                                                className="text-gray-400 hover:text-primary-500! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                                                                                                title={t(
                                                                                                    'common.edit',
                                                                                                    'Edit'
                                                                                                )}
                                                                                            />
                                                                                            <IconButton
                                                                                                icon={
                                                                                                    <Trash2 />
                                                                                                }
                                                                                                variant="ghost"
                                                                                                size="sm"
                                                                                                onClick={(
                                                                                                    e
                                                                                                ) => {
                                                                                                    e.stopPropagation()
                                                                                                    handleDeleteTreaty(
                                                                                                        group.id,
                                                                                                        layer.id,
                                                                                                        treaty.id
                                                                                                    )
                                                                                                }}
                                                                                                className="text-gray-400 hover:text-red-500! hover:bg-red-50! dark:hover:bg-red-900/20!"
                                                                                            />
                                                                                            <div className="p-1.5 text-gray-400">
                                                                                                {treaty.isExpanded ? (
                                                                                                    <ChevronUp className="w-5 h-5" />
                                                                                                ) : (
                                                                                                    <ChevronDown className="w-5 h-5" />
                                                                                                )}
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>

                                                                                    {/* Treaty Edit Form */}
                                                                                    {editingTreatyId ===
                                                                                        treaty.id && (
                                                                                        <div className="px-4 py-3 bg-primary-50 dark:bg-primary-900/10 border-t border-primary-200 dark:border-primary-800">
                                                                                            <div className="flex items-end gap-4">
                                                                                                <div>
                                                                                                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                                                                                                        {t(
                                                                                                            'reinsurance.pages.facultative.commissionType',
                                                                                                            'Commission Type'
                                                                                                        )}
                                                                                                    </label>
                                                                                                    <Select
                                                                                                        value={
                                                                                                            treaty.commissionType
                                                                                                        }
                                                                                                        onChange={(
                                                                                                            v
                                                                                                        ) =>
                                                                                                            updateTreatyField(
                                                                                                                group.id,
                                                                                                                layer.id,
                                                                                                                treaty.id,
                                                                                                                'commissionType',
                                                                                                                v
                                                                                                            )
                                                                                                        }
                                                                                                        options={
                                                                                                            commissionTypeOptions
                                                                                                        }
                                                                                                        placeholder="Select"
                                                                                                        minWidth={
                                                                                                            120
                                                                                                        }
                                                                                                    />
                                                                                                </div>
                                                                                                <div>
                                                                                                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                                                                                                        {t(
                                                                                                            'reinsurance.pages.facultative.commissionPercent',
                                                                                                            'Commission %'
                                                                                                        )}
                                                                                                    </label>
                                                                                                    <input
                                                                                                        type="text"
                                                                                                        inputMode="numeric"
                                                                                                        pattern="[0-9]*"
                                                                                                        value={
                                                                                                            treaty.commissionPercentage ||
                                                                                                            ''
                                                                                                        }
                                                                                                        onChange={(
                                                                                                            e
                                                                                                        ) =>
                                                                                                            updateTreatyField(
                                                                                                                group.id,
                                                                                                                layer.id,
                                                                                                                treaty.id,
                                                                                                                'commissionPercentage',
                                                                                                                parseFloat(
                                                                                                                    e
                                                                                                                        .target
                                                                                                                        .value
                                                                                                                ) ||
                                                                                                                    0
                                                                                                            )
                                                                                                        }
                                                                                                        placeholder="Enter %"
                                                                                                        className="w-24 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-hidden"
                                                                                                    />
                                                                                                </div>
                                                                                                <Button
                                                                                                    variant="primary"
                                                                                                    size="sm"
                                                                                                    onClick={() =>
                                                                                                        setEditingTreatyId(
                                                                                                            null
                                                                                                        )
                                                                                                    }
                                                                                                >
                                                                                                    {t(
                                                                                                        'common.done',
                                                                                                        'Done'
                                                                                                    )}
                                                                                                </Button>
                                                                                            </div>
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Treaty Expanded Content */}
                                                                                    {treaty.isExpanded && (
                                                                                        <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-700">
                                                                                            {/* Add Reinsurer Header */}
                                                                                            <div className="flex items-center justify-between mb-4">
                                                                                                <h6 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                                                                                                    {t(
                                                                                                        'reinsurance.pages.facultative.reinsurers',
                                                                                                        'Reinsurers'
                                                                                                    )}
                                                                                                </h6>
                                                                                                <Button
                                                                                                    variant="primary"
                                                                                                    size="xs"
                                                                                                    icon={
                                                                                                        <Plus />
                                                                                                    }
                                                                                                    onClick={() =>
                                                                                                        setShowReinsurerFormForTreaty(
                                                                                                            showReinsurerFormForTreaty ===
                                                                                                                treaty.id
                                                                                                                ? null
                                                                                                                : treaty.id
                                                                                                        )
                                                                                                    }
                                                                                                >
                                                                                                    {t(
                                                                                                        'reinsurance.pages.facultative.addReinsurer',
                                                                                                        'Add Reinsurer'
                                                                                                    )}
                                                                                                </Button>
                                                                                            </div>

                                                                                            {/* Reinsurer Form */}
                                                                                            {showReinsurerFormForTreaty ===
                                                                                                treaty.id && (
                                                                                                <div className="bg-primary-50 dark:bg-primary-900/10 rounded-lg p-4 border border-primary-200 dark:border-primary-800 mb-4">
                                                                                                    <div className="flex items-end gap-4">
                                                                                                        <div className="flex-1">
                                                                                                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                                                                                {t(
                                                                                                                    'reinsurance.pages.facultative.reinsurerName',
                                                                                                                    'Reinsurer Name'
                                                                                                                )}
                                                                                                            </label>
                                                                                                            <Select
                                                                                                                value={
                                                                                                                    treaty.newReinsurerName
                                                                                                                }
                                                                                                                onChange={(
                                                                                                                    v
                                                                                                                ) =>
                                                                                                                    updateTreatyField(
                                                                                                                        group.id,
                                                                                                                        layer.id,
                                                                                                                        treaty.id,
                                                                                                                        'newReinsurerName',
                                                                                                                        v
                                                                                                                    )
                                                                                                                }
                                                                                                                options={
                                                                                                                    reinsurerOptions
                                                                                                                }
                                                                                                                placeholder={t(
                                                                                                                    'common.select',
                                                                                                                    'Select Reinsurer'
                                                                                                                )}
                                                                                                                searchable
                                                                                                                minWidth={
                                                                                                                    200
                                                                                                                }
                                                                                                            />
                                                                                                        </div>
                                                                                                        <div className="w-32">
                                                                                                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                                                                                {t(
                                                                                                                    'reinsurance.pages.facultative.percentage',
                                                                                                                    'Percentage %'
                                                                                                                )}
                                                                                                            </label>
                                                                                                            <input
                                                                                                                type="text"
                                                                                                                inputMode="numeric"
                                                                                                                pattern="[0-9]*"
                                                                                                                value={
                                                                                                                    treaty.newReinsurerPercentage ||
                                                                                                                    ''
                                                                                                                }
                                                                                                                onChange={(
                                                                                                                    e
                                                                                                                ) =>
                                                                                                                    updateTreatyField(
                                                                                                                        group.id,
                                                                                                                        layer.id,
                                                                                                                        treaty.id,
                                                                                                                        'newReinsurerPercentage',
                                                                                                                        parseFloat(
                                                                                                                            e
                                                                                                                                .target
                                                                                                                                .value
                                                                                                                        ) ||
                                                                                                                            0
                                                                                                                    )
                                                                                                                }
                                                                                                                placeholder="Enter %"
                                                                                                                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-hidden"
                                                                                                            />
                                                                                                        </div>
                                                                                                        <Button
                                                                                                            variant="outline"
                                                                                                            size="sm"
                                                                                                            onClick={() => {
                                                                                                                if (
                                                                                                                    editingReinsurerId
                                                                                                                ) {
                                                                                                                    handleCancelReinsurerEdit(
                                                                                                                        group.id,
                                                                                                                        layer.id,
                                                                                                                        treaty.id
                                                                                                                    )
                                                                                                                } else {
                                                                                                                    setShowReinsurerFormForTreaty(
                                                                                                                        null
                                                                                                                    )
                                                                                                                }
                                                                                                            }}
                                                                                                        >
                                                                                                            {t(
                                                                                                                'common.cancel',
                                                                                                                'Cancel'
                                                                                                            )}
                                                                                                        </Button>
                                                                                                        <Button
                                                                                                            variant="primary"
                                                                                                            size="sm"
                                                                                                            onClick={() => {
                                                                                                                if (
                                                                                                                    editingReinsurerId
                                                                                                                ) {
                                                                                                                    handleSaveReinsurerEdit(
                                                                                                                        group.id,
                                                                                                                        layer.id,
                                                                                                                        treaty.id,
                                                                                                                        editingReinsurerId
                                                                                                                    )
                                                                                                                } else {
                                                                                                                    handleAddReinsurerToTreaty(
                                                                                                                        group.id,
                                                                                                                        layer.id,
                                                                                                                        treaty.id
                                                                                                                    )
                                                                                                                }
                                                                                                            }}
                                                                                                        >
                                                                                                            {editingReinsurerId
                                                                                                                ? t(
                                                                                                                      'common.update',
                                                                                                                      'Update'
                                                                                                                  )
                                                                                                                : t(
                                                                                                                      'reinsurance.pages.facultative.submitReinsurer',
                                                                                                                      'Submit Reinsurer'
                                                                                                                  )}
                                                                                                        </Button>
                                                                                                    </div>
                                                                                                </div>
                                                                                            )}

                                                                                            {/* Reinsurers Table */}
                                                                                            {treaty
                                                                                                .reinsurers
                                                                                                .length >
                                                                                            0 ? (
                                                                                                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                                                                                    <table className="w-full">
                                                                                                        <thead>
                                                                                                            <tr className="bg-gray-50 dark:bg-slate-800">
                                                                                                                <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                                                                                                    #
                                                                                                                </th>
                                                                                                                <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                                                                                                    {t(
                                                                                                                        'reinsurance.pages.facultative.reinsurerName',
                                                                                                                        'Reinsurer'
                                                                                                                    )}
                                                                                                                </th>
                                                                                                                <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                                                                                                    {t(
                                                                                                                        'reinsurance.pages.facultative.percentage',
                                                                                                                        'Percentage'
                                                                                                                    )}
                                                                                                                </th>
                                                                                                                <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                                                                                                    {t(
                                                                                                                        'common.actions',
                                                                                                                        'Actions'
                                                                                                                    )}
                                                                                                                </th>
                                                                                                            </tr>
                                                                                                        </thead>
                                                                                                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                                                                                            {treaty.reinsurers.map(
                                                                                                                (
                                                                                                                    reinsurer,
                                                                                                                    idx
                                                                                                                ) => (
                                                                                                                    <tr
                                                                                                                        key={
                                                                                                                            reinsurer.id
                                                                                                                        }
                                                                                                                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50"
                                                                                                                    >
                                                                                                                        <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                                                                                                                            {idx +
                                                                                                                                1}
                                                                                                                        </td>
                                                                                                                        <td className="px-4 py-2 text-sm font-medium text-gray-900 dark:text-white">
                                                                                                                            {reinsurerOptions.find(
                                                                                                                                (
                                                                                                                                    r
                                                                                                                                ) =>
                                                                                                                                    r.value ===
                                                                                                                                    reinsurer.name
                                                                                                                            )
                                                                                                                                ?.label ||
                                                                                                                                reinsurer.name}
                                                                                                                        </td>
                                                                                                                        <td className="px-4 py-2">
                                                                                                                            <span className="text-sm font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900-20 px-2 py-0.5 rounded-full">
                                                                                                                                {
                                                                                                                                    reinsurer.percentage
                                                                                                                                }

                                                                                                                                %
                                                                                                                            </span>
                                                                                                                        </td>
                                                                                                                        <td className="px-4 py-2">
                                                                                                                            <div className="flex items-center gap-1">
                                                                                                                                <IconButton
                                                                                                                                    icon={
                                                                                                                                        <Edit />
                                                                                                                                    }
                                                                                                                                    variant="ghost"
                                                                                                                                    size="sm"
                                                                                                                                    onClick={() =>
                                                                                                                                        handleEditReinsurerInTreaty(
                                                                                                                                            group.id,
                                                                                                                                            layer.id,
                                                                                                                                            treaty.id,
                                                                                                                                            reinsurer.id
                                                                                                                                        )
                                                                                                                                    }
                                                                                                                                    className="text-gray-400 hover:text-primary-500!"
                                                                                                                                    title={t(
                                                                                                                                        'common.edit',
                                                                                                                                        'Edit'
                                                                                                                                    )}
                                                                                                                                />
                                                                                                                                <IconButton
                                                                                                                                    icon={
                                                                                                                                        <Trash2 />
                                                                                                                                    }
                                                                                                                                    variant="ghost"
                                                                                                                                    size="sm"
                                                                                                                                    onClick={() =>
                                                                                                                                        handleDeleteReinsurerFromTreaty(
                                                                                                                                            group.id,
                                                                                                                                            layer.id,
                                                                                                                                            treaty.id,
                                                                                                                                            reinsurer.id
                                                                                                                                        )
                                                                                                                                    }
                                                                                                                                    className="text-gray-400 hover:text-red-500!"
                                                                                                                                    title={t(
                                                                                                                                        'common.delete',
                                                                                                                                        'Delete'
                                                                                                                                    )}
                                                                                                                                />
                                                                                                                            </div>
                                                                                                                        </td>
                                                                                                                    </tr>
                                                                                                                )
                                                                                                            )}
                                                                                                        </tbody>
                                                                                                    </table>
                                                                                                </div>
                                                                                            ) : (
                                                                                                <div className="text-center py-6 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-800 rounded-lg">
                                                                                                    {t(
                                                                                                        'reinsurance.pages.facultative.noReinsurers',
                                                                                                        'No reinsurers added yet. Click "Add Reinsurer" to add one.'
                                                                                                    )}
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default MixedFacultative
