/**
 * CoverageGroupTabContent - Coverage Group tab content for MapRiGroupToProductModal
 * Shows a listing table with coverage groups and dropdown mappings
 *
 * Props:
 * - riGroups: Shared RI Groups data from parent
 * - isLoadingRiGroups: Loading state from parent
 * - mappings: Coverage group mappings state from parent
 * - onMappingsChange: Callback to update mappings in parent
 */
import type { SelectOption } from '@/components/ui'
import { Select, SectionLoader } from '@/components/ui'
import { productCoverageGroupMappingService } from '@/services/reinsurance'
import type { RIGroup, RiProduct } from '@/types/reinsurance'
import { clsx } from 'clsx'
import { Loader2, Shield } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { MultiSelectChipsDropdown } from './MultiSelectChipsDropdown'

// ============================================================================
// Types & Interfaces (exported for parent component)
// ============================================================================

export interface CoverageGroupMapping {
    id: string
    coverageName: string
    coverageCode: string
    selectedRiGroupId: string
    selectedCessionParameter: string[]
}

interface CoverageGroupTabContentProps {
    product: RiProduct
    riGroups: RIGroup[]
    isLoadingRiGroups: boolean
    mappings: CoverageGroupMapping[]
    onMappingsChange: (mappings: CoverageGroupMapping[]) => void
    selectedIds: Set<string>
    onSelectionChange: (ids: Set<string>) => void
    keywordOptions: SelectOption[]
}

// ============================================================================
// Main Component
// ============================================================================

export const CoverageGroupTabContent = ({
    product,
    riGroups,
    isLoadingRiGroups,
    mappings,
    onMappingsChange,
    selectedIds,
    onSelectionChange,
    keywordOptions,
}: CoverageGroupTabContentProps) => {
    const { t } = useTranslation()
    const [isLoadingCoverages, setIsLoadingCoverages] = useState(true)

    // Load coverage groups for the product
    const loadCoverageGroups = useCallback(async () => {
        setIsLoadingCoverages(true)
        try {
            const result = await productCoverageGroupMappingService.list({
                productid: Number(product.productCode),
            })
            // Transform API data to match component interface
            const transformedMappings: CoverageGroupMapping[] = result.data.map(
                (item) => ({
                    id: item.id,
                    coverageName: item.coverageName,
                    coverageCode: item.coverageCode,
                    selectedRiGroupId: item.selectedRiGroupId,
                    selectedCessionParameter: [], // Initialize as empty array
                })
            )
            onMappingsChange(transformedMappings)
        } catch (error) {
            console.error('Failed to load coverage groups:', error)
            onMappingsChange([])
        } finally {
            setIsLoadingCoverages(false)
        }
    }, [product.productCode, onMappingsChange])

    // Load coverage groups on mount
    useEffect(() => {
        loadCoverageGroups()
    }, [loadCoverageGroups])

    // Build RI Group dropdown options
    const riGroupOptions: SelectOption[] = riGroups.map((group) => ({
        value: group.id,
        label: `${group.groupName} (${group.groupCode})`,
        description:
            group.groupType === 'PROP' ? 'Proportional' : 'Non-Proportional',
    }))

    // Handle RI Group selection change
    const handleRiGroupChange = useCallback(
        (mappingId: string, value: string) => {
            const updatedMappings = mappings.map((mapping) =>
                mapping.id === mappingId
                    ? { ...mapping, selectedRiGroupId: value }
                    : mapping
            )
            onMappingsChange(updatedMappings)
        },
        [mappings, onMappingsChange]
    )

    // Handle cession parameter change
    const handleCessionParameterChange = useCallback(
        (mappingId: string, value: string[]) => {
            const updatedMappings = mappings.map((mapping) =>
                mapping.id === mappingId
                    ? { ...mapping, selectedCessionParameter: value }
                    : mapping
            )
            onMappingsChange(updatedMappings)
        },
        [mappings, onMappingsChange]
    )

    // Handle select all
    const handleSelectAll = useCallback(() => {
        if (selectedIds.size === mappings.length) {
            onSelectionChange(new Set())
        } else {
            onSelectionChange(new Set(mappings.map((m) => m.id)))
        }
    }, [mappings, selectedIds, onSelectionChange])

    // Handle row select
    const handleSelectRow = useCallback(
        (id: string) => {
            const newSelected = new Set(selectedIds)
            if (newSelected.has(id)) {
                newSelected.delete(id)
            } else {
                newSelected.add(id)
            }
            onSelectionChange(newSelected)
        },
        [selectedIds, onSelectionChange]
    )

    // Loading state
    if (isLoadingCoverages) {
        return <SectionLoader size="md" padding="lg" />
    }

    // Empty state
    if (mappings.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full mb-4">
                    <Shield className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <h4 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                    {t(
                        'reinsurance.pages.productCoverMapping.noCoverageGroups',
                        'No Coverage Groups Found'
                    )}
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                    {t(
                        'reinsurance.pages.productCoverMapping.noCoverageGroupsDescription',
                        'No coverage groups are configured for this product.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <div className="col-span-1 flex items-center justify-center">
                    <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                        checked={
                            mappings.length > 0 &&
                            selectedIds.size === mappings.length
                        }
                        onChange={handleSelectAll}
                        disabled={mappings.length === 0}
                    />
                </div>
                <div className="col-span-4">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        {t(
                            'reinsurance.pages.productCoverMapping.coverageName',
                            'Coverage Name'
                        )}
                    </span>
                </div>
                <div className="col-span-4">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        {t(
                            'reinsurance.pages.productCoverMapping.riGroup',
                            'RI Group'
                        )}
                    </span>
                </div>
                <div className="col-span-3">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        {t(
                            'reinsurance.pages.productCoverMapping.cessionParameter',
                            'Cession Parameter'
                        )}
                    </span>
                </div>
            </div>

            {/* Table Rows */}
            <div className="space-y-2">
                {mappings.map((mapping) => (
                    <div
                        key={mapping.id}
                        className={clsx(
                            'grid grid-cols-12 gap-4 px-4 py-3 rounded-lg',
                            'bg-white dark:bg-slate-800/50',
                            'border border-slate-200 dark:border-slate-700',
                            'hover:border-primary-300 dark:hover:border-primary-700',
                            'transition-colors'
                        )}
                    >
                        {/* Checkbox */}
                        <div className="col-span-1 flex items-center justify-center">
                            <input
                                type="checkbox"
                                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                                checked={selectedIds.has(mapping.id)}
                                onChange={() => handleSelectRow(mapping.id)}
                            />
                        </div>

                        {/* Coverage Name */}
                        <div className="col-span-4 flex items-center">
                            <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                <div>
                                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                                        {mapping.coverageName}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                        {mapping.coverageCode}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* RI Group Dropdown */}
                        <div className="col-span-4 flex items-center">
                            {isLoadingRiGroups ? (
                                <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                            ) : (
                                <Select
                                    value={mapping.selectedRiGroupId}
                                    onChange={(val) =>
                                        handleRiGroupChange(
                                            mapping.id,
                                            val as string
                                        )
                                    }
                                    options={riGroupOptions}
                                    placeholder={t(
                                        'reinsurance.pages.productCoverMapping.selectRiGroupPlaceholder',
                                        'Select RI Group...'
                                    )}
                                    searchable
                                    clearable
                                    size="sm"
                                />
                            )}
                        </div>

                        {/* Cession Parameter Dropdown */}
                        <div className="col-span-3 flex items-center">
                            <MultiSelectChipsDropdown
                                value={mapping.selectedCessionParameter ?? []}
                                onChange={(val) =>
                                    handleCessionParameterChange(
                                        mapping.id,
                                        val
                                    )
                                }
                                options={keywordOptions}
                                placeholder={t('common.select', 'Select...')}
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* Info text */}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-4">
                {t(
                    'reinsurance.pages.productCoverMapping.coverageGroupInfo',
                    'Configure RI Group mappings for each coverage group. Changes will be saved when you submit.'
                )}
            </p>
        </div>
    )
}

export default CoverageGroupTabContent
