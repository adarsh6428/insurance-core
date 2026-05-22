/**
 * ProductCoverMappingModal - Modal for mapping coverages to RI Coverage Group
 *
 * Features:
 * - Single unified table of all coverages with toggle-on/off inclusion
 * - SI Inclusion and PML % fields visible only when coverage is included
 * - Header stats: "X of Y coverages mapped"
 * - Single search bar, bulk Include All / Exclude All
 * - Rows sorted: included coverages first, then excluded
 * - Save/Cancel actions
 */
import { useState, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Save, X, Shield, Search } from 'lucide-react'
import { Button, Modal, SectionLoader } from '@/components/ui'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { RICoverageGroupItem } from '@/services/reinsurance'
import { clsx } from 'clsx'

// ============================================================================
// Types
// ============================================================================

interface CoverageRow {
    coverageCode: string
    coverageName: string
    isIncluded: boolean
    siInclusion: 'INCL' | 'EXCL'
    pmlPercentage: number
    originallyMapped: boolean
}

interface CoverageGroupMapping {
    coveragecode: string
    coveragename?: string
    siinclusion?: 'INCL' | 'EXCL'
    pmlpercentage?: number
}

interface ProductCoverMappingModalProps {
    isOpen: boolean
    coverageGroup: RICoverageGroupItem | null
    onClose: () => void
    onSuccess?: () => void
}

// ============================================================================
// Main Component
// ============================================================================

export function ProductCoverMappingModal({
    isOpen,
    coverageGroup,
    onClose,
    onSuccess,
}: ProductCoverMappingModalProps) {
    const { t } = useTranslation()

    // State
    const [allCoverages, setAllCoverages] = useState<CoverageRow[]>([])
    const [searchTerm, setSearchTerm] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Load data when modal opens
    useEffect(() => {
        if (isOpen && coverageGroup) {
            loadData()
        }
    }, [isOpen, coverageGroup])

    const loadData = async () => {
        if (!coverageGroup) return

        setIsLoading(true)
        setError(null)
        setSearchTerm('')

        try {
            const { regcode, companycode } = getSelectedConfig()

            const [coverageResponse, mappingResponse] = await Promise.all([
                apiClient.post(
                    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_MASTER,
                    {
                        lob: coverageGroup.lineOfBusiness,
                        companycode,
                        regcode,
                    }
                ),
                apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                    {
                        coveragegroupcode: coverageGroup.coverageGroupCode,
                        regcode,
                        companycode,
                    }
                ),
            ])

            // Build coverage name map from master (code -> name)
            const coverageNameMap = new Map<string, string>()
            const uniqueCoverages = new Map<
                string,
                { coverageCode: string; coverageName: string }
            >()
            if (coverageResponse.data?.statusCode === 200) {
                const coverageData = coverageResponse.data.response || []
                coverageData.forEach((item: Record<string, unknown>) => {
                    const code = item.coveragecode as string
                    const name =
                        (item.coveragename as string) ||
                        (item.coveragedescription as string) ||
                        code
                    if (code) {
                        coverageNameMap.set(code.toUpperCase(), name)
                        if (!uniqueCoverages.has(code)) {
                            uniqueCoverages.set(code, {
                                coverageCode: code,
                                coverageName: name,
                            })
                        }
                    }
                })
            }

            // Build map of existing mappings
            const mappedMap = new Map<string, CoverageGroupMapping>()
            if (mappingResponse.data?.statusCode === 200) {
                const mappingData = mappingResponse.data.response || []
                mappingData.forEach((item: CoverageGroupMapping) => {
                    mappedMap.set(item.coveragecode, item)
                })
            }

            // Merge: included rows first (mapped), then excluded (unmapped)
            const rows: CoverageRow[] = []

            // Helper to get coverage name from master data
            const getCoverageName = (code: string): string => {
                return (
                    coverageNameMap.get(code.toUpperCase()) ||
                    uniqueCoverages.get(code)?.coverageName ||
                    code
                )
            }

            // Add mapped coverages (included = true)
            mappedMap.forEach((mapping, code) => {
                rows.push({
                    coverageCode: code,
                    // Always prefer coverage name from master data
                    coverageName: getCoverageName(code),
                    isIncluded: true,
                    siInclusion: mapping.siinclusion || 'INCL',
                    pmlPercentage:
                        mapping.pmlpercentage !== undefined &&
                        mapping.pmlpercentage !== null
                            ? mapping.pmlpercentage * 100
                            : 100,
                    originallyMapped: true,
                })
            })

            // Add unmapped coverages from master (included = false)
            uniqueCoverages.forEach((cov, code) => {
                if (!mappedMap.has(code)) {
                    rows.push({
                        coverageCode: code,
                        coverageName: getCoverageName(code),
                        isIncluded: false,
                        siInclusion: 'INCL',
                        pmlPercentage: 100,
                        originallyMapped: false,
                    })
                }
            })

            setAllCoverages(rows)
        } catch {
            setError(t('common.error.load', 'Failed to load data'))
        } finally {
            setIsLoading(false)
        }
    }

    // Toggle inclusion of a single coverage
    const toggleInclusion = (code: string) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === code
                    ? { ...c, isIncluded: !c.isIncluded }
                    : c
            )
        )
    }

    // Update SI Inclusion or PML % for a coverage
    const updateCoverageField = (
        code: string,
        field: 'siInclusion' | 'pmlPercentage',
        value: 'INCL' | 'EXCL' | number
    ) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === code ? { ...c, [field]: value } : c
            )
        )
    }

    // Bulk: include all visible coverages
    const handleIncludeAll = () => {
        setAllCoverages((prev) => prev.map((c) => ({ ...c, isIncluded: true })))
    }

    // Bulk: exclude all coverages
    const handleExcludeAll = () => {
        setAllCoverages((prev) =>
            prev.map((c) => ({ ...c, isIncluded: false }))
        )
    }

    // Save mappings
    const handleSave = async () => {
        if (!coverageGroup) return

        setIsSubmitting(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            const includedCoverages = allCoverages.filter((c) => c.isIncluded)
            const currentIncludedCodes = new Set(
                includedCoverages.map((c) => c.coverageCode)
            )

            // Identify removed coverages (originally mapped but now excluded)
            const removedCodes = allCoverages
                .filter(
                    (c) =>
                        c.originallyMapped &&
                        !currentIncludedCodes.has(c.coverageCode)
                )
                .map((c) => c.coverageCode)

            // Delete removed mappings
            if (removedCodes.length > 0) {
                await Promise.all(
                    removedCodes.map((coveragecode) =>
                        apiClient.post(
                            API_ENDPOINTS.REINSURANCE
                                .DELETE_RI_COVERAGE_GROUP_MAPPING,
                            {
                                coveragegroupcode:
                                    coverageGroup.coverageGroupCode,
                                coveragecode,
                                regcode,
                                companycode,
                            }
                        )
                    )
                )
            }

            // Save current included mappings
            const mappings = includedCoverages.map((coverage) => ({
                coveragegroupcode: coverageGroup.coverageGroupCode,
                coveragecode: coverage.coverageCode,
                siinclusion: coverage.siInclusion,
                pmlpercentage: coverage.pmlPercentage / 100,
            }))

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_RI_COVERAGE_GROUP_MAPPING,
                {
                    coveragegroupcode: coverageGroup.coverageGroupCode,
                    mappings,
                    regcode,
                    companycode,
                }
            )

            if (response.data?.statusCode === 200) {
                onSuccess?.()
                onClose()
            } else {
                throw new Error(
                    response.data?.message || 'Failed to save mappings'
                )
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : t('common.error.save', 'Failed to save')
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    // Filter and sort: included first, then by name
    const filteredCoverages = allCoverages.filter(
        (c) =>
            c.coverageName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.coverageCode.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const sortedCoverages = [...filteredCoverages].sort((a, b) => {
        if (a.isIncluded !== b.isIncluded) return a.isIncluded ? -1 : 1
        return a.coverageName.localeCompare(b.coverageName)
    })

    const includedCount = allCoverages.filter((c) => c.isIncluded).length
    const totalCount = allCoverages.length

    if (!coverageGroup) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.pages.riCoverageGroup.mappingModal.title',
                'Map Coverages to Coverage Group'
            )}
            icon={<Shield className="w-5 h-5" />}
            size="full"
            className="max-w-4xl"
        >
            <div className="space-y-4">
                {/* Coverage Group Info + Stats */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="text-sm">
                        <span className="font-medium text-slate-900 dark:text-white">
                            {coverageGroup.coverageGroupName}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2 font-mono text-xs">
                            ({coverageGroup.coverageGroupCode})
                        </span>
                    </div>
                    <span
                        className={clsx(
                            'px-2.5 py-1 rounded-full text-xs font-medium',
                            includedCount > 0
                                ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        )}
                    >
                        {includedCount} / {totalCount}{' '}
                        {t(
                            'reinsurance.pages.riCoverageGroup.mappingModal.coveragesMapped',
                            'mapped'
                        )}
                    </span>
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
                    <>
                        {/* Search + Bulk Actions */}
                        <div className="flex items-center gap-3">
                            <div className="relative flex-1">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    placeholder={t(
                                        'common.search',
                                        'Search coverages...'
                                    )}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                />
                            </div>
                            <button
                                onClick={handleIncludeAll}
                                className="px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors whitespace-nowrap"
                            >
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingModal.includeAll',
                                    'Include All'
                                )}
                            </button>
                            <button
                                onClick={handleExcludeAll}
                                className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                            >
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingModal.excludeAll',
                                    'Exclude All'
                                )}
                            </button>
                        </div>

                        {/* Coverage Table */}
                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            {/* Table Header */}
                            <div className="grid grid-cols-[2rem_1fr_5rem_9rem_6.5rem] gap-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                <div>#</div>
                                <div>
                                    {t(
                                        'reinsurance.pages.riCoverageGroup.mappingModal.coverage',
                                        'Coverage Name (Code)'
                                    )}
                                </div>
                                <div className="text-center">
                                    {t(
                                        'reinsurance.pages.riCoverageGroup.mappingModal.include',
                                        'Include'
                                    )}
                                </div>
                                <div>
                                    {t(
                                        'reinsurance.pages.riCoverageGroup.mappingModal.siInclusion',
                                        'SI Inclusion'
                                    )}
                                </div>
                                <div>
                                    {t(
                                        'reinsurance.pages.riCoverageGroup.mappingModal.pmlPercentage',
                                        'PML %'
                                    )}
                                </div>
                            </div>

                            {/* Table Body */}
                            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                {sortedCoverages.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'reinsurance.pages.riCoverageGroup.mappingModal.noCoverages',
                                            'No coverages found'
                                        )}
                                    </div>
                                ) : (
                                    sortedCoverages.map((coverage, index) => (
                                        <div
                                            key={coverage.coverageCode}
                                            className={clsx(
                                                'grid grid-cols-[2rem_1fr_5rem_9rem_6.5rem] gap-3 px-4 py-3 items-center transition-colors',
                                                coverage.isIncluded
                                                    ? 'bg-emerald-50/50 dark:bg-emerald-900/10 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                            )}
                                        >
                                            {/* Row Number */}
                                            <div className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                                                {index + 1}
                                            </div>

                                            {/* Coverage Name + Code */}
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Shield
                                                    className={clsx(
                                                        'w-4 h-4 shrink-0',
                                                        coverage.isIncluded
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-slate-400 dark:text-slate-500'
                                                    )}
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                        {coverage.coverageName}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                        {coverage.coverageCode}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Toggle Switch */}
                                            <div className="flex justify-center">
                                                <button
                                                    role="switch"
                                                    aria-checked={
                                                        coverage.isIncluded
                                                    }
                                                    onClick={() =>
                                                        toggleInclusion(
                                                            coverage.coverageCode
                                                        )
                                                    }
                                                    className={clsx(
                                                        'relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1',
                                                        coverage.isIncluded
                                                            ? 'bg-emerald-600'
                                                            : 'bg-slate-300 dark:bg-slate-600'
                                                    )}
                                                >
                                                    <span
                                                        className={clsx(
                                                            'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
                                                            coverage.isIncluded
                                                                ? 'translate-x-4'
                                                                : 'translate-x-1'
                                                        )}
                                                    />
                                                </button>
                                            </div>

                                            {/* SI Inclusion */}
                                            <div>
                                                {coverage.isIncluded ? (
                                                    <select
                                                        value={
                                                            coverage.siInclusion
                                                        }
                                                        onChange={(e) =>
                                                            updateCoverageField(
                                                                coverage.coverageCode,
                                                                'siInclusion',
                                                                e.target
                                                                    .value as
                                                                    | 'INCL'
                                                                    | 'EXCL'
                                                            )
                                                        }
                                                        className="w-full px-2 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                                                    >
                                                        <option value="INCL">
                                                            {t(
                                                                'reinsurance.pages.riCoverageGroup.mappingModal.included',
                                                                'Included'
                                                            )}
                                                        </option>
                                                        <option value="EXCL">
                                                            {t(
                                                                'reinsurance.pages.riCoverageGroup.mappingModal.excluded',
                                                                'Excluded'
                                                            )}
                                                        </option>
                                                    </select>
                                                ) : (
                                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                                        —
                                                    </span>
                                                )}
                                            </div>

                                            {/* PML % */}
                                            <div>
                                                {coverage.isIncluded ? (
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="100"
                                                            step="0.01"
                                                            value={
                                                                coverage.pmlPercentage
                                                            }
                                                            onChange={(e) =>
                                                                updateCoverageField(
                                                                    coverage.coverageCode,
                                                                    'pmlPercentage',
                                                                    Math.min(
                                                                        100,
                                                                        Math.max(
                                                                            0,
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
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
                                                ) : (
                                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                                        —
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </>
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
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={isSubmitting || isLoading}
                    loading={isSubmitting}
                    icon={<Save />}
                >
                    {t('common.save', 'Save')}
                </Button>
            </div>
        </Modal>
    )
}

export default ProductCoverMappingModal
