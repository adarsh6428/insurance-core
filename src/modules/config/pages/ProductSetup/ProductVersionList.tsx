import { useState, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Toggle } from '@nvest-solutions/common-react-components'
import {
    DraggableTable,
    LoadingPlaceholder,
    Badge,
    ListingHeader,
    IconButton,
    Tooltip,
    type IDraggableColumn,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import {
    Settings,
    Code,
    Repeat,
    History,
    Calendar,
    Tag,
    GitBranch,
    Plus,
    Pencil,
} from 'lucide-react'

import { useProductVersionList } from '../../hooks/ProductSetup/useProductVersionList'
import type { ProductVersionDetail } from '../../types/ProductSetup/ProductSetup.types'
import { formatDate } from '../../utils/dateFormat'
import { AddNewVersion } from './AddNewVersion'

function VersionStatusBadge({ status }: { status: string }) {
    const lower = status?.toLowerCase()
    if (lower === 'active')
        return (
            <Badge variant="success" size="sm" className="capitalize">
                {status}
            </Badge>
        )
    if (lower === 'inactive' || lower === 'obsolete')
        return (
            <Badge variant="danger" size="sm" className="capitalize">
                {status}
            </Badge>
        )
    return (
        <Badge variant="default" size="sm" className="capitalize">
            {status || '—'}
        </Badge>
    )
}

// ─── Page ────────────────────────────────────────────────────────────────────

export function ProductVersionList() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const productId = id ? Number(id) : null
    const [searchTerm, setSearchTerm] = useState('')
    const [isAddVersionOpen, setIsAddVersionOpen] = useState(false)
    /** Version being edited in the slide panel; null means add-mode */
    const [editingVersion, setEditingVersion] =
        useState<ProductVersionDetail | null>(null)
    /**
     * Controls visibility of Minor vs Major versions in the table.
     * false (default) → only Major versions shown
     * true            → only Minor versions shown
     */
    const [showMinorVersion, setShowMinorVersion] = useState(false)

    /** Explicit handler for the toggle to ensure boolean is always passed */
    const handleShowMinorVersionChange = useCallback((checked: boolean) => {
        setShowMinorVersion(checked)
    }, [])

    const { data, isLoading, isError, refetch } =
        useProductVersionList(productId)
    const { selectedConfig, setSelectedConfig } = useAuthStore()

    const versions = data?.productversion ?? []
    const productName = data?.productname ?? ''

    // ─── Handlers ─────────────────────────────────────────────────────────────

    const handleBaseSetup = useCallback(
        (version: ProductVersionDetail) => {
            setSelectedConfig({
                ...selectedConfig,
                versionid: String(version.versionid),
            })
            navigate(`/config/products/${productId}/base-setup`)
        },
        [navigate, productId, selectedConfig, setSelectedConfig]
    )

    const handleTransactionSetup = useCallback(
        (version: ProductVersionDetail) => {
            setSelectedConfig({
                ...selectedConfig,
                versionid: String(version.versionid),
            })
            navigate(`/config/products/${productId}/transactions`)
        },
        [navigate, productId, selectedConfig, setSelectedConfig]
    )

    const handleApiSetup = useCallback(
        (version: ProductVersionDetail) => {
            setSelectedConfig({
                ...selectedConfig,
                versionid: String(version.versionid),
            })
            navigate(`/config/api-config`)
        },
        [navigate, selectedConfig, setSelectedConfig]
    )

    /** Open the slide panel in edit mode for the selected version */
    const handleEditVersion = useCallback((version: ProductVersionDetail) => {
        setEditingVersion(version)
        setIsAddVersionOpen(true)
    }, [])

    /** Close the panel and reset edit state */
    const handleClosePanel = useCallback(() => {
        setIsAddVersionOpen(false)
        setEditingVersion(null)
    }, [])

    // ─── Filtered Versions ────────────────────────────────────────────────────

    const filteredVersions = useMemo(() => {
        let result = versions

        // Filter based on toggle state
        if (showMinorVersion) {
            result = result.filter(
                (v: ProductVersionDetail) =>
                    (v.versionchangetype || '').toLowerCase() === 'minor'
            )
        } else {
            result = result.filter(
                (v: ProductVersionDetail) =>
                    (v.versionchangetype || '').toLowerCase() === 'major'
            )
        }

        // Apply text search filter
        if (searchTerm.trim()) {
            const q = searchTerm.toLowerCase()
            result = result.filter(
                (v: ProductVersionDetail) =>
                    String(v.versionid).toLowerCase().includes(q) ||
                    (v.versionchangetype || '').toLowerCase().includes(q) ||
                    (v.uin || '').toLowerCase().includes(q) ||
                    (v.versionstatus || '').toLowerCase().includes(q)
            )
        }

        return result
    }, [versions, searchTerm, showMinorVersion])

    // ─── Table Columns ───────────────────────────────────────────────────────

    const columns: IDraggableColumn<ProductVersionDetail>[] = useMemo(
        () => [
            {
                key: 'versionid',
                header: t(
                    'config.productVersion.table.versionId',
                    'Version ID'
                ),
                width: '110px',
                render: (v: ProductVersionDetail) => (
                    <span className="text-xs font-semibold text-slate-500 tracking-wider">
                        {v?.versionid}
                    </span>
                ),
            },
            {
                key: 'versionchangetype',
                header: t(
                    'config.productVersion.table.changeType',
                    'Change Type'
                ),
                render: (v: ProductVersionDetail) => (
                    <div className="flex items-center gap-2">
                        <GitBranch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {v?.versionchangetype || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'uin',
                header: t('config.productVersion.table.uin', 'UIN'),
                render: (v: ProductVersionDetail) =>
                    v?.uin ? (
                        <div className="flex items-center gap-2">
                            <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="text-sm font-mono font-medium text-slate-700 dark:text-slate-300">
                                {v?.uin}
                            </span>
                        </div>
                    ) : (
                        <span className="text-slate-400 text-sm">—</span>
                    ),
            },
            {
                key: 'fromeffectivedate',
                header: t(
                    'config.productVersion.table.effectiveFrom',
                    'Effective From'
                ),
                render: (v: ProductVersionDetail) => (
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        {formatDate(v?.fromeffectivedate)}
                    </div>
                ),
            },
            {
                key: 'toeffectivedate',
                header: t(
                    'config.productVersion.table.effectiveTo',
                    'Effective To'
                ),
                render: (v: ProductVersionDetail) => (
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        {v?.toeffectivedate ? (
                            formatDate(v?.toeffectivedate)
                        ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                {t('config.productVersion.ongoing', 'Ongoing')}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'versionstatus',
                header: t('config.productVersion.table.status', 'Status'),
                align: 'center' as const,
                render: (v: ProductVersionDetail) => (
                    <VersionStatusBadge status={v?.versionstatus} />
                ),
            },
            {
                key: 'envstatus',
                header: t(
                    'config.productVersion.table.envStatus',
                    'Env Status'
                ),
                render: (v: ProductVersionDetail) => {
                    // envstatus can be: empty array, string[], or object[] {env, status, ...}
                    // Normalise each item to a display label safely
                    const items = v?.envstatus ?? []
                    if (items.length === 0)
                        return <span className="text-slate-400 text-sm">—</span>

                    return (
                        <div className="flex flex-wrap gap-1">
                            {items.map((env, i) => {
                                const label =
                                    typeof env === 'string'
                                        ? env
                                        : ((env as { env?: string })?.env ??
                                          '—')
                                return (
                                    <Badge key={i} variant="info" size="xs">
                                        {label}
                                    </Badge>
                                )
                            })}
                        </div>
                    )
                },
            },
            {
                key: 'actions',
                header: t('config.productVersion.table.actions', 'Actions'),
                align: 'right' as const,
                render: (v: ProductVersionDetail) => (
                    <div className="flex items-center justify-end gap-1">
                        {/* Edit version */}
                        <Tooltip
                            content={t(
                                'config.productVersion.actions.edit',
                                'Edit Version'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Pencil className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleEditVersion(v)
                                }}
                                aria-label="Edit Version"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-amber-600! dark:hover:text-amber-400! hover:bg-amber-50! dark:hover:bg-amber-900/20!"
                            />
                        </Tooltip>

                        <Tooltip
                            content={t(
                                'config.productSetup.actions.baseSetup',
                                'Base Setup'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Settings className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleBaseSetup(v)
                                }}
                                aria-label="Base Setup"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.apiSetup',
                                'API Setup'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Code className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleApiSetup(v)
                                }}
                                aria-label="API Setup"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.transactionSetup',
                                'Transaction Setup'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Repeat className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleTransactionSetup(v)
                                }}
                                aria-label="Transaction Setup"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [
            t,
            handleBaseSetup,
            handleApiSetup,
            handleTransactionSetup,
            handleEditVersion,
        ]
    )

    // ─── Render ──────────────────────────────────────────────────────────────

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
            <div className="pt-0 pb-4 space-y-1 px-2 sm:px-2 lg:px-1">
                <ListingHeader
                    title={t('config.productVersion.title', 'Product Versions')}
                    subtitle={
                        productName
                            ? `${productName} (Product ID: ${productId})`
                            : t(
                                  'config.productVersion.subtitle',
                                  'Manage and track different versions of this insurance product'
                              )
                    }
                    icon={History}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.productVersion.searchPlaceholder',
                        'Search versions...'
                    )}
                    actions={[
                        {
                            key: 'add-version',
                            label: t(
                                'config.productVersion.addVersion',
                                'Add Version'
                            ),
                            icon: <Plus className="w-4 h-4" />,
                            onClick: () => {
                                setEditingVersion(null)
                                setIsAddVersionOpen(true)
                            },
                            variant: 'primary',
                        },
                    ]}
                />

                {/* ── Show minor version toggle — same row as header actions ── */}
                <div className="flex items-center justify-end px-0.5 pt-1">
                    <Toggle
                        label={t(
                            'config.productVersion.showMinorVersion',
                            'Show minor version'
                        )}
                        checked={showMinorVersion}
                        onChange={handleShowMinorVersionChange}
                    />
                </div>

                <div className="mt-4">
                    {/* Content */}
                    {isLoading ? (
                        <div className="flex items-center justify-center min-h-[400px]">
                            <LoadingPlaceholder
                                size="lg"
                                message={t(
                                    'config.productVersion.loading',
                                    'Loading product versions...'
                                )}
                            />
                        </div>
                    ) : isError ? (
                        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3 text-slate-500 dark:text-slate-400">
                            <History className="w-10 h-10 opacity-30" />
                            <p className="text-sm">
                                {t(
                                    'config.productVersion.errorLoading',
                                    'Failed to load product versions.'
                                )}
                            </p>
                        </div>
                    ) : filteredVersions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3 text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                            <History className="w-12 h-12 opacity-25" />
                            <p className="text-sm font-medium">
                                {searchTerm
                                    ? t(
                                          'common.noResultsFound',
                                          'No results found'
                                      )
                                    : t(
                                          'config.productVersion.empty',
                                          'No versions found for this product.'
                                      )}
                            </p>
                        </div>
                    ) : (
                        <DraggableTable
                            columns={columns}
                            data={filteredVersions}
                            keyExtractor={(item) => String(item.id)}
                            config={{ enableDragDrop: false }}
                            className="animate-in fade-in slide-in-from-bottom-4 duration-700"
                        />
                    )}
                </div>
            </div>

            {/* Add / Edit Version slide panel */}
            <AddNewVersion
                isOpen={isAddVersionOpen}
                onClose={handleClosePanel}
                productId={productId ?? undefined}
                existingVersion={editingVersion}
                onSaveSuccess={refetch}
            />
        </div>
    )
}

export default ProductVersionList
