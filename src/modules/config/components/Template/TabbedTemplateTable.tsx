import { ChevronRight, FileCode, Trash2 } from 'lucide-react'
import React, { useMemo } from 'react'

import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Tabs } from '@/components/ui/Tabs'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import { formatDate } from '../../utils/dateFormat'
import type { ITemplateRow } from '../../types/Template/template.types'
import type { ITabbedTemplateTableProps } from '../../types/Template/templateComponent.types'

// ─── Table config ─────────────────────────────────────────────────────────────
const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ─── Component ────────────────────────────────────────────────────────────────
export const TabbedTemplateTable: React.FC<ITabbedTemplateTableProps> =
    React.memo(
        ({
            tabs,
            activeTab,
            onTabChange,
            data,
            isLoading,
            searchTerm = '',
            onRowClick,
            onDelete,
            emptyMessage,
        }) => {
            const { t } = useTranslation()

            const columns = useMemo<IDraggableColumn<ITemplateRow>[]>(
                () => [
                    {
                        key: 'templatename',
                        header: t('config.template.name', 'Template Name'),
                        render: (item: ITemplateRow) => (
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {item.templatename}
                            </span>
                        ),
                    },
                    {
                        key: 'updateddate',
                        header: t('config.template.lastEdited', 'Last Edited'),
                        render: (item: ITemplateRow) => {
                            const date =
                                item.updateddate || item.addeddate || ''
                            const formatted = date
                                ? formatDate(String(date))
                                : '—'
                            return (
                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                    {formatted}
                                </span>
                            )
                        },
                    },
                    {
                        key: 'actions',
                        header: '',
                        align: 'right',
                        width: '6rem',
                        cellType: 'actions',
                        render: (item: ITemplateRow) => (
                            <div
                                className="flex gap-1 justify-end items-center"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {onDelete ? (
                                    <TooltipIconButton
                                        tooltip={t('common.delete', 'Delete')}
                                        icon={<Trash2 className="w-4 h-4" />}
                                        onClick={() => onDelete(item)}
                                        className="p-1.5! text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                                    />
                                ) : null}
                                {onRowClick ? (
                                    <TooltipIconButton
                                        tooltip={t('common.view', 'View')}
                                        icon={
                                            <ChevronRight className="w-4 h-4" />
                                        }
                                        onClick={() => onRowClick(item)}
                                        className="p-1.5! text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                                    />
                                ) : null}
                            </div>
                        ),
                    },
                ],
                [t, onRowClick, onDelete]
            )

            const searchKeys = useMemo<string[]>(() => ['templatename'], [])

            return (
                <div>
                    {/* Sub-tabs — always visible, never scrolls */}
                    {tabs.length > 1 ? (
                        <div className="pb-3">
                            <Tabs
                                tabs={tabs}
                                activeTab={activeTab}
                                onChange={onTabChange}
                                variant="pills"
                                size="sm"
                            />
                        </div>
                    ) : null}

                    {/* Table — scrollable with capped height */}
                    <div className="max-h-[calc(100vh-280px)] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
                        <DraggableTable<ITemplateRow>
                            columns={columns}
                            data={data}
                            keyExtractor={(item) => item.templateuid}
                            config={TABLE_CONFIG}
                            pagination={PAGINATION_CONFIG}
                            loading={isLoading}
                            searchTerm={searchTerm}
                            searchKeys={searchKeys}
                            stickyHeader
                            onRowClick={onRowClick}
                            emptyMessage={
                                emptyMessage ??
                                t(
                                    'config.template.noTemplates',
                                    'No templates found'
                                )
                            }
                            emptyIcon={
                                <FileCode className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                            }
                        />
                    </div>
                </div>
            )
        }
    )

TabbedTemplateTable.displayName = 'TabbedTemplateTable'
