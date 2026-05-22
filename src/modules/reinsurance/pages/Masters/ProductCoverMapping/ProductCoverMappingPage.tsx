/**
 * ProductCoverMappingPage — Coverage group selection for a product.
 *
 * Shows all RI Coverage Groups (filtered by LOB), lets user pick which groups
 * apply to this product, displays per-group mapped-count, and navigates to
 * ProductCoverDetailPage when "Map Coverages" is clicked.
 */
import { useState, useEffect, useCallback } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import {
    ArrowLeft,
    Package,
    GitBranch,
    AlertTriangle,
    Layers,
    ChevronRight,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { SectionLoader } from '@/components/ui'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useGoBack } from '@/hooks'
import type { RiProduct } from '@/types/reinsurance'
import { productRiCoverageGroupService } from '@/services/reinsurance'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryClient'
import { clsx } from 'clsx'
import { MultiSelectChipsDropdown } from './Components/MultiSelectChipsDropdown'

// ============================================================================
// Types
// ============================================================================

interface GroupOption {
    code: string
    name: string
    lob: string
}

interface MappingRecord {
    coveragecode: string
    coveragegroupcode?: string
    coveragename?: string
}

// ============================================================================
// Component
// ============================================================================

export function ProductCoverMappingPage() {
    const { productid } = useParams<{ productid: string }>()
    const location = useLocation()
    const navigate = useNavigate()
    const goBack = useGoBack('/reinsurance/masters/product-cover-mapping')
    const { t } = useTranslation()

    const stateProduct =
        (location.state as { product?: RiProduct } | null)?.product ?? null

    const queryClient = useQueryClient()
    const [recoveredProduct, setRecoveredProduct] = useState<RiProduct | null>(
        null
    )
    const [isRecovering, setIsRecovering] = useState(false)

    useEffect(() => {
        if (stateProduct || !productid) return

        // Try React Query cache first (populated if user came from list page)
        const cached = queryClient.getQueryData<RiProduct[]>(
            queryKeys.reinsurance.productRiGroupMapping.all
        )
        if (cached) {
            const found = cached.find(
                (p) => p.productCode === productid || p.productid === productid
            )
            if (found) {
                setRecoveredProduct(found)
                return
            }
        }

        // Fall back to fetching from API
        setIsRecovering(true)
        const { companycode } = getSelectedConfig()
        apiClient
            .post(API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST, {
                companycode,
            })
            .then((res) => {
                if (res.data?.statusCode === 200 && res.data?.response) {
                    const list = Array.isArray(res.data.response)
                        ? res.data.response
                        : [res.data.response]
                    const raw = list.find(
                        (p: Record<string, unknown>) =>
                            String(p.productid) === productid
                    )
                    if (raw) {
                        setRecoveredProduct({
                            id: String(raw.productid),
                            productCode: String(raw.productid),
                            productName: raw.productname as string,
                            productShortName:
                                (raw.shortform as string) ||
                                (raw.productname as string),
                            lobId: raw.lob as string,
                            lobName: raw.lob as string,
                            departmentId: (raw.sublob as string) || '',
                            departmentName: (raw.sublob as string) || '',
                            policyType: raw.prodtype as string,
                            isPolicyCessionRequired: false,
                            isClaimCessionRequired: false,
                            isActive: raw.status === 'ACTV',
                            createdAt: '',
                            createdBy: '',
                            updatedAt: '',
                            updatedBy: '',
                            groupCode: '',
                            groupName: '',
                            lob: raw.lob as string,
                            productid: String(raw.productid),
                            productname: raw.productname as string,
                            shortform: (raw.shortform as string) || '',
                        })
                    }
                }
            })
            .catch(() => {})
            .finally(() => setIsRecovering(false))
    }, [productid, stateProduct])

    const product = stateProduct ?? recoveredProduct

    const { overrideCurrentTitle } = useNavigationBreadcrumb()

    useEffect(() => {
        overrideCurrentTitle('Coverage Group')
    }, [])

    const [availableGroups, setAvailableGroups] = useState<GroupOption[]>([])
    const [selectedGroupCodes, setSelectedGroupCodes] = useState<string[]>([])
    const [mappedCountPerGroup, setMappedCountPerGroup] = useState<
        Map<string, number>
    >(new Map())
    const [unmappedCovers, setUnmappedCovers] = useState<
        Array<{ code: string; name: string }>
    >([])
    const [isLoadingGroups, setIsLoadingGroups] = useState(false)

    useEffect(() => {
        if (product) loadInitialData()
    }, [productid, product?.productCode])

    const loadInitialData = useCallback(async () => {
        if (!product) return
        setIsLoadingGroups(true)

        try {
            const { regcode, companycode } = getSelectedConfig()
            const productLob = product.lobId || product.lob

            const [groupsResponse, existingMappings, coversResponse] =
                await Promise.all([
                    apiClient.post(
                        API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP,
                        {
                            companycode,
                            regcode,
                        }
                    ),
                    productRiCoverageGroupService
                        .getByProduct(product.productid)
                        .catch(() => []),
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
                            lob: productLob,
                        }
                    ),
                ])

            // Build available groups list (filtered by LOB)
            const groups: GroupOption[] = []
            if (
                groupsResponse.data?.statusCode === 200 &&
                groupsResponse.data?.response
            ) {
                const raw = Array.isArray(groupsResponse.data.response)
                    ? groupsResponse.data.response
                    : [groupsResponse.data.response]
                raw.filter(
                    (g: Record<string, unknown>) => g.lob === productLob
                ).forEach((g: Record<string, unknown>) => {
                    groups.push({
                        code: g.coveragegroupcode as string,
                        name:
                            (g.coveragegroupname as string) ||
                            (g.coveragegroupcode as string),
                        lob: (g.lob as string) || '',
                    })
                })
            }
            setAvailableGroups(groups)

            // Process existing mappings → auto-select groups + build count map
            const mappings = Array.isArray(existingMappings)
                ? (existingMappings as MappingRecord[])
                : []
            const countMap = new Map<string, number>()
            const autoSelected = new Set<string>()
            mappings.forEach((m) => {
                const gc = m.coveragegroupcode || ''
                if (gc) {
                    countMap.set(gc, (countMap.get(gc) || 0) + 1)
                    autoSelected.add(gc)
                }
            })
            setMappedCountPerGroup(countMap)
            setSelectedGroupCodes(Array.from(autoSelected))

            // Compute unmapped coverages (not in any group)
            const mappedCodes = new Set(
                mappings.map((m) => (m.coveragecode || '').toLowerCase())
            )
            if (
                coversResponse.data?.statusCode === 200 &&
                coversResponse.data?.response
            ) {
                const raw = Array.isArray(coversResponse.data.response)
                    ? coversResponse.data.response
                    : [coversResponse.data.response]
                const seen = new Map<string, { code: string; name: string }>()
                raw.forEach((c: Record<string, unknown>) => {
                    const code = (c.coveragecode as string) || ''
                    if (
                        code &&
                        !seen.has(code) &&
                        !mappedCodes.has(code.toLowerCase())
                    ) {
                        seen.set(code, {
                            code,
                            name: (c.coveragename as string) || code,
                        })
                    }
                })
                setUnmappedCovers(Array.from(seen.values()))
            }
        } catch {
            // silently fail — main content still shows
        } finally {
            setIsLoadingGroups(false)
        }
    }, [product, productid])

    const handleMapCoverages = (group: GroupOption) => {
        if (!product) return
        navigate(
            `/reinsurance/masters/product-cover-mapping/${productid}/${group.code}/mapping`,
            {
                state: {
                    product,
                    coverageGroup: { code: group.code, name: group.name },
                },
            }
        )
    }

    // ── Dropdown options ──
    const dropdownOptions = availableGroups.map((g) => ({
        value: g.code,
        label: `${g.name} (${g.code})`,
    }))

    // ── Selected groups to display in table ──
    const selectedGroups = selectedGroupCodes
        .map((code) => availableGroups.find((g) => g.code === code))
        .filter((g): g is GroupOption => !!g)

    // ── No state guard ──
    if (!product) {
        if (isRecovering) return <SectionLoader size="lg" />
        return (
            <div className="p-6 flex items-center justify-center min-h-64">
                <div className="text-center space-y-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.productCoverMapping.page.noData',
                            'Product data not found. Please navigate from the product list.'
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
                            {product.productName || product.productname}
                            <span className="ml-2 text-sm font-normal text-slate-400 dark:text-slate-500 font-mono">
                                {product.productCode || product.productid}
                            </span>
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('reinsurance.tables.headers.lob', 'LOB')}:{' '}
                            {product.lobName} •{' '}
                            {t(
                                'reinsurance.pages.productCoverMapping.page.subtitle',
                                'Map RI Coverage Groups and their coverages'
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Coverage Group Selection ── */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <h2 className="text-sm font-semibold text-slate-800 dark:text-white">
                        {t(
                            'reinsurance.pages.productRiGroupMapping.riCoverageGroups',
                            'RI Coverage Groups'
                        )}
                    </h2>
                    {selectedGroups.length > 0 && (
                        <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                            {selectedGroups.length}
                        </span>
                    )}
                </div>

                <div className="p-3 space-y-3">
                    {/* Unmapped coverages warning */}
                    {unmappedCovers.length > 0 && (
                        <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <div className="flex-1">
                                <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 mb-1">
                                    {t(
                                        'reinsurance.pages.productRiGroupMapping.unmappedWarning',
                                        'Unmapped Coverages Detected'
                                    )}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {unmappedCovers.map((c) => (
                                        <span
                                            key={c.code}
                                            className="px-2 py-0.5 text-xs bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 rounded"
                                        >
                                            {c.name} ({c.code})
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Multi-select dropdown */}
                    {isLoadingGroups ? (
                        <SectionLoader size="sm" />
                    ) : (
                        <>
                            <MultiSelectChipsDropdown
                                value={selectedGroupCodes}
                                onChange={setSelectedGroupCodes}
                                options={dropdownOptions}
                                placeholder={t(
                                    'reinsurance.pages.productRiGroupMapping.selectGroupsHint',
                                    'Select coverage groups...'
                                )}
                                maxVisibleChips={4}
                            />

                            {/* Selected groups table */}
                            {selectedGroups.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-5 text-center text-slate-400 dark:text-slate-500">
                                    <Layers className="w-6 h-6 mb-1.5" />
                                    <span className="text-sm">
                                        {t(
                                            'reinsurance.pages.productRiGroupMapping.noGroupsSelected',
                                            'Select coverage groups from the dropdown above'
                                        )}
                                    </span>
                                </div>
                            ) : (
                                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                    {/* Table header */}
                                    <div className="grid grid-cols-[1fr_7rem_8rem] gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                        <div>
                                            {t(
                                                'reinsurance.pages.productRiGroupMapping.coverageGroup',
                                                'Coverage Group'
                                            )}
                                        </div>
                                        <div className="text-center">
                                            {t(
                                                'reinsurance.common.mapped',
                                                'Mapped'
                                            )}
                                        </div>
                                        <div className="text-center">
                                            {t('common.actions', 'Actions')}
                                        </div>
                                    </div>

                                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {selectedGroups.map((group) => {
                                            const count =
                                                mappedCountPerGroup.get(
                                                    group.code
                                                ) ?? 0
                                            return (
                                                <div
                                                    key={group.code}
                                                    className="grid grid-cols-[1fr_7rem_8rem] gap-2 px-3 py-2 items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                            {group.name}
                                                        </div>
                                                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                            {group.code}
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-center">
                                                        <span
                                                            className={clsx(
                                                                'px-2 py-0.5 rounded-full text-xs font-medium',
                                                                count > 0
                                                                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                                            )}
                                                        >
                                                            {count}
                                                        </span>
                                                    </div>

                                                    <div className="flex justify-center">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleMapCoverages(
                                                                    group
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/40"
                                                        >
                                                            <GitBranch className="w-3 h-3" />
                                                            {t(
                                                                'reinsurance.pages.productRiGroupMapping.mapping',
                                                                'Map Coverages'
                                                            )}
                                                            <ChevronRight className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
