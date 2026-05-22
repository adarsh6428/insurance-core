/**
 * CessionListPanel
 * Slide panel showing cession groups filtered by a specific RI Product Group
 */
import { useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
    CheckCircle2,
    ChevronRight,
    Eye,
    FileText,
    GitMerge,
    Package,
    Pencil,
    Plus,
    Trash2,
    XCircle,
    AlertTriangle,
    X,
} from 'lucide-react'

import { Button, IconButton } from '@/components/ui/Button'

import { Modal } from '@/components/ui/Modal'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { PATHS } from '@/routes/paths'

import type { IRIProductGroupMaster } from './types'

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
    sitype: string | null
    siattribute: string | null
    premiumtype: string | null
    premiumattribute: string | null
    metadata: string | null
    regcode: string
    companycode: string
}

interface CessionCondition {
    attribute: string
    comparer: string
    values: string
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
        // ignore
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

// ─── Main Component ───────────────────────────────────────────────────────────

interface CessionListPanelProps {
    isOpen: boolean
    onClose: () => void
    productGroup: IRIProductGroupMaster | null
    onAddCession: () => void
}

export function CessionListPanel({
    isOpen,
    onClose,
    productGroup,
    onAddCession,
}: CessionListPanelProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { companycode, regcode } = getSelectedConfig()

    const [deleteTarget, setDeleteTarget] = useState<IRICessionGroupRaw | null>(
        null
    )
    const [isDeleting, setIsDeleting] = useState(false)

    const {
        data: cessions = [],
        isLoading,
        refetch,
    } = useQuery<IRICessionGroupRaw[]>({
        queryKey: ['ri', 'cession-panel', productGroup?.riproductgroupcode],
        queryFn: async () => {
            const res = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP,
                {
                    riproductgroupcode: productGroup!.riproductgroupcode,
                    companycode,
                    regcode,
                }
            )
            return res.data?.statusCode === 200 &&
                Array.isArray(res.data.response)
                ? (res.data.response as IRICessionGroupRaw[])
                : []
        },
        enabled: isOpen && !!productGroup,
        staleTime: 0,
    })

    const handleEdit = (item: IRICessionGroupRaw) => {
        navigate(`/reinsurance/cessionconfig/${item.ricessiongroupid}/edit`, {
            state: {
                cessionGroup: { ...item, id: String(item.ricessiongroupid) },
            },
        })
    }

    const handleView = (item: IRICessionGroupRaw) => {
        navigate(`/reinsurance/cessionconfig/${item.ricessiongroupid}/view`, {
            state: {
                cessionGroup: { ...item, id: String(item.ricessiongroupid) },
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
            refetch()
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <>
            <SlidePanel
                isOpen={isOpen}
                onClose={onClose}
                title={productGroup?.riproductgroupname ?? 'Cessions'}
                subtitle={`${cessions.length} Cession${cessions.length !== 1 ? 's' : ''} configured`}
                headerIcon={<GitMerge size={18} />}
                size="wide"
                footer={
                    <div className="flex justify-end">
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus />}
                            onClick={onAddCession}
                        >
                            {t(
                                'reinsurance.cessionConfig.addButton',
                                'Add Cession Group'
                            )}
                        </Button>
                    </div>
                }
            >
                {/* Breadcrumb */}
                <div className="flex items-center gap-1.5 px-1 pb-4 text-xs text-slate-500 dark:text-slate-400">
                    <Package className="w-3.5 h-3.5 shrink-0" />
                    <span>Reinsurance Products</span>
                    <ChevronRight className="w-3 h-3 shrink-0" />
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                        {productGroup?.riproductgroupcode}
                    </span>
                    <ChevronRight className="w-3 h-3 shrink-0" />
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                        Cessions Configured
                    </span>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center h-48">
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-7 h-7 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Loading cessions...
                            </p>
                        </div>
                    </div>
                ) : cessions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 gap-3">
                        <GitMerge className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            No cessions configured yet
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus />}
                            onClick={onAddCession}
                        >
                            Add Cession Group
                        </Button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-slate-900/50 border-b border-gray-200 dark:border-slate-700">
                                    {[
                                        'Cession Name / Code',
                                        'Cession Rule',
                                        'Basis',
                                        'Program Variation',
                                        'Effective Period',
                                        'Actions',
                                    ].map((h) => (
                                        <th
                                            key={h}
                                            className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                                {cessions.map((item) => (
                                    <tr
                                        key={item.ricessiongroupid}
                                        className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                    >
                                        <td className="px-4 py-2">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    {item.cessionname || '—'}
                                                </span>
                                                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                                                    {item.cessiongroupcode}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2">
                                            <CessionRuleCell
                                                ruleJson={
                                                    item.ricessiongrouprule
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-2">
                                            <BasisBadge
                                                basis={item.cessionbasis}
                                            />
                                        </td>
                                        <td className="px-4 py-2">
                                            {item.hasadditionalprogramvariation ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                                    <CheckCircle2 className="w-3 h-3" />
                                                    {t('common.yes', 'Yes')}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                                                    <XCircle className="w-3 h-3" />
                                                    {t('common.no', 'No')}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2 text-xs text-gray-600 dark:text-gray-400 tabular-nums whitespace-nowrap">
                                            {formatDateRange(
                                                item.fromeffectivedate,
                                                item.toeffectivedate
                                            )}
                                        </td>
                                        <td className="px-4 py-2">
                                            <div className="flex items-center gap-1">
                                                <IconButton
                                                    icon={<Pencil />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleEdit(item)
                                                    }
                                                    className="text-blue-600 dark:text-blue-400 hover:bg-blue-50! dark:hover:bg-blue-900/20!"
                                                    aria-label="Edit"
                                                />
                                                <IconButton
                                                    icon={<Eye />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleView(item)
                                                    }
                                                    className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50! dark:hover:bg-indigo-900/20!"
                                                    aria-label="View"
                                                />
                                                <IconButton
                                                    icon={<Trash2 />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setDeleteTarget(item)
                                                    }
                                                    className="text-red-600 dark:text-red-400 hover:bg-red-50! dark:hover:bg-red-900/20!"
                                                    aria-label="Delete"
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SlidePanel>

            {/* Delete confirmation */}
            <Modal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                title={t(
                    'reinsurance.cessionConfig.deleteTitle',
                    'Delete Cession Group'
                )}
                icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
                size="sm"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                            disabled={isDeleting}
                            icon={<X />}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            loading={isDeleting}
                            icon={<Trash2 className="w-4 h-4" />}
                        >
                            {t('common.delete', 'Delete')}
                        </Button>
                    </div>
                }
            >
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t(
                        'reinsurance.cessionConfig.deleteConfirm',
                        'Are you sure you want to delete the cession group'
                    )}{' '}
                    <span className="font-semibold text-gray-900 dark:text-white">
                        {deleteTarget?.cessionname ||
                            deleteTarget?.cessiongroupcode}
                    </span>
                    ?{' '}
                    {t(
                        'reinsurance.cessionConfig.deleteWarning',
                        'This action cannot be undone.'
                    )}
                </p>
            </Modal>
        </>
    )
}
