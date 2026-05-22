/**
 * RiCoverageGroupMappingModal - Modal for selecting and mapping RI Coverage Groups
 * Multi-select dropdown to pick coverage groups (filtered by product LOB)
 * Selected groups listed below with Mapping action per row
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { SectionLoader } from '@/components/ui'
import type { ProductRiCoverageGroupMappingItem } from '@/services/reinsurance'
import type { RiProduct } from '@/types/reinsurance'
import { AlertTriangle, GitBranch, Layers, Package } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { MultiSelectChipsDropdown } from '../../ProductCoverMapping/Components/MultiSelectChipsDropdown'
import { useProductCoverageMapping } from '../../ProductCoverMapping/hooks/useProductCoverageMapping'

interface RiCoverageGroupMappingModalProps {
    isOpen: boolean
    product: RiProduct | null
    coverageGroupList: Array<{ code: string; name: string; lob: string }>
    existingMappings: ProductRiCoverageGroupMappingItem[]
    isLoading: boolean
    onClose: () => void
    onCoverageGroupMapping: (group: { code: string; name: string }) => void
}

interface SelectedGroup {
    code: string
    name: string
    lob: string
    mappedCount: number
}

export function RiCoverageGroupMappingModal({
    isOpen,
    product,
    coverageGroupList,
    existingMappings,
    isLoading,
    onClose,
}: RiCoverageGroupMappingModalProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [selectedGroupCodes, setSelectedGroupCodes] = useState<string[]>([])

    // Coverage Groups Hook
    const {
        coverageGroups,
        unmappedCovers,
        isLoading: isLoadingCoverageGroups,
        loadCoverageGroups,
        reset: resetCoverageGroups,
    } = useProductCoverageMapping()

    // Reset state when modal closes and load coverage groups
    useEffect(() => {
        if (isOpen && product) {
            loadCoverageGroups(product)
        } else if (!isOpen) {
            setSelectedGroupCodes([])
            resetCoverageGroups()
        }
    }, [isOpen, product, loadCoverageGroups, resetCoverageGroups])

    // Auto-select coverage groups when they load
    useEffect(() => {
        if (coverageGroups.length > 0) {
            const codes = coverageGroups.map((g) => g.coverageGroupCode)
            console.log('Auto-selecting coverage groups:', codes)
            setSelectedGroupCodes(codes)
        }
    }, [coverageGroups])

    // Dropdown options - use original coverage group list
    const dropdownOptions = useMemo(() => {
        const options = coverageGroupList.map((g) => ({
            value: g.code,
            label: `${g.name} (${g.code})`,
        }))
        console.log('Dropdown options:', options.length, options)
        return options
    }, [coverageGroupList])

    // Build mapped count per group from existing mappings
    const mappedCountByGroup = useMemo(() => {
        const counts = new Map<string, number>()
        existingMappings.forEach((m) => {
            counts.set(
                m.coveragegroupcode,
                (counts.get(m.coveragegroupcode) || 0) + 1
            )
        })
        return counts
    }, [existingMappings])

    // Look up full group info for each selected code
    const selectedGroups: SelectedGroup[] = useMemo(() => {
        const groupMap = new Map(coverageGroupList.map((g) => [g.code, g]))
        return selectedGroupCodes
            .map((code) => {
                const group = groupMap.get(code)
                if (!group) return null
                return {
                    ...group,
                    mappedCount: mappedCountByGroup.get(code) || 0,
                }
            })
            .filter((g): g is SelectedGroup => !!g)
    }, [coverageGroupList, selectedGroupCodes, mappedCountByGroup])

    const totalMapped = useMemo(
        () => existingMappings.length,
        [existingMappings]
    )
    const handleSelectionChange = useCallback(
        (values: string[]) => {
            setSelectedGroupCodes(values)
        },
        [selectedGroupCodes]
    )

    // Handle mapping button click - navigate to full page
    const handleMappingClick = useCallback(
        (group: { code: string; name: string }) => {
            if (!product) return
            onClose()
            navigate(
                `/reinsurance/masters/product-cover-mapping/${product.productid}/${group.code}/mapping`,
                { state: { product, coverageGroup: group } }
            )
        },
        [product, navigate, onClose]
    )

    if (!product) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.pages.productRiGroupMapping.mapCoverageGroups',
                'Map RI Coverage Groups'
            )}
            icon={<GitBranch className="w-5 h-5" />}
            size="xl"
            footer={
                <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        {totalMapped}{' '}
                        {t(
                            'reinsurance.pages.productRiGroupMapping.coveragesMapped',
                            'coverage(s) mapped'
                        )}
                        {selectedGroups.length > 0 && (
                            <span className="ml-2">
                                | {selectedGroups.length}{' '}
                                {t(
                                    'reinsurance.pages.productRiGroupMapping.groupsSelected',
                                    'group(s) selected'
                                )}
                            </span>
                        )}
                    </div>
                    <Button variant="outline" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Product Info */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
                    <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-lg">
                        <Package className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                            {product.productName}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            {product.productCode} | {product.lobName}
                        </div>
                    </div>
                </div>

                {isLoading || isLoadingCoverageGroups ? (
                    <SectionLoader size="lg" padding="lg" />
                ) : (
                    <>
                        {/* Unmapped Coverages Warning */}
                        {unmappedCovers.length > 0 && (
                            <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-1">
                                        Unmapped Coverages Detected
                                    </h4>
                                    <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
                                        The following coverages are not mapped
                                        to any coverage group:
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {unmappedCovers.map((cover) => (
                                            <span
                                                key={cover.coverCode}
                                                className="px-2 py-1 text-xs bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 rounded"
                                            >
                                                {cover.coverName} (
                                                {cover.coverCode})
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Multi-select dropdown for coverage groups */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                {t(
                                    'reinsurance.pages.productRiGroupMapping.riCoverageGroups',
                                    'RI Coverage Groups'
                                )}
                            </label>
                            <MultiSelectChipsDropdown
                                key={`dropdown-${dropdownOptions.length}-${coverageGroups.length}`}
                                value={selectedGroupCodes}
                                onChange={handleSelectionChange}
                                options={dropdownOptions}
                                placeholder={t(
                                    'reinsurance.pages.productRiGroupMapping.selectGroupsHint',
                                    'Select coverage groups...'
                                )}
                                maxVisibleChips={3}
                            />
                        </div>

                        {/* Selected Groups Table */}
                        <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <div className="px-4 py-3 bg-gray-50 dark:bg-slate-700 border-b border-gray-200 dark:border-slate-600">
                                <h3 className="font-medium text-gray-900 dark:text-white flex items-center gap-2 text-sm">
                                    <GitBranch className="w-4 h-4" />
                                    {t(
                                        'reinsurance.pages.productRiGroupMapping.selectedGroups',
                                        'Selected Groups'
                                    )}
                                    {selectedGroups.length > 0 && (
                                        <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                            {selectedGroups.length}
                                        </span>
                                    )}
                                </h3>
                            </div>

                            <div className="max-h-[350px] overflow-y-auto">
                                {selectedGroups.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center p-8 text-center text-gray-400 dark:text-gray-500">
                                        <Layers className="w-8 h-8 mb-2" />
                                        <span className="text-sm">
                                            {t(
                                                'reinsurance.pages.productRiGroupMapping.noGroupsSelected',
                                                'Select coverage groups from the dropdown above'
                                            )}
                                        </span>
                                    </div>
                                ) : (
                                    <>
                                        {/* Table Header */}
                                        <div className="grid grid-cols-[1fr_80px_90px] gap-2 px-4 py-2 bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-600 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider sticky top-0">
                                            <div>
                                                {t(
                                                    'reinsurance.pages.productRiGroupMapping.coverageGroup',
                                                    'Coverage Group'
                                                )}
                                            </div>
                                            <div className="text-center">
                                                {t(
                                                    'reinsurance.common.action',
                                                    'Action'
                                                )}
                                            </div>
                                        </div>
                                        <div className="divide-y divide-gray-100 dark:divide-slate-700">
                                            {selectedGroups.map((group) => (
                                                <div
                                                    key={group.code}
                                                    className="grid grid-cols-[1fr_80px_90px] gap-2 px-4 py-2.5 items-center hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                            {group.name}
                                                        </div>
                                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                                            {group.code}
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-center">
                                                        <button
                                                            type="button"
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/40 transition-colors"
                                                            onClick={() =>
                                                                handleMappingClick(
                                                                    {
                                                                        code: group.code,
                                                                        name: group.name,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            <GitBranch className="w-3 h-3" />
                                                            {t(
                                                                'reinsurance.pages.productRiGroupMapping.mapping',
                                                                'Mapping'
                                                            )}
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </Modal>
    )
}
