/**
 * Product Cession List Page
 * Shows cession groups filtered by a specific RI Product Group Code
 */
import { useMemo, useState, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useGoBack } from '@/hooks'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
    CheckCircle2,
    Database,
    Eye,
    FileText,
    GitBranch,
    GitMerge,
    Pencil,
    Trash2,
    XCircle,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { PATHS } from '@/routes/paths'
import { RiPageHeader, RiDataTable, type Column } from '../../shared'
import { DeleteConfirmModal } from '../CessionConfig/components/DeleteConfirmModal'
import type { IRIProductGroupMaster } from './Components/types'

// ─── Local types ─────────────────────────────────────────────────────────────

interface IRICessionGroupRaw {
    ricessiongroupid: number
    cessiongroupcode: string
    cessionname: string | null
    cessionbasis: string | null
    riproductgroupcode: string
    riprogramgroupcode: string
    ricessiongrouprule: string | null
    cessionvariation: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    hasadditionalprogramvariation: boolean
    metadata: string | null
    regcode: string
    companycode: string
}

interface CessionCondition {
    attribute: string
    comparer: string
    values: string
}

interface IProgramVariationMap {
    ricessionprogramgroupmapid: number
    ricessiongroupid: number
    riprogramgroup: string
    ricessionprogramrule: string | null
}

interface IParsedVariationRule {
    conjunction: string
    field: string
    operator: string
    value: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(dateStr: string | null): string | null {
    if (!dateStr) return null
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatDateRange(from: string | null, to: string | null): string {
    const f = formatDate(from)
    const t = formatDate(to)
    if (!f && !t) return '—'
    if (f && !t) return `${f} →`
    if (!f && t) return `→ ${t}`
    return `${f} – ${t}`
}

function parseProgramRules(ruleJson: string | null): IParsedVariationRule[] {
    if (!ruleJson) return []
    try {
        const parsed = JSON.parse(ruleJson) as {
            conditions?: Record<string, string>[]
        }
        const conditions = parsed.conditions
        if (!Array.isArray(conditions)) return []
        return conditions.map((c, i) => ({
            conjunction: i === 0 ? 'When' : 'And',
            field: c.attribute || '—',
            operator: c.comparer || '—',
            value: c.values || '—',
        }))
    } catch {
        return []
    }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function BasisBadge({ basis }: { basis: string | null }) {
    if (!basis) return <span className="text-xs text-gray-400">—</span>
    const upper = basis.toUpperCase()
    const config =
        upper === 'PRODUCT'
            ? {
                  label: 'Product',
                  cls: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
              }
            : upper === 'COVERAGEGROUPCODE'
              ? {
                    label: 'Coverage',
                    cls: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
                }
              : {
                    label: 'Custom',
                    cls: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
                }
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${config.cls}`}
        >
            {config.label}
        </span>
    )
}

function CessionRuleCell({ ruleJson }: { ruleJson: string | null }) {
    const [tooltipPos, setTooltipPos] = useState<{
        top: number
        left: number
    } | null>(null)
    const triggerRef = useRef<HTMLSpanElement>(null)

    if (!ruleJson)
        return (
            <span className="text-xs text-gray-400 dark:text-gray-500">NA</span>
        )

    let conditions: CessionCondition[] = []
    let logicalOperator: string | null = null
    try {
        const parsed = JSON.parse(ruleJson) as {
            conditions?: CessionCondition[]
            logicalOperator?: string
        }
        conditions = parsed.conditions || []
        logicalOperator = parsed.logicalOperator || null
    } catch {
        /* ignore */
    }

    if (conditions.length === 0)
        return (
            <span className="text-xs text-gray-400 dark:text-gray-500">NA</span>
        )

    return (
        <>
            <span
                ref={triggerRef}
                onMouseEnter={() => {
                    if (!triggerRef.current) return
                    const rect = triggerRef.current.getBoundingClientRect()
                    setTooltipPos({ top: rect.bottom + 4, left: rect.left })
                }}
                onMouseLeave={() => setTooltipPos(null)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 cursor-default"
            >
                <FileText className="w-3 h-3" />
                {conditions.length} Rule{conditions.length > 1 ? 's' : ''}
            </span>

            {tooltipPos &&
                createPortal(
                    <div
                        style={{
                            position: 'fixed',
                            top: tooltipPos.top,
                            left: tooltipPos.left,
                            zIndex: 99999,
                        }}
                        onMouseLeave={() => setTooltipPos(null)}
                    >
                        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl min-w-[360px]">
                            <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                                    Cession Rule Conditions
                                </span>
                                {logicalOperator && (
                                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                        {logicalOperator}
                                    </span>
                                )}
                            </div>
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-700/50">
                                        <th className="px-3 py-1.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Attribute
                                        </th>
                                        <th className="px-3 py-1.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Condition
                                        </th>
                                        <th className="px-3 py-1.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Value
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                    {conditions.map((c, i) => (
                                        <tr
                                            key={i}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                        >
                                            <td className="px-3 py-1.5 font-mono text-slate-700 dark:text-slate-300">
                                                {c.attribute || '—'}
                                            </td>
                                            <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                                                {c.comparer || '—'}
                                            </td>
                                            <td className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                                                {c.values || '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}

function ProgramGroupCell({
    item,
    programGroupNameMap,
    variationMaps,
}: {
    item: IRICessionGroupRaw
    programGroupNameMap: Record<string, string>
    variationMaps: IProgramVariationMap[] | undefined
}) {
    const [tooltipPos, setTooltipPos] = useState<{
        top: number
        left: number
    } | null>(null)
    const badgeRef = useRef<HTMLSpanElement>(null)

    const programName = item.riprogramgroupcode
        ? programGroupNameMap[item.riprogramgroupcode] ||
          item.riprogramgroupcode
        : item.hasadditionalprogramvariation
          ? ''
          : ''

    const totalRules = useMemo(() => {
        if (!variationMaps) return 0
        return variationMaps.reduce(
            (sum, m) => sum + parseProgramRules(m.ricessionprogramrule).length,
            0
        )
    }, [variationMaps])

    const handleMouseEnter = () => {
        if (!badgeRef.current || !variationMaps?.length) return
        const rect = badgeRef.current.getBoundingClientRect()
        setTooltipPos({ top: rect.bottom + 4, left: rect.left })
    }

    return (
        <div className="flex flex-col gap-1">
            <span className="text-sm text-gray-900 dark:text-white">
                {programName}
            </span>

            {item.hasadditionalprogramvariation && (
                <>
                    <span
                        ref={badgeRef}
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={() => setTooltipPos(null)}
                        className="inline-flex items-center gap-1 w-fit px-2 py-0.5 text-xs font-medium rounded bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 cursor-default"
                    >
                        <GitBranch className="w-3 h-3" />
                        {totalRules} Condition{totalRules !== 1 ? 's' : ''}
                    </span>

                    {tooltipPos &&
                        variationMaps &&
                        createPortal(
                            <div
                                style={{
                                    position: 'fixed',
                                    top: tooltipPos.top,
                                    left: tooltipPos.left,
                                    zIndex: 99999,
                                }}
                                onMouseLeave={() => setTooltipPos(null)}
                            >
                                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl min-w-[420px] max-h-[400px] overflow-y-auto">
                                    <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-800">
                                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                                            Program Variation Conditions
                                        </span>
                                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300">
                                            {variationMaps.length} Group
                                            {variationMaps.length !== 1
                                                ? 's'
                                                : ''}
                                        </span>
                                    </div>

                                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                                        {variationMaps.map((m, idx) => {
                                            const rules = parseProgramRules(
                                                m.ricessionprogramrule
                                            )
                                            return (
                                                <div
                                                    key={
                                                        m.ricessionprogramgroupmapid
                                                    }
                                                    className="px-3 py-2"
                                                >
                                                    <div className="flex items-center gap-2 mb-1.5">
                                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                            Group {idx + 1}
                                                        </span>
                                                        <span className="font-mono text-xs font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 px-1.5 py-0.5 rounded">
                                                            {m.riprogramgroup}
                                                        </span>
                                                        {programGroupNameMap[
                                                            m.riprogramgroup
                                                        ] && (
                                                            <span className="text-xs text-slate-600 dark:text-slate-400">
                                                                {
                                                                    programGroupNameMap[
                                                                        m
                                                                            .riprogramgroup
                                                                    ]
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                    {rules.length > 0 ? (
                                                        <table className="w-full text-xs">
                                                            <thead>
                                                                <tr className="bg-slate-50 dark:bg-slate-700/50">
                                                                    <th className="px-2 py-1 text-left font-medium text-slate-500 dark:text-slate-400 w-12">
                                                                        When
                                                                    </th>
                                                                    <th className="px-2 py-1 text-left font-medium text-slate-500 dark:text-slate-400">
                                                                        Attribute
                                                                    </th>
                                                                    <th className="px-2 py-1 text-left font-medium text-slate-500 dark:text-slate-400">
                                                                        Condition
                                                                    </th>
                                                                    <th className="px-2 py-1 text-left font-medium text-slate-500 dark:text-slate-400">
                                                                        Value
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                                                {rules.map(
                                                                    (r, i) => (
                                                                        <tr
                                                                            key={
                                                                                i
                                                                            }
                                                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                                                        >
                                                                            <td className="px-2 py-1 text-slate-400 dark:text-slate-500">
                                                                                {
                                                                                    r.conjunction
                                                                                }
                                                                            </td>
                                                                            <td className="px-2 py-1 font-mono text-slate-700 dark:text-slate-300">
                                                                                {
                                                                                    r.field
                                                                                }
                                                                            </td>
                                                                            <td className="px-2 py-1 text-slate-500 dark:text-slate-400">
                                                                                {
                                                                                    r.operator
                                                                                }
                                                                            </td>
                                                                            <td className="px-2 py-1 text-slate-700 dark:text-slate-300">
                                                                                {
                                                                                    r.value
                                                                                }
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    ) : (
                                                        <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                                                            No conditions
                                                        </p>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>,
                            document.body
                        )}
                </>
            )}
        </div>
    )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function ProductCessionListPage() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const goBack = useGoBack('/reinsurance/masters/ri-product-config')
    const { code } = useParams<{ code: string }>()
    const location = useLocation()
    const stateProductName =
        (location.state as { productName?: string } | null)?.productName ?? ''
    const productGroup =
        (location.state as { productGroup?: IRIProductGroupMaster } | null)
            ?.productGroup ?? null
    const stateLob = (location.state as { lob?: string } | null)?.lob ?? ''

    const { companycode, regcode } = getSelectedConfig()

    // Fetch product name from API if not available from navigation state (e.g. on refresh)
    const { data: fetchedProductName } = useQuery<string>({
        queryKey: ['ri', 'product-group-name', code],
        queryFn: async () => {
            const res = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MASTER,
                {
                    riproductgroupcode: code,
                    companycode,
                    regcode,
                }
            )
            const list =
                res.data?.statusCode === 200 && Array.isArray(res.data.response)
                    ? (res.data.response as { riproductgroupname: string }[])
                    : []
            return list[0]?.riproductgroupname ?? ''
        },
        enabled: !!code && !stateProductName,
        staleTime: 5 * 60 * 1000,
    })

    const productName = stateProductName || fetchedProductName || code || ''

    const [deleteTarget, setDeleteTarget] = useState<IRICessionGroupRaw | null>(
        null
    )
    const [isDeleting, setIsDeleting] = useState(false)

    // Pagination state
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const {
        data: cessions = [],
        isLoading,
        refetch,
    } = useQuery<IRICessionGroupRaw[]>({
        queryKey: ['ri', 'product-cessions', code],
        queryFn: async () => {
            const res = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP,
                {
                    riproductgroupcode: code,
                    companycode,
                    regcode,
                }
            )
            return res.data?.statusCode === 200 &&
                Array.isArray(res.data.response)
                ? (res.data.response as IRICessionGroupRaw[])
                : []
        },
        enabled: !!code,
        staleTime: 0,
    })

    // Fetch program group name map (code → name)
    const { data: programGroupNameMap = {} } = useQuery<Record<string, string>>(
        {
            queryKey: ['ri', 'program-group-names', companycode, regcode],
            queryFn: async () => {
                const res = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RIGROUP,
                    { companycode, regcode }
                )
                const list = (res.data?.response || []) as {
                    riprogramgroupcode: string
                    riprogramgroupname: string
                }[]
                return Object.fromEntries(
                    list.map((g) => [
                        g.riprogramgroupcode,
                        g.riprogramgroupname,
                    ])
                )
            },
            staleTime: 5 * 60 * 1000,
        }
    )

    // Batch-fetch variation maps for cessions that have program variations
    const variationCessionIds = useMemo(
        () =>
            cessions
                .filter((c) => c.hasadditionalprogramvariation)
                .map((c) => c.ricessiongroupid),
        [cessions]
    )

    const { data: variationMapsById = {} } = useQuery<
        Record<number, IProgramVariationMap[]>
    >({
        queryKey: ['ri', 'cession-variations', variationCessionIds],
        queryFn: async () => {
            const results = await Promise.all(
                variationCessionIds.map((id) =>
                    apiClient
                        .post(
                            API_ENDPOINTS.REINSURANCE
                                .GET_RI_CESSION_PROGRAM_GROUP_MAP,
                            {
                                ricessiongroupid: id,
                                companycode,
                                regcode,
                            }
                        )
                        .then((res) => ({
                            id,
                            maps: (res.data?.response ||
                                []) as IProgramVariationMap[],
                        }))
                )
            )
            return Object.fromEntries(results.map((r) => [r.id, r.maps]))
        },
        enabled: variationCessionIds.length > 0,
        staleTime: 5 * 60 * 1000,
    })

    const hasProductBasis = useMemo(
        () => cessions.some((c) => c.cessionbasis?.toUpperCase() === 'PRODUCT'),
        [cessions]
    )

    const disallowProductBasis = useMemo(
        () =>
            cessions.some((c) => {
                const upper = c.cessionbasis?.toUpperCase()
                return upper === 'COVERAGEGROUPCODE' || upper === 'CUSTOM'
            }),
        [cessions]
    )

    // Map data with id field for RiDataTable and apply client-side pagination
    type CessionWithId = IRICessionGroupRaw & { id: string }
    const mappedCessions = useMemo<CessionWithId[]>(
        () =>
            cessions.map((c) => ({
                ...c,
                id: String(c.ricessiongroupid),
            })),
        [cessions]
    )

    const paginatedCessions = useMemo(() => {
        const start = (page - 1) * pageSize
        return mappedCessions.slice(start, start + pageSize)
    }, [mappedCessions, page, pageSize])

    const handleAddCession = () => {
        navigate(PATHS.REINSURANCE.MASTERS_CESSION_CONFIG_ADD, {
            state: {
                product: {
                    productCode: code,
                    productName,
                    productId: productGroup?.riproductgroupmasterid,
                },
                productGroup: productGroup ?? {
                    riproductgroupcode: code,
                    riproductgroupname: productName,
                },
                lob: stateLob,
                disallowProductBasis,
                disallowNonProductBasis: hasProductBasis,
            },
        })
    }

    const handleDeleteConfirm = async () => {
        if (!deleteTarget) return
        setIsDeleting(true)
        try {
            await apiClient.post(
                API_ENDPOINTS.REINSURANCE.DELETE_RI_CESSION_GROUP,
                {
                    ricessiongroupid: deleteTarget.ricessiongroupid,
                    companycode,
                }
            )
            setDeleteTarget(null)
            // Refetch local cession list
            refetch()
            // Invalidate cession counts to update RIProductConfig page
            queryClient.invalidateQueries({
                queryKey: ['ri', 'cession-counts-batch'],
                refetchType: 'all',
            })
        } finally {
            setIsDeleting(false)
        }
    }

    const handleEdit = useCallback(
        (item: IRICessionGroupRaw) => {
            navigate(
                `/reinsurance/cessionconfig/${item.ricessiongroupid}/edit`,
                {
                    state: {
                        cessionGroup: {
                            ...item,
                            id: String(item.ricessiongroupid),
                        },
                        disallowProductBasis,
                        disallowNonProductBasis: hasProductBasis,
                    },
                }
            )
        },
        [navigate, disallowProductBasis, hasProductBasis]
    )

    const handleView = useCallback(
        (item: IRICessionGroupRaw) => {
            navigate(
                `/reinsurance/cessionconfig/${item.ricessiongroupid}/view`,
                {
                    state: {
                        cessionGroup: {
                            ...item,
                            id: String(item.ricessiongroupid),
                        },
                    },
                }
            )
        },
        [navigate]
    )

    const handleAttrMap = useCallback(
        (item: IRICessionGroupRaw) => {
            navigate(
                `/reinsurance/cessionconfig/${item.ricessiongroupid}/attrmap`,
                {
                    state: {
                        cessionGroup: {
                            ricessiongroupid: item.ricessiongroupid,
                            cessiongroupcode: item.cessiongroupcode,
                            cessionname: item.cessionname,
                            riproductgroupcode: item.riproductgroupcode,
                        },
                    },
                }
            )
        },
        [navigate]
    )

    const columns: Column<CessionWithId>[] = useMemo(
        () => [
            {
                key: 'cessionname',
                header: t(
                    'reinsurance.cessionConfig.cessionNameCode',
                    'Cession Name / Code'
                ),
                width: '220px',
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-sm text-gray-900 dark:text-white">
                            {item.cessionname || '—'}
                        </span>
                        <span className="inline-flex w-fit font-mono text-xs font-semibold px-1.5 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                            {item.cessiongroupcode}
                        </span>
                    </div>
                ),
            },
            {
                key: 'ricessiongrouprule',
                header: t(
                    'reinsurance.cessionConfig.cessionRule',
                    'Cession Rule'
                ),
                width: '100px',
                render: (item) => (
                    <CessionRuleCell ruleJson={item.ricessiongrouprule} />
                ),
            },
            {
                key: 'cessionbasis',
                header: t('reinsurance.cessionConfig.basis', 'Basis'),
                width: '90px',
                render: (item) => <BasisBadge basis={item.cessionbasis} />,
            },
            {
                key: 'hasadditionalprogramvariation',
                header: t(
                    'reinsurance.cessionConfig.hasAddCondition',
                    'Add. Condition'
                ),
                width: '110px',
                render: (item) =>
                    item.hasadditionalprogramvariation ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-medium rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            Yes
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                            <XCircle className="w-3 h-3" />
                            No
                        </span>
                    ),
            },
            {
                key: 'riprogramgroupcode',
                header: t(
                    'reinsurance.cessionConfig.programGroup',
                    'Program Group'
                ),
                width: '180px',
                render: (item) => (
                    <ProgramGroupCell
                        item={item}
                        programGroupNameMap={programGroupNameMap}
                        variationMaps={variationMapsById[item.ricessiongroupid]}
                    />
                ),
            },
            {
                key: 'fromeffectivedate',
                header: t(
                    'reinsurance.cessionConfig.effectivePeriod',
                    'Effective Period'
                ),
                width: '160px',
                render: (item) => (
                    <span className="text-xs text-gray-600 dark:text-gray-400 tabular-nums whitespace-nowrap">
                        {formatDateRange(
                            item.fromeffectivedate,
                            item.toeffectivedate
                        )}
                    </span>
                ),
            },
        ],
        [t, programGroupNameMap, variationMapsById]
    )

    // Table actions for RiDataTable
    const tableActions = useMemo(
        () => [
            {
                label: t('common.edit', 'Edit'),
                icon: Pencil,
                onClick: (item: CessionWithId) => handleEdit(item),
            },
            {
                label: t('common.view', 'View'),
                icon: Eye,
                onClick: (item: CessionWithId) => handleView(item),
            },
            {
                label: t('reinsurance.attrMap.pageTitle', 'Attribute Mappings'),
                icon: Database,
                onClick: (item: CessionWithId) => handleAttrMap(item),
            },
            {
                label: t('common.delete', 'Delete'),
                icon: Trash2,
                onClick: (item: CessionWithId) => setDeleteTarget(item),
                variant: 'danger' as const,
            },
        ],
        [t, handleEdit, handleView, handleAttrMap]
    )

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t('reinsurance.cessionConfig.title', 'Cession Config')}
                subtitle={t(
                    'reinsurance.cessionConfig.subtitle',
                    'Manage cessions and program group mappings'
                )}
                icon={GitMerge}
                titleSuffix={
                    productName ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300">
                            {productName}
                        </span>
                    ) : undefined
                }
                onBack={goBack}
                onRefresh={refetch}
                onAdd={hasProductBasis ? undefined : handleAddCession}
                addLabel={t(
                    'reinsurance.cessionConfig.addButton',
                    'Add Cession Group'
                )}
            />

            {/* Table */}
            <RiDataTable<CessionWithId>
                data={paginatedCessions}
                columns={columns}
                actions={tableActions}
                actionsVariant="inline"
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={mappedCessions.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyMessage={t(
                    'reinsurance.cessionConfig.noCessions',
                    'No cessions configured for this product group'
                )}
                compact
            />

            {/* Delete confirmation */}
            <DeleteConfirmModal
                isOpen={!!deleteTarget}
                isDeleting={isDeleting}
                cessionname={deleteTarget?.cessionname ?? null}
                cessiongroupcode={deleteTarget?.cessiongroupcode ?? ''}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    )
}
