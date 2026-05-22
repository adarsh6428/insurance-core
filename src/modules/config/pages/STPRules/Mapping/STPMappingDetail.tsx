import { useCallback, useMemo, useState } from 'react'
import { Edit, Map, Package, Plus, Trash2 } from 'lucide-react'

import { Badge, DeleteConfirmModal, ListingHeader } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import { toast } from '@/utils/toast'

import type { ISTPMappingRuleSet } from '../../../types/STPRules/stpRuleDetail.types'
import { useSTPMappingDetail } from '../../../hooks/STPRules/useSTPMappingDetail'
import { stpRulesService } from '../../../services/STPRules/stpRulesService'
import { NewMappingPanel } from './components/NewMappingPanel'

export function STPMappingDetail() {
    const { t } = useTranslation()
    const {
        lobCode,
        data,
        totalCount,
        isLoading,
        searchTerm,
        onSearchChange,
        refetch,
    } = useSTPMappingDetail()

    // ============ MAPPING PANEL (NEW + EDIT) ============
    const [isNewMappingOpen, setIsNewMappingOpen] = useState(false)
    const [editingMapping, setEditingMapping] =
        useState<ISTPMappingRuleSet | null>(null)

    const handleOpenNewMapping = useCallback(() => {
        setEditingMapping(null)
        setIsNewMappingOpen(true)
    }, [])

    const handleCloseNewMapping = useCallback(() => {
        setIsNewMappingOpen(false)
        setEditingMapping(null)
    }, [])

    const handleEdit = useCallback((item: ISTPMappingRuleSet) => {
        setEditingMapping(item)
        setIsNewMappingOpen(true)
    }, [])

    // ============ DELETE ============
    const [deletingItem, setDeletingItem] = useState<ISTPMappingRuleSet | null>(
        null
    )
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = useCallback((item: ISTPMappingRuleSet) => {
        setDeletingItem(item)
    }, [])

    const handleCloseDelete = useCallback(() => {
        setDeletingItem(null)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingItem) return
        setIsDeleting(true)
        try {
            const uniqueProductIds = [
                ...new Set(
                    deletingItem.productmappings
                        .map((pm) => pm.productid)
                        .filter(Boolean) as number[]
                ),
            ]
            const conditions = uniqueProductIds
                .map(
                    (pid) =>
                        `validationrulesetuid = '${deletingItem.validationrulesetuid}' AND productid = ${pid}`
                )
                .join(' OR ')
            await stpRulesService.deleteRuleSetProductMapping(conditions)
            await refetch()
            toast.success(
                t(
                    'config.stp.mapping.deleteSuccess',
                    'Mapping deleted successfully'
                )
            )
        } catch {
            toast.error(
                t('config.stp.mapping.deleteError', 'Failed to delete mapping')
            )
        } finally {
            setIsDeleting(false)
            setDeletingItem(null)
        }
    }, [deletingItem, t])

    // ============ COLUMNS ============
    const columns: IDraggableColumn<ISTPMappingRuleSet>[] = useMemo(
        () => [
            {
                key: 'rulesetcode',
                header: t('config.stp.mapping.ruleSetCode', 'Rule Set'),
                sortable: true,
                minWidth: '180px',
                render: (item: ISTPMappingRuleSet) => (
                    <span className="font-medium text-primary-600 dark:text-primary-400">
                        {item.rulesetcode}
                    </span>
                ),
            },
            {
                key: 'description',
                header: t('config.stp.mapping.description', 'Description'),
                sortable: true,
                minWidth: '200px',
                render: (item: ISTPMappingRuleSet) => (
                    <span className="text-slate-700 dark:text-slate-300">
                        {item.description || '-'}
                    </span>
                ),
            },
            {
                key: 'products',
                header: t('config.stp.mapping.products', 'Products'),
                minWidth: '220px',
                expandable: true,
                render: (item: ISTPMappingRuleSet) => {
                    const products = item.productmappings
                        .map((pm) => pm.productname)
                        .filter(Boolean)
                    const unique = [...new Set(products)]
                    if (unique.length === 0) {
                        return <span className="text-sm text-slate-400">-</span>
                    }
                    const visible = unique.slice(0, 3)
                    const remaining = unique.length - 3
                    return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {visible.map((name) => (
                                <span
                                    key={name}
                                    className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                >
                                    {name}
                                </span>
                            ))}
                            {remaining > 0 ? (
                                <span className="text-xs text-primary-500 font-medium">
                                    +{remaining} {t('common.more', 'more')}
                                </span>
                            ) : null}
                        </div>
                    )
                },
            },
            {
                key: 'transactions',
                header: t('config.stp.mapping.transactions', 'Transactions'),
                minWidth: '150px',
                render: (item: ISTPMappingRuleSet) => {
                    const codes = item.productmappings
                        .map((pm) => pm.transactioncode)
                        .filter(Boolean)
                    const unique = [...new Set(codes)]
                    if (unique.length === 0) {
                        return <span className="text-sm text-slate-400">-</span>
                    }
                    return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {unique.map((code) => (
                                <Badge key={code} variant="outline" size="sm">
                                    {code}
                                </Badge>
                            ))}
                        </div>
                    )
                },
            },
            {
                key: 'sublobs',
                header: t('config.stp.mapping.subLob', 'Sub LOB'),
                minWidth: '130px',
                render: (item: ISTPMappingRuleSet) => {
                    const sublobs = item.productmappings
                        .map((pm) => pm.sublob)
                        .filter(Boolean)
                    const unique = [...new Set(sublobs)]
                    if (unique.length === 0) {
                        return <span className="text-sm text-slate-400">-</span>
                    }
                    return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {unique.map((sub) => (
                                <span
                                    key={sub}
                                    className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                                >
                                    {sub}
                                </span>
                            ))}
                        </div>
                    )
                },
            },
            {
                key: 'mappingCount',
                header: t('config.stp.mapping.mappings', 'Mappings'),
                width: '90px',
                align: 'center' as const,
                render: (item: ISTPMappingRuleSet) => (
                    <Badge variant="primary" size="sm">
                        {item.productmappings.length}
                    </Badge>
                ),
            },
            {
                key: 'actions',
                header: '',
                width: '80px',
                render: (item: ISTPMappingRuleSet) => (
                    <div className="flex items-center gap-1">
                        <TooltipIconButton
                            tooltip={t('common.edit', 'Edit')}
                            icon={<Edit className="w-4 h-4" />}
                            onClick={() => handleEdit(item)}
                        />
                        <TooltipIconButton
                            tooltip={t('common.delete', 'Delete')}
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => handleDelete(item)}
                        />
                    </div>
                ),
            },
        ],
        [t, handleEdit, handleDelete]
    )

    return (
        <div className="space-y-4">
            <ListingHeader
                title={lobCode}
                subtitle={t(
                    'config.stp.mapping.detailDesc',
                    'Configure Sub LOB → Product → Rule Set → Transaction mappings for automated STP decisioning.'
                )}
                icon={Map}
                searchValue={searchTerm}
                onSearchChange={onSearchChange}
                searchPlaceholder={t(
                    'config.stp.mapping.searchPlaceholder',
                    'Search rule sets, products...'
                )}
                actions={[
                    {
                        key: 'new-mapping',
                        label: t(
                            'config.stp.mapping.newMapping',
                            'New Mapping'
                        ),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: handleOpenNewMapping,
                        variant: 'primary',
                    },
                ]}
            />

            {/* Summary Stats */}
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'config.stp.mapping.totalRuleSets',
                            'Total Rule Sets'
                        )}
                    </span>
                    <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                        {totalCount}
                    </span>
                </div>
            </div>

            {/* Mapping Table */}
            <DraggableTable<ISTPMappingRuleSet>
                columns={columns}
                data={data}
                keyExtractor={(item) => item.validationrulesetuid}
                loading={isLoading}
                stickyHeader
                emptyMessage={t(
                    'config.stp.mapping.noMappings',
                    'No rule set mappings found for this LOB'
                )}
                config={{
                    enableDragDrop: false,
                    enableSearch: false,
                    enableSort: true,
                    enablePagination: true,
                    enableExpandableRows: true,
                }}
                pagination={{
                    type: 'arrowpage' as const,
                    pageSize: 10,
                }}
                renderExpandedRow={(item) => {
                    const products = item.productmappings
                        .map((pm) => pm.productname)
                        .filter(Boolean)
                    const unique = [...new Set(products)]
                    if (unique.length === 0) return null
                    return (
                        <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10 p-3">
                            <div className="flex items-center gap-2 mb-2.5">
                                <Package className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wider">
                                    {t(
                                        'config.stp.mapping.allProducts',
                                        'Products'
                                    )}{' '}
                                    ({unique.length})
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {unique.map((name) => (
                                    <span
                                        key={name}
                                        className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-blue-100 dark:border-blue-900/40 text-slate-700 dark:text-slate-200"
                                    >
                                        {name}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )
                }}
            />

            {/* New Mapping Panel */}
            <NewMappingPanel
                isOpen={isNewMappingOpen}
                onClose={handleCloseNewMapping}
                lob={lobCode}
                editingItem={editingMapping}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={!!deletingItem}
                onClose={handleCloseDelete}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeleting}
                title={t('config.stp.mapping.deleteTitle', 'Delete Mapping')}
                message={t(
                    'config.stp.mapping.deleteWarning',
                    'Are you sure you want to delete this rule set mapping? This action cannot be undone.'
                )}
                details={
                    deletingItem ? (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                            {deletingItem.rulesetcode}
                        </p>
                    ) : null
                }
            />
        </div>
    )
}
