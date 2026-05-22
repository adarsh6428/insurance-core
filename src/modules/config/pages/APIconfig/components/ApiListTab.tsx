/**
 * ApiListTab - Table listing all APIs with actions
 */

import { useMemo, useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Link2, Users, Pencil, Trash2, Download } from 'lucide-react'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { LoadingPlaceholder, Tooltip } from '@/components/ui'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { IconButton } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'
import { useQueryClient } from '@tanstack/react-query'
import { useApiList } from '../../../hooks'
import {
    downloadProductJson,
    deleteApiDetails,
} from '../../../services/APIconfig/ApiConfigService'
import type {
    ApiListItem,
    ApiParams,
} from '../../../types/apiConfig/apiConfig.types'

export function ApiListTab({
    apiParams,
    searchTerm,
    purposeFilter,
    onOpenMapping,
    onOpenPartnerMapping,
    onEdit,
}: {
    apiParams: ApiParams
    searchTerm: string
    purposeFilter: string
    onOpenMapping: (item: ApiListItem) => void
    onOpenPartnerMapping: (item: ApiListItem) => void
    onEdit: (item: ApiListItem) => void
}) {
    const { t } = useTranslation()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const queryClient = useQueryClient()
    const apiPurpose = purposeFilter || null
    const { data: rawApiList, isLoading } = useApiList(apiParams, apiPurpose)

    // Delete state
    const [deleteTarget, setDeleteTarget] = useState<ApiListItem | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = useCallback(async () => {
        if (!deleteTarget) return
        setIsDeleting(true)
        try {
            await deleteApiDetails(
                deleteTarget.id,
                selectedConfig?.companycode || ''
            )
            queryClient.invalidateQueries({ queryKey: ['apiList'] })
            queryClient.invalidateQueries({ queryKey: ['apiGroups'] })
            queryClient.invalidateQueries({ queryKey: ['apiConfigMasters'] })
            toast.success(
                t('config.apiConfig.apiDeleted', 'API deleted successfully')
            )
            setDeleteTarget(null)
        } catch {
            toast.error(
                t('config.apiConfig.apiDeleteFailed', 'Failed to delete API')
            )
        } finally {
            setIsDeleting(false)
        }
    }, [deleteTarget, selectedConfig?.companycode, queryClient, t])

    const apiList: ApiListItem[] = useMemo(() => {
        if (Array.isArray(rawApiList)) return rawApiList
        if (!rawApiList || typeof rawApiList !== 'object') return []
        for (const val of Object.values(
            rawApiList as Record<string, unknown>
        )) {
            if (Array.isArray(val)) return val as ApiListItem[]
        }
        return []
    }, [rawApiList])

    const filteredList = useMemo(() => {
        let result = apiList
        if (purposeFilter) {
            result = result.filter((item) => item.apipurpose === purposeFilter)
        }
        if (searchTerm) {
            const q = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.apiname?.toLowerCase().includes(q) ||
                    item.apicode?.toLowerCase().includes(q)
            )
        }
        return result
    }, [apiList, searchTerm, purposeFilter])

    const columns: DraggableColumn<ApiListItem>[] = useMemo(
        () => [
            {
                key: 'apiname',
                header: t('config.apiConfig.columns.apiName', 'API Name'),
                render: (item) => (
                    <span className="text-primary-600 dark:text-primary-400 font-semibold">
                        {item.apiname}
                    </span>
                ),
            },
            {
                key: 'apicode',
                header: t('config.apiConfig.columns.apiCode', 'API Code'),
                render: (item) => (
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                        {item.apicode}
                    </span>
                ),
            },
            {
                key: 'lob',
                header: t('config.apiConfig.columns.lob', 'LOB'),
            },
            {
                key: 'sublob',
                header: t('config.apiConfig.columns.subLob', 'SubLOB'),
            },
            {
                key: 'transactioncode',
                header: t(
                    'config.apiConfig.columns.transactionCode',
                    'TransactionCode'
                ),
            },
            {
                key: 'productid',
                header: t('config.apiConfig.columns.productId', 'ProductID'),
            },
            {
                key: 'actions',
                header: t('config.apiConfig.columns.actions', 'Actions'),
                align: 'center',
                render: (item) => {
                    const actions = [
                        {
                            icon: Link2,
                            label: t(
                                'config.apiConfig.actions.mapping',
                                'Mapping'
                            ),
                            onClick: () => onOpenMapping(item),
                        },
                        {
                            icon: Users,
                            label: t(
                                'config.apiConfig.actions.partnerMapping',
                                'Partner Mapping'
                            ),
                            onClick: () => onOpenPartnerMapping(item),
                        },
                        {
                            icon: Pencil,
                            label: t('config.apiConfig.actions.edit', 'Edit'),
                            onClick: () => onEdit(item),
                        },
                        {
                            icon: Trash2,
                            label: t(
                                'config.apiConfig.actions.delete',
                                'Delete'
                            ),
                            onClick: () => setDeleteTarget(item),
                        },
                        {
                            icon: Download,
                            label: t(
                                'config.apiConfig.actions.download',
                                'Download'
                            ),
                            onClick: async () => {
                                try {
                                    const { content, filename } =
                                        await downloadProductJson(item.id)
                                    const blob = new Blob([content], {
                                        type: 'text/plain',
                                    })
                                    const url = URL.createObjectURL(blob)
                                    const a = document.createElement('a')
                                    a.href = url
                                    a.download = `${filename || item.apicode}.txt`
                                    document.body.appendChild(a)
                                    a.click()
                                    document.body.removeChild(a)
                                    URL.revokeObjectURL(url)
                                } catch {
                                    toast.error('Failed to download API data')
                                }
                            },
                        },
                    ]
                    return (
                        <div className="flex items-center justify-center gap-0.5 sm:gap-1">
                            {actions.map((action) => (
                                <Tooltip
                                    key={action.label}
                                    content={action.label}
                                >
                                    <IconButton
                                        icon={
                                            <action.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        }
                                        aria-label={action.label}
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            action.onClick()
                                        }}
                                        className="p-1.5! rounded-md! w-auto! h-auto! text-gray-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                                    />
                                </Tooltip>
                            ))}
                        </div>
                    )
                },
            },
        ],
        [t, onOpenMapping, onOpenPartnerMapping, onEdit]
    )

    return (
        <>
            {isLoading ? (
                <div className="flex items-center justify-center min-h-[300px]">
                    <LoadingPlaceholder
                        size="lg"
                        message={t(
                            'config.apiConfig.loading',
                            'Loading API list...'
                        )}
                    />
                </div>
            ) : (
                <DraggableTable<ApiListItem>
                    columns={columns}
                    data={filteredList}
                    keyExtractor={(item) => item.id || item.apicode}
                    emptyMessage={t(
                        'config.apiConfig.noApis',
                        'No APIs found.'
                    )}
                    stickyHeader
                    config={{
                        enableDragDrop: true,
                        enableArrowReorder: false,
                        enableSequenceInput: false,
                        enablePagination: true,
                    }}
                />
            )}

            <DeleteConfirmModal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                isDeleting={isDeleting}
                title={t('config.apiConfig.deleteApi', 'Delete API')}
                message={t(
                    'config.apiConfig.deleteApiConfirm',
                    `Are you sure you want to delete "${deleteTarget?.apiname || deleteTarget?.apicode}"? This action cannot be undone.`
                )}
            />
        </>
    )
}
