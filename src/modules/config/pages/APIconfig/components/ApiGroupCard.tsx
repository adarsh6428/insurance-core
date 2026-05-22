/**
 * ApiGroupCard - Accordion card for a single API group
 */

import { useMemo, useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { Link2, Users } from 'lucide-react'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { Badge, AccordionItem, Tooltip } from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { useAuthStore, getUser } from '@/store/authStore'
import { saveGroupSequence } from '../../../services/APIconfig/ApiConfigService'
import { toast } from '@/utils/toast'
import type {
    ApiGroupItem,
    ApiGroupApiItem,
} from '../../../types/apiConfig/apiConfig.types'

export function ApiGroupCard({
    group,
    isOpen,
    onToggle,
    onOpenMapping,
    onOpenPartnerMapping,
    onAddApi,
    onEditGroup,
}: {
    group: ApiGroupItem
    isOpen: boolean
    onToggle: () => void
    onOpenMapping: (item: ApiGroupApiItem) => void
    onOpenPartnerMapping: (item: ApiGroupApiItem) => void
    onAddApi: (group: ApiGroupItem) => void
    onEditGroup: (group: ApiGroupItem) => void
}) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const apis = group.apis || []
    const [reorderedApis, setReorderedApis] = useState<
        ApiGroupApiItem[] | null
    >(null)
    const [isSaving, setIsSaving] = useState(false)

    const handleReorder = useCallback((reordered: ApiGroupApiItem[]) => {
        setReorderedApis(reordered)
    }, [])

    const handleSaveSequence = useCallback(async () => {
        const currentApis = reorderedApis || apis
        if (currentApis.length === 0) return

        setIsSaving(true)
        try {
            await saveGroupSequence({
                apigroupid: group.apigroupid,
                groupname: group.groupname,
                addedby: getUser()?.email || 'System',
                companycode: selectedConfig?.companycode || '',
                stepapimaprequests: currentApis.map((api, index) => ({
                    apicode: api.apicode,
                    apicallsequence: index,
                    jsonuploadid:
                        api.id ||
                        ((api as Record<string, unknown>)[
                            'jsonuploadid'
                        ] as string) ||
                        '',
                })),
            })
            toast.success(
                t(
                    'config.apiConfig.sequenceSaved',
                    'Sequence saved successfully'
                )
            )
            setReorderedApis(null)
            // Refetch groups so the new order persists after refresh
            await queryClient.invalidateQueries({ queryKey: ['apiGroups'] })
        } catch {
            toast.error(
                t(
                    'config.apiConfig.sequenceSaveFailed',
                    'Failed to save sequence'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        reorderedApis,
        apis,
        group,
        selectedConfig?.companycode,
        t,
        queryClient,
    ])

    const groupColumns: DraggableColumn<ApiGroupApiItem>[] = useMemo(
        () => [
            {
                key: 'apiname',
                header: t('config.apiConfig.columns.api', 'API'),
                render: (item) => (
                    <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                        {item.apiname}
                    </span>
                ),
            },
            {
                key: 'apicode',
                header: t('config.apiConfig.columns.apiCode', 'API Code'),
                render: (item) => (
                    <code className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono">
                        {item.apicode}
                    </code>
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
                    'Trans Code'
                ),
            },
            {
                key: 'productid',
                header: t('config.apiConfig.columns.productId', 'Product ID'),
            },
            {
                key: 'actions',
                header: '',
                align: 'center',
                width: '80px',
                render: (item) => (
                    <div className="flex items-center justify-center gap-1">
                        <Tooltip
                            content={t(
                                'config.apiConfig.actions.mapping',
                                'Mapping'
                            )}
                        >
                            <IconButton
                                icon={<Link2 size={14} />}
                                aria-label="Mapping"
                                variant="ghost"
                                size="sm"
                                onClick={() => onOpenMapping(item)}
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.apiConfig.actions.partnerMapping',
                                'Partner Mapping'
                            )}
                        >
                            <IconButton
                                icon={<Users size={14} />}
                                aria-label="Partner Mapping"
                                variant="ghost"
                                size="sm"
                                onClick={() => onOpenPartnerMapping(item)}
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, onOpenMapping, onOpenPartnerMapping]
    )

    const header = (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 capitalize tracking-wider">
                    {group.groupname}
                </h4>
                <Badge variant="success" size="xs" className="font-bold">
                    {group.status || 'active'}
                </Badge>
                <Badge variant="default" size="xs" dot className="font-bold">
                    {group.apicount ?? group.apis?.length ?? 0}
                </Badge>
                <Badge variant="default" size="xs" dot className="font-bold">
                    {group.apigroupid}
                </Badge>
            </div>
            {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
            <div
                className="flex items-center gap-1 flex-wrap"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
            >
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary-600 dark:text-primary-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider whitespace-nowrap"
                    onClick={() => onAddApi(group)}
                >
                    {t('config.apiConfig.addApiToGroup', 'Add API')}
                </Button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary-600 dark:text-primary-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider whitespace-nowrap"
                    onClick={() => onEditGroup(group)}
                >
                    {t('config.apiConfig.edit', 'Edit')}
                </Button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary-600 dark:text-primary-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider whitespace-nowrap"
                    onClick={handleSaveSequence}
                    loading={isSaving}
                    disabled={isSaving}
                >
                    {t('config.apiConfig.saveSequence', 'Save Sequence')}
                </Button>
            </div>
        </div>
    )

    return (
        <AccordionItem
            id={group.apigroupid}
            header={header}
            isOpen={isOpen}
            onToggle={onToggle}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all"
            headerClassName="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all group"
            bodyClassName="px-0 pb-0"
        >
            {apis.length === 0 ? (
                <p className="px-5 py-4 text-sm text-slate-400 dark:text-slate-500">
                    {t(
                        'config.apiConfig.noApisInGroup',
                        'No APIs in this group.'
                    )}
                </p>
            ) : (
                <div className="px-5 pb-5">
                    <DraggableTable<ApiGroupApiItem>
                        columns={groupColumns}
                        data={apis}
                        keyExtractor={(item) => item.id || item.apicode}
                        onReorder={handleReorder}
                        emptyMessage={t(
                            'config.apiConfig.noApisInGroup',
                            'No APIs in this group.'
                        )}
                        config={{
                            enableDragDrop: true,
                            enableArrowReorder: false,
                            enableSequenceInput: false,
                        }}
                    />
                </div>
            )}
        </AccordionItem>
    )
}
