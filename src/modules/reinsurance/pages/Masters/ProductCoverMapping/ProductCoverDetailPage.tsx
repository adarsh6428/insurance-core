/**
 * ProductCoverDetailPage - Full page for mapping coverages to a Coverage Group for a product
 *
 * Layout:
 *  - Page header with back button, group/product info, stats, Save/Cancel
 *  - Top card: search + available (unmapped) coverages → click Include to add
 *  - Bottom card: mapped coverages table with SI Inclusion, PML %, Remove button
 */
import { useState, useEffect } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, Plus, X, Save, Shield, Search, Package } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { Button, SectionLoader } from '@/components/ui'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useGoBack } from '@/hooks'
import type { RiProduct } from '@/types/reinsurance'
import { productRiCoverageGroupService } from '@/services/reinsurance'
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

interface MappingRecord {
    coveragecode: string
    coveragename?: string
    siinclusion?: string
    pmlpercentage?: number
}

interface PageState {
    product?: RiProduct
    coverageGroup?: { code: string; name: string }
}

// ============================================================================
// Component
// ============================================================================

export function ProductCoverDetailPage() {
    const { productid, groupcode } = useParams<{
        productid: string
        groupcode: string
    }>()
    const location = useLocation()
    const goBack = useGoBack('/reinsurance/masters/product-cover-mapping')
    const { t } = useTranslation()

    const state = (location.state as PageState | null) ?? {}
    const product = state.product ?? null
    const coverageGroup = state.coverageGroup ?? null

    const { overrideCurrentTitle } = useNavigationBreadcrumb()

    useEffect(() => {
        overrideCurrentTitle('Cover Mapping')
    }, [])

    const [allCoverages, setAllCoverages] = useState<CoverageRow[]>([])
    const [searchTerm, setSearchTerm] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (productid && groupcode && product && coverageGroup) {
            loadData()
        }
    }, [productid, groupcode])

    const loadData = async () => {
        if (!product || !coverageGroup) return

        setIsLoading(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            const [
                coverageResponse,
                allProductMappings,
                currentGroupMappingResponse,
            ] = await Promise.all([
                // All coverages for this product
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
                        sublob: product.departmentId,
                    }
                ),
                // ALL mappings for this product across all coverage groups
                productRiCoverageGroupService
                    .getByProduct(product.productid)
                    .catch(() => []),
                // Mappings for the current coverage group only
                apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                    {
                        coveragegroupcode: coverageGroup.code,
                        regcode,
                        companycode,
                    }
                ),
            ])

            // Name map from product config (GetProductCoverageMap) — lowercase-keyed for case-insensitive matching
            const nameMap = new Map<
                string,
                { coverageCode: string; coverageName: string }
            >()
            if (
                coverageResponse.data?.statusCode === 200 &&
                coverageResponse.data?.response
            ) {
                const coverageData = Array.isArray(
                    coverageResponse.data.response
                )
                    ? coverageResponse.data.response
                    : [coverageResponse.data.response]

                coverageData.forEach((item: Record<string, unknown>) => {
                    const code = (item.coveragecode as string) || ''
                    const key = code.toLowerCase()
                    if (code && !nameMap.has(key)) {
                        nameMap.set(key, {
                            coverageCode: code,
                            coverageName: (item.coveragename as string) || code,
                        })
                    }
                })
            }

            // Mappings for current group — lowercase-keyed for case-insensitive matching
            const mappedMap = new Map<string, MappingRecord>()
            if (
                currentGroupMappingResponse.data?.statusCode === 200 &&
                currentGroupMappingResponse.data?.response
            ) {
                const mappingData = Array.isArray(
                    currentGroupMappingResponse.data.response
                )
                    ? currentGroupMappingResponse.data.response
                    : [currentGroupMappingResponse.data.response]

                mappingData.forEach((item: MappingRecord) => {
                    if (item.coveragecode)
                        mappedMap.set(item.coveragecode.toLowerCase(), item)
                })
            }

            // All coverage codes mapped to ANY group — lowercase for case-insensitive matching
            const allMappedCodes = new Set<string>()
            if (Array.isArray(allProductMappings)) {
                allProductMappings.forEach((item: Record<string, unknown>) => {
                    const code = item.coveragecode as string
                    if (code) allMappedCodes.add(code.toLowerCase())
                })
            }

            // Build rows: included first (from current group), then available (not in any group)
            const rows: CoverageRow[] = []

            mappedMap.forEach((mapping, key) => {
                const base = nameMap.get(key)
                rows.push({
                    coverageCode: base?.coverageCode || mapping.coveragecode,
                    coverageName: base?.coverageName || mapping.coveragecode,
                    isIncluded: true,
                    siInclusion:
                        (mapping.siinclusion as 'INCL' | 'EXCL') || 'INCL',
                    pmlPercentage:
                        mapping.pmlpercentage !== undefined &&
                        mapping.pmlpercentage !== null
                            ? mapping.pmlpercentage * 100
                            : 100,
                    originallyMapped: true,
                })
            })

            nameMap.forEach((cov, key) => {
                // Available = in product but NOT mapped to any group (or only to current group)
                if (!allMappedCodes.has(key) || mappedMap.has(key)) {
                    if (!mappedMap.has(key)) {
                        rows.push({
                            coverageCode: cov.coverageCode,
                            coverageName: cov.coverageName,
                            isIncluded: false,
                            siInclusion: 'INCL',
                            pmlPercentage: 100,
                            originallyMapped: false,
                        })
                    }
                }
            })

            setAllCoverages(rows)
        } catch {
            setError(t('common.error.load', 'Failed to load data'))
        } finally {
            setIsLoading(false)
        }
    }

    const includeCoverage = (coverageCode: string) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode ? { ...c, isIncluded: true } : c
            )
        )
    }

    const removeCoverage = (coverageCode: string) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode
                    ? { ...c, isIncluded: false }
                    : c
            )
        )
    }

    const updateMappedField = (
        coverageCode: string,
        field: 'siInclusion' | 'pmlPercentage',
        value: 'INCL' | 'EXCL' | number
    ) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode ? { ...c, [field]: value } : c
            )
        )
    }

    const handleSave = async () => {
        if (!product || !coverageGroup) return

        setIsSubmitting(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            const includedCoverages = allCoverages.filter((c) => c.isIncluded)
            const currentIncludedCodes = new Set(
                includedCoverages.map((c) => c.coverageCode)
            )

            // Delete removed mappings
            const removedCodes = allCoverages
                .filter(
                    (c) =>
                        c.originallyMapped &&
                        !currentIncludedCodes.has(c.coverageCode)
                )
                .map((c) => c.coverageCode)

            if (removedCodes.length > 0) {
                await Promise.all(
                    removedCodes.map((coveragecode) =>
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
                )
            }

            // Save current mappings
            const mappings = includedCoverages.map((coverage) => ({
                coveragegroupcode: coverageGroup.code,
                coveragecode: coverage.coverageCode,
                siinclusion: coverage.siInclusion,
                pmlpercentage: coverage.pmlPercentage / 100,
            }))

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_PRODUCT_COVERAGE_GROUP_MAPPING,
                {
                    productid: product.productid,
                    coveragegroupcode: coverageGroup.code,
                    mappings,
                    regcode,
                    companycode,
                }
            )

            if (response.data?.statusCode === 200) {
                goBack()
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

    // Available = not included, filtered by search, sorted alpha
    const availableCoverages = allCoverages
        .filter((c) => !c.isIncluded)
        .filter(
            (c) =>
                c.coverageName
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                c.coverageCode.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => a.coverageName.localeCompare(b.coverageName))

    const mappedCoverages = allCoverages.filter((c) => c.isIncluded)

    // No state — likely direct URL access
    if (!product || !coverageGroup) {
        return (
            <div className="p-6 flex items-center justify-center min-h-64">
                <div className="text-center space-y-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.productCoverMapping.detailPage.noData',
                            'Coverage data not found. Please navigate from the product list.'
                        )}
                    </p>
                    <button
                        onClick={goBack}
                        className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 mx-auto"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('common.goBack', 'Go back')}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="p-4 sm:p-6 space-y-3">
            {/* ── Page Header ── */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <button
                        onClick={goBack}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
                        title={t('common.back', 'Back')}
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-violet-100 dark:bg-violet-900/30 rounded-lg shrink-0">
                            <Package className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                        </div>
                        <div>
                            <h1 className="text-base font-semibold text-gray-900 dark:text-white leading-tight">
                                {t(
                                    'reinsurance.pages.productCoverMapping.detailPage.title',
                                    'Map Coverages'
                                )}
                                <span className="ml-2 text-sm font-normal text-slate-400 dark:text-slate-500 font-mono">
                                    {coverageGroup.code}
                                </span>
                            </h1>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-slate-600 dark:text-slate-400">
                                    {coverageGroup.name}
                                </span>
                                <span className="text-slate-300 dark:text-slate-600">
                                    •
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'reinsurance.tables.headers.product',
                                        'Product'
                                    )}
                                    :{' '}
                                    {product.productName || product.productname}
                                </span>
                                <span
                                    className={clsx(
                                        'px-2 py-0.5 rounded-full text-xs font-medium',
                                        mappedCoverages.length > 0
                                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {mappedCoverages.length} /{' '}
                                    {allCoverages.length}{' '}
                                    {t(
                                        'reinsurance.pages.riCoverageGroup.mappingModal.coveragesMapped',
                                        'mapped'
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        variant="outline"
                        onClick={goBack}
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
                        {t('common.save', 'Save Mappings')}
                    </Button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                    {error}
                </div>
            )}

            {isLoading ? (
                <SectionLoader size="lg" />
            ) : (
                <div className="space-y-3">
                    {/* ── Available Coverages ── */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                        {/* Card Header */}
                        <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 flex-wrap">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.available',
                                    'Available Coverages'
                                )}
                                <span className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-xs font-normal">
                                    {availableCoverages.length}
                                </span>
                            </h2>
                            {/* Search */}
                            <div className="relative w-64">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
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
                                    className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                />
                            </div>
                        </div>

                        {/* Available list */}
                        <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                            {availableCoverages.length === 0 ? (
                                <div className="p-5 text-center text-sm text-slate-500 dark:text-slate-400">
                                    {searchTerm
                                        ? t(
                                              'reinsurance.pages.riCoverageGroup.mappingPage.noResults',
                                              'No coverages match your search'
                                          )
                                        : t(
                                              'reinsurance.pages.productCoverMapping.detailPage.allMapped',
                                              'All available coverages are already mapped'
                                          )}
                                </div>
                            ) : (
                                availableCoverages.map((coverage) => (
                                    <div
                                        key={coverage.coverageCode}
                                        className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <Shield className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-slate-800 dark:text-white truncate">
                                                {coverage.coverageName}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                {coverage.coverageCode}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() =>
                                                includeCoverage(
                                                    coverage.coverageCode
                                                )
                                            }
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors shrink-0"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            {t(
                                                'reinsurance.pages.riCoverageGroup.mappingPage.include',
                                                'Include'
                                            )}
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* ── Mapped Coverages ── */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                        {/* Card Header */}
                        <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-100 dark:border-emerald-800/50">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.mapped',
                                    'Mapped Coverages'
                                )}
                                <span
                                    className={clsx(
                                        'px-1.5 py-0.5 rounded text-xs font-normal',
                                        mappedCoverages.length > 0
                                            ? 'bg-emerald-200 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                    )}
                                >
                                    {mappedCoverages.length}
                                </span>
                            </h2>
                        </div>

                        {mappedCoverages.length === 0 ? (
                            <div className="p-5 text-center text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.noMapped',
                                    'No coverages mapped yet — include coverages from the list above.'
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Table Header */}
                                <div className="grid grid-cols-[2rem_1fr_10rem_8rem_2.5rem] gap-3 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                    <div>#</div>
                                    <div>
                                        {t(
                                            'reinsurance.pages.riCoverageGroup.mappingModal.coverage',
                                            'Coverage'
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
                                    <div />
                                </div>

                                {/* Table Rows */}
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {mappedCoverages.map((coverage, index) => (
                                        <div
                                            key={coverage.coverageCode}
                                            className="grid grid-cols-[2rem_1fr_10rem_8rem_2.5rem] gap-3 px-3 py-2 items-center hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10 transition-colors"
                                        >
                                            {/* Row number */}
                                            <div className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                                                {index + 1}
                                            </div>

                                            {/* Coverage name + code */}
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Shield className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                        {coverage.coverageName}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                        {coverage.coverageCode}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* SI Inclusion */}
                                            <div>
                                                <select
                                                    value={coverage.siInclusion}
                                                    onChange={(e) =>
                                                        updateMappedField(
                                                            coverage.coverageCode,
                                                            'siInclusion',
                                                            e.target.value as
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
                                            </div>

                                            {/* PML % */}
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
                                                        updateMappedField(
                                                            coverage.coverageCode,
                                                            'pmlPercentage',
                                                            Math.min(
                                                                100,
                                                                Math.max(
                                                                    0,
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    ) || 0
                                                                )
                                                            )
                                                        )
                                                    }
                                                    className="w-full px-2 py-1.5 pr-6 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                                                />
                                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 dark:text-slate-500 pointer-events-none">
                                                    %
                                                </span>
                                            </div>

                                            {/* Remove */}
                                            <div>
                                                <button
                                                    onClick={() =>
                                                        removeCoverage(
                                                            coverage.coverageCode
                                                        )
                                                    }
                                                    className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                                    title={t(
                                                        'common.remove',
                                                        'Remove'
                                                    )}
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
