import { FileCode, Search } from 'lucide-react'
import React, { useState } from 'react'

import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Input } from '@/components/ui/form-inputs/Input'
import { useTranslation } from '@/context/LanguageContext'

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

// ─── Props ────────────────────────────────────────────────────────────────────
export interface ITemplateDataTableProps<T extends Record<string, unknown>> {
    columns: IDraggableColumn<T>[]
    data: T[]
    isLoading: boolean
    keyExtractor: (item: T, index: number) => string
    searchKeys?: string[]
    emptyMessage?: string
    /** Action buttons rendered above the table (right-aligned) */
    actions?: React.ReactNode
    /** Called when any table row is clicked */
    onRowClick?: (item: T) => void
}

// ─── Component ────────────────────────────────────────────────────────────────
export const TemplateDataTable = React.memo(
    <T extends Record<string, unknown>>({
        columns,
        data,
        isLoading,
        keyExtractor,
        searchKeys = [],
        emptyMessage,
        actions,
        onRowClick,
    }: ITemplateDataTableProps<T>) => {
        const { t } = useTranslation()
        const [searchTerm, setSearchTerm] = useState('')

        return (
            <div className="space-y-3">
                {/* Toolbar: Search + Actions */}
                <div className="flex items-center justify-between gap-3">
                    <div className="w-64">
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t('common.search', 'Search...')}
                            size="sm"
                            leftIcon={
                                <Search className="w-4 h-4 text-slate-400" />
                            }
                        />
                    </div>
                    {actions ? (
                        <div className="flex items-center gap-2">{actions}</div>
                    ) : null}
                </div>

                {/* Table */}
                <div className="max-h-[calc(100vh-320px)] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
                    <DraggableTable<T>
                        columns={columns}
                        data={data}
                        keyExtractor={(item) => keyExtractor(item, 0)}
                        config={TABLE_CONFIG}
                        pagination={PAGINATION_CONFIG}
                        loading={isLoading}
                        searchTerm={searchTerm}
                        searchKeys={searchKeys}
                        stickyHeader
                        onRowClick={onRowClick}
                        emptyMessage={
                            emptyMessage ??
                            t('config.template.detail.noData', 'No data found')
                        }
                        emptyIcon={
                            <FileCode className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                        }
                    />
                </div>
            </div>
        )
    }
) as <T extends Record<string, unknown>>(
    props: ITemplateDataTableProps<T>
) => React.ReactElement
;(TemplateDataTable as React.FC).displayName = 'TemplateDataTable'
