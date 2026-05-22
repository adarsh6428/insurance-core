/**
 * ProductCoverDetailModal - Product-specific modal for mapping coverages to Coverage Group
 *
 * Features:
 * - Left side: Available coverages (can be added)
 * - Right side: Already mapped coverages (existing mappings)
 * - Move coverages between left and right
 * - Save mappings
 * - Product-specific (includes productId in all API calls)
 */
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
    ArrowRight,
    ArrowLeft,
    Save,
    X,
    Shield,
    Search,
    Pencil,
    Check,
} from 'lucide-react'
import { Button, Modal, SectionLoader } from '@/components/ui'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { RiProduct } from '@/types/reinsurance'
import { productRiCoverageGroupService } from '@/services/reinsurance'
import { clsx } from 'clsx'

// ============================================================================
// Types
// ============================================================================

interface Coverage {
    coverageCode: string
    coverageName: string
    siInclusion?: 'INCL' | 'EXCL'
    pmlPercentage?: number // Stored as percentage (0-100)
}

interface ProductCoverDetailModalProps {
    isOpen: boolean
    product: RiProduct | null
    coverageGroup: { code: string; name: string } | null
    onClose: () => void
    onSuccess?: () => void
}

// ============================================================================
// Mapped Coverage Item Component
// ============================================================================

interface MappedCoverageItemProps {
    coverage: Coverage
    isSelected: boolean
    isEditing: boolean
    onToggleSelection: (code: string) => void
    onStartEdit: (code: string) => void
    onSaveEdit: (
        code: string,
        siInclusion: 'INCL' | 'EXCL',
        pmlPercentage: number
    ) => void
    onCancelEdit: () => void
    t: (key: string, fallback: string) => string
}

function MappedCoverageItem({
    coverage,
    isSelected,
    isEditing,
    onToggleSelection,
    onStartEdit,
    onSaveEdit,
    onCancelEdit,
    t,
}: MappedCoverageItemProps) {
    const [editSiInclusion, setEditSiInclusion] = useState(
        coverage.siInclusion || 'INCL'
    )
    const [editPmlPercentage, setEditPmlPercentage] = useState(
        coverage.pmlPercentage || 100
    )

    useEffect(() => {
        if (isEditing) {
            setEditSiInclusion(coverage.siInclusion || 'INCL')
            setEditPmlPercentage(coverage.pmlPercentage || 100)
        }
    }, [isEditing, coverage])

    const handleSave = () => {
        onSaveEdit(coverage.coverageCode, editSiInclusion, editPmlPercentage)
    }

    return (
        <div
            className={clsx(
                'p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors',
                isSelected && 'bg-emerald-50 dark:bg-emerald-900/20'
            )}
        >
            {/* Coverage Header */}
            <div className="flex items-center gap-3 mb-2">
                <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                            onToggleSelection(coverage.coverageCode)
                        }
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {coverage.coverageName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            {coverage.coverageCode}
                        </div>
                    </div>
                </label>

                {/* Edit Button */}
                {!isEditing && (
                    <button
                        onClick={() => onStartEdit(coverage.coverageCode)}
                        className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400 transition-colors"
                        title={t('common.edit', 'Edit')}
                    >
                        <Pencil className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Display or Edit Mode */}
            {isEditing ? (
                <div className="ml-7 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        {/* SI Inclusion */}
                        <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                SI Inclusion
                            </label>
                            <select
                                value={editSiInclusion}
                                onChange={(e) =>
                                    setEditSiInclusion(
                                        e.target.value as 'INCL' | 'EXCL'
                                    )
                                }
                                className="w-full px-2 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="INCL">Included</option>
                                <option value="EXCL">Excluded</option>
                            </select>
                        </div>

                        {/* PML Percentage */}
                        <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                PML %
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={editPmlPercentage}
                                    onChange={(e) =>
                                        setEditPmlPercentage(
                                            Math.min(
                                                100,
                                                Math.max(
                                                    0,
                                                    parseFloat(
                                                        e.target.value
                                                    ) || 0
                                                )
                                            )
                                        )
                                    }
                                    className="w-full px-2 py-1.5 pr-6 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                                />
                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-500 dark:text-slate-400">
                                    %
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Edit Actions */}
                    <div className="flex gap-2">
                        <button
                            onClick={handleSave}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded flex items-center gap-1 transition-colors"
                        >
                            <Check className="w-3 h-3" />
                            {t('common.save', 'Save')}
                        </button>
                        <button
                            onClick={onCancelEdit}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded flex items-center gap-1 transition-colors"
                        >
                            <X className="w-3 h-3" />
                            {t('common.cancel', 'Cancel')}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="ml-7 flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1">
                        <span className="font-medium">SI:</span>
                        <span
                            className={clsx(
                                'px-2 py-0.5 rounded-full font-medium',
                                coverage.siInclusion === 'INCL'
                                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                            )}
                        >
                            {coverage.siInclusion === 'INCL'
                                ? 'Included'
                                : 'Excluded'}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <span className="font-medium">PML:</span>
                        <span className="font-mono">
                            {coverage.pmlPercentage || 100}%
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export function ProductCoverDetailModal({
    isOpen,
    product,
    coverageGroup,
    onClose,
    onSuccess,
}: ProductCoverDetailModalProps) {
    const { t } = useTranslation()

    // State
    const [availableCoverages, setAvailableCoverages] = useState<Coverage[]>([])
    const [mappedCoverages, setMappedCoverages] = useState<Coverage[]>([])
    const [originalMappedCodes, setOriginalMappedCodes] = useState<Set<string>>(
        new Set()
    )
    const [selectedAvailable, setSelectedAvailable] = useState<Set<string>>(
        new Set()
    )
    const [selectedMapped, setSelectedMapped] = useState<Set<string>>(new Set())
    const [searchAvailable, setSearchAvailable] = useState('')
    const [searchMapped, setSearchMapped] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Configuration for each selected available coverage
    const [availableCoverageConfigs, setAvailableCoverageConfigs] = useState<
        Map<string, { siInclusion: 'INCL' | 'EXCL'; pmlPercentage: number }>
    >(new Map())

    // Edit mode for mapped coverages
    const [editingCoverage, setEditingCoverage] = useState<string | null>(null)

    // Load data when modal opens
    useEffect(() => {
        if (isOpen && product && coverageGroup) {
            loadData()
        }
    }, [isOpen, product, coverageGroup])

    const loadData = async () => {
        if (!product || !coverageGroup) return

        setIsLoading(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            // Load all coverages for this product and all mappings
            const [
                coverageResponse,
                allProductMappings,
                currentGroupMappingResponse,
            ] = await Promise.all([
                // Get all available coverages for this product
                apiClient.post(
                    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP,
                    {
                        productid: Number(product.productid),
                        companycode,
                        regcode,
                        riderid: '0',
                        transactioncode: 'ISSU',
                        calcstep: 'NBQUOTE',
                        prodtype: 'PRODUCT',
                        lob: product.lobId || product.lob,
                    }
                ),
                // Get ALL mappings for this product (across all coverage groups)
                productRiCoverageGroupService
                    .getByProduct(product.productid)
                    .catch(() => []),
                // Get mappings for current coverage group only (for right panel)
                apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                    {
                        coveragegroupcode: coverageGroup.code,
                        regcode,
                        companycode,
                    }
                ),
            ])

            // Process coverages
            const allCoverages: Coverage[] = []
            const mapped: Coverage[] = []

            // Get all unique coverages for the product
            if (
                coverageResponse.data?.statusCode === 200 &&
                coverageResponse.data?.response
            ) {
                const coverageData = Array.isArray(
                    coverageResponse.data.response
                )
                    ? coverageResponse.data.response
                    : [coverageResponse.data.response]

                const uniqueCoverages = new Map<string, Coverage>()
                coverageData.forEach((item: any) => {
                    if (
                        item.coveragecode &&
                        !uniqueCoverages.has(item.coveragecode)
                    ) {
                        uniqueCoverages.set(item.coveragecode, {
                            coverageCode: item.coveragecode,
                            coverageName:
                                item.coveragename || item.coveragecode,
                        })
                    }
                })
                allCoverages.push(...Array.from(uniqueCoverages.values()))
            }

            // Get mapped coverages for current coverage group (right panel)
            if (
                currentGroupMappingResponse.data?.statusCode === 200 &&
                currentGroupMappingResponse.data?.response
            ) {
                const mappingData = Array.isArray(
                    currentGroupMappingResponse.data.response
                )
                    ? currentGroupMappingResponse.data.response
                    : [currentGroupMappingResponse.data.response]

                mappingData.forEach((item: any) => {
                    const coverage = allCoverages.find(
                        (c) => c.coverageCode === item.coveragecode
                    )
                    const mappedCoverage: Coverage = {
                        coverageCode: item.coveragecode,
                        coverageName:
                            item.coveragename ||
                            coverage?.coverageName ||
                            item.coveragecode,
                        siInclusion: item.siinclusion || 'INCL',
                        pmlPercentage:
                            item.pmlpercentage !== undefined &&
                            item.pmlpercentage !== null
                                ? item.pmlpercentage * 100 // Convert decimal to percentage for display
                                : 100,
                    }
                    mapped.push(mappedCoverage)
                })
            }

            // Get ALL mapped coverage codes across all groups for this product
            const allMappedCodes = new Set<string>()
            if (Array.isArray(allProductMappings)) {
                allProductMappings.forEach((item: any) => {
                    if (item.coveragecode) {
                        allMappedCodes.add(item.coveragecode)
                    }
                })
            }

            // Available = All product coverages - ALL mapped coverages (across all groups)
            const available = allCoverages.filter(
                (c) => !allMappedCodes.has(c.coverageCode)
            )

            // Track only current group's mapped codes for deletion tracking
            const mappedCodes = new Set(mapped.map((c) => c.coverageCode))

            setAvailableCoverages(available)
            setMappedCoverages(mapped)
            setOriginalMappedCodes(mappedCodes)
            setSelectedAvailable(new Set())
            setSelectedMapped(new Set())
        } catch (err) {
            console.error('Failed to load coverage mappings:', err)
            setError('Failed to load data')
        } finally {
            setIsLoading(false)
        }
    }

    // Move selected coverages from available to mapped
    const handleMoveToMapped = () => {
        const toMove = availableCoverages
            .filter((c) => selectedAvailable.has(c.coverageCode))
            .map((c) => {
                const config = availableCoverageConfigs.get(c.coverageCode) || {
                    siInclusion: 'INCL' as const,
                    pmlPercentage: 100,
                }
                return {
                    ...c,
                    siInclusion: config.siInclusion,
                    pmlPercentage: config.pmlPercentage,
                }
            })
        setMappedCoverages([...mappedCoverages, ...toMove])
        setAvailableCoverages(
            availableCoverages.filter(
                (c) => !selectedAvailable.has(c.coverageCode)
            )
        )
        setSelectedAvailable(new Set())
        setAvailableCoverageConfigs(new Map())
    }

    // Move selected coverages from mapped to available
    const handleMoveToAvailable = () => {
        const toMove = mappedCoverages.filter((c) =>
            selectedMapped.has(c.coverageCode)
        )
        setAvailableCoverages([...availableCoverages, ...toMove])
        setMappedCoverages(
            mappedCoverages.filter((c) => !selectedMapped.has(c.coverageCode))
        )
        setSelectedMapped(new Set())
    }

    // Toggle selection in available list
    const toggleAvailableSelection = (code: string) => {
        const newSelection = new Set(selectedAvailable)
        const newConfigs = new Map(availableCoverageConfigs)

        if (newSelection.has(code)) {
            newSelection.delete(code)
            newConfigs.delete(code)
        } else {
            newSelection.add(code)
            newConfigs.set(code, { siInclusion: 'INCL', pmlPercentage: 100 })
        }

        setSelectedAvailable(newSelection)
        setAvailableCoverageConfigs(newConfigs)
    }

    // Update config for an available coverage
    const updateAvailableCoverageConfig = (
        code: string,
        field: 'siInclusion' | 'pmlPercentage',
        value: any
    ) => {
        const newConfigs = new Map(availableCoverageConfigs)
        const currentConfig = newConfigs.get(code) || {
            siInclusion: 'INCL' as const,
            pmlPercentage: 100,
        }

        if (field === 'pmlPercentage') {
            value = Math.min(100, Math.max(0, value))
        }

        newConfigs.set(code, { ...currentConfig, [field]: value })
        setAvailableCoverageConfigs(newConfigs)
    }

    // Toggle selection in mapped list
    const toggleMappedSelection = (code: string) => {
        const newSelection = new Set(selectedMapped)
        if (newSelection.has(code)) {
            newSelection.delete(code)
        } else {
            newSelection.add(code)
        }
        setSelectedMapped(newSelection)
    }

    // Start editing a mapped coverage
    const handleStartEdit = (code: string) => {
        setEditingCoverage(code)
    }

    // Save edits for a mapped coverage
    const handleSaveEdit = (
        code: string,
        siInclusion: 'INCL' | 'EXCL',
        pmlPercentage: number
    ) => {
        const validValue = Math.min(100, Math.max(0, pmlPercentage))
        setMappedCoverages(
            mappedCoverages.map((c) =>
                c.coverageCode === code
                    ? { ...c, siInclusion, pmlPercentage: validValue }
                    : c
            )
        )
        setEditingCoverage(null)
    }

    // Cancel editing
    const handleCancelEdit = () => {
        setEditingCoverage(null)
    }

    // Save mappings
    const handleSave = async () => {
        if (!product || !coverageGroup) return

        setIsSubmitting(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            // Identify removed coverages
            const currentMappedCodes = new Set(
                mappedCoverages.map((c) => c.coverageCode)
            )
            const removedCodes = Array.from(originalMappedCodes).filter(
                (code) => !currentMappedCodes.has(code)
            )

            // Delete removed mappings
            if (removedCodes.length > 0) {
                const deletePromises = removedCodes.map((coveragecode) =>
                    apiClient.post(
                        API_ENDPOINTS.REINSURANCE
                            .DELETE_PRODUCT_COVERAGE_GROUP_MAPPING,
                        {
                            productid: product.productid,
                            coveragegroupcode: coverageGroup.code,
                            coveragecode,
                            regcode,
                            companycode,
                        }
                    )
                )
                await Promise.all(deletePromises)
            }

            // Save current mappings (batch API like SaveRICoverageGroupMapping)
            const mappings = mappedCoverages.map((coverage) => ({
                coveragegroupcode: coverageGroup.code,
                coveragecode: coverage.coverageCode,
                siinclusion: coverage.siInclusion || 'INCL',
                pmlpercentage: (coverage.pmlPercentage || 100) / 100, // Convert percentage to decimal
            }))

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_PRODUCT_COVERAGE_GROUP_MAPPING,
                {
                    productid: product.productid, // Extra field for product-specific endpoint
                    coveragegroupcode: coverageGroup.code,
                    mappings,
                    regcode,
                    companycode,
                }
            )

            if (response.data?.statusCode !== 200) {
                throw new Error(
                    response.data?.message || 'Failed to save mappings'
                )
            }
            onSuccess?.()
            onClose()
        } catch (err) {
            console.error('Failed to save coverage mappings:', err)
            setError('Failed to save mappings')
        } finally {
            setIsSubmitting(false)
        }
    }

    // Filter coverages by search term
    const filteredAvailable = availableCoverages.filter(
        (c) =>
            c.coverageName
                .toLowerCase()
                .includes(searchAvailable.toLowerCase()) ||
            c.coverageCode.toLowerCase().includes(searchAvailable.toLowerCase())
    )

    const filteredMapped = mappedCoverages.filter(
        (c) =>
            c.coverageName.toLowerCase().includes(searchMapped.toLowerCase()) ||
            c.coverageCode.toLowerCase().includes(searchMapped.toLowerCase())
    )

    if (!product || !coverageGroup) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Map Coverages to Coverage Group"
            icon={<Shield className="w-5 h-5" />}
            size="full"
            className="max-w-6xl"
        >
            <div className="space-y-4">
                {/* Coverage Group Info */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="text-sm">
                        <span className="font-medium text-slate-900 dark:text-white">
                            {coverageGroup.name}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2 font-mono text-xs">
                            ({coverageGroup.code})
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">
                            | Product: {product.productname}
                        </span>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Loading State */}
                {isLoading ? (
                    <SectionLoader size="lg" />
                ) : (
                    <div className="grid grid-cols-[1fr_70px_1fr] gap-4">
                        {/* Available Coverages (Left) */}
                        <div className="flex flex-col">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="font-medium text-slate-900 dark:text-white text-sm">
                                    Available Coverages
                                </h3>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {filteredAvailable.length} items
                                </span>
                            </div>

                            {/* Search */}
                            <div className="relative mb-2">
                                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchAvailable}
                                    onChange={(e) =>
                                        setSearchAvailable(e.target.value)
                                    }
                                    placeholder="Search..."
                                    className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400"
                                />
                            </div>

                            {/* Coverage List */}
                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden flex-1 max-h-[500px] overflow-y-auto">
                                {filteredAvailable.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                        No available coverages
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-200 dark:divide-slate-700">
                                        {filteredAvailable.map((coverage) => {
                                            const isSelected =
                                                selectedAvailable.has(
                                                    coverage.coverageCode
                                                )
                                            const config =
                                                availableCoverageConfigs.get(
                                                    coverage.coverageCode
                                                ) || {
                                                    siInclusion:
                                                        'INCL' as const,
                                                    pmlPercentage: 100,
                                                }

                                            return (
                                                <div
                                                    key={coverage.coverageCode}
                                                    className={clsx(
                                                        'p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors',
                                                        isSelected &&
                                                            'bg-blue-50 dark:bg-blue-900/20'
                                                    )}
                                                >
                                                    <label className="flex items-center gap-3 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() =>
                                                                toggleAvailableSelection(
                                                                    coverage.coverageCode
                                                                )
                                                            }
                                                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <Shield className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                                {
                                                                    coverage.coverageName
                                                                }
                                                            </div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                                {
                                                                    coverage.coverageCode
                                                                }
                                                            </div>
                                                        </div>
                                                    </label>

                                                    {/* Configuration fields shown when checked */}
                                                    {isSelected && (
                                                        <div className="mt-3 ml-7 grid grid-cols-2 gap-3">
                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                                    SI Inclusion
                                                                </label>
                                                                <select
                                                                    value={
                                                                        config.siInclusion
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateAvailableCoverageConfig(
                                                                            coverage.coverageCode,
                                                                            'siInclusion',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    className="w-full px-2 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                                                                >
                                                                    <option value="INCL">
                                                                        Included
                                                                    </option>
                                                                    <option value="EXCL">
                                                                        Excluded
                                                                    </option>
                                                                </select>
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                                    PML %
                                                                </label>
                                                                <div className="relative">
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        max="100"
                                                                        step="0.01"
                                                                        value={
                                                                            config.pmlPercentage
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            updateAvailableCoverageConfig(
                                                                                coverage.coverageCode,
                                                                                'pmlPercentage',
                                                                                parseFloat(
                                                                                    e
                                                                                        .target
                                                                                        .value
                                                                                ) ||
                                                                                    0
                                                                            )
                                                                        }
                                                                        className="w-full px-2 py-1.5 pr-6 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                                                                    />
                                                                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-500 dark:text-slate-400">
                                                                        %
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Move Buttons (Center) */}
                        <div className="flex flex-col items-center justify-center gap-3 pt-10">
                            <Button
                                variant="outline"
                                onClick={handleMoveToMapped}
                                disabled={selectedAvailable.size === 0}
                                icon={<ArrowRight className="w-5 h-5" />}
                                title="Add to mapped"
                                className="w-full"
                            />
                            <Button
                                variant="outline"
                                onClick={handleMoveToAvailable}
                                disabled={selectedMapped.size === 0}
                                icon={<ArrowLeft className="w-5 h-5" />}
                                title="Remove from mapped"
                                className="w-full"
                            />
                        </div>

                        {/* Mapped Coverages (Right) */}
                        <div className="flex-col">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="font-medium text-slate-900 dark:text-white text-sm">
                                    Mapped Coverages
                                </h3>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {filteredMapped.length} items
                                </span>
                            </div>

                            {/* Search */}
                            <div className="relative mb-2">
                                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchMapped}
                                    onChange={(e) =>
                                        setSearchMapped(e.target.value)
                                    }
                                    placeholder="Search..."
                                    className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400"
                                />
                            </div>

                            {/* Coverage List */}
                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden flex-1 max-h-[500px] overflow-y-auto">
                                {filteredMapped.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                        No mapped coverages
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-200 dark:divide-slate-700">
                                        {filteredMapped.map((coverage) => (
                                            <MappedCoverageItem
                                                key={coverage.coverageCode}
                                                coverage={coverage}
                                                isSelected={selectedMapped.has(
                                                    coverage.coverageCode
                                                )}
                                                isEditing={
                                                    editingCoverage ===
                                                    coverage.coverageCode
                                                }
                                                onToggleSelection={
                                                    toggleMappedSelection
                                                }
                                                onStartEdit={handleStartEdit}
                                                onSaveEdit={handleSaveEdit}
                                                onCancelEdit={handleCancelEdit}
                                                t={t}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700">
                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={isSubmitting}
                    icon={<X />}
                >
                    Cancel
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={isSubmitting || isLoading}
                    loading={isSubmitting}
                    icon={<Save />}
                >
                    Save
                </Button>
            </div>
        </Modal>
    )
}

export default ProductCoverDetailModal
