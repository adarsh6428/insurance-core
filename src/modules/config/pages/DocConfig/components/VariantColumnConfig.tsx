/**
 * VariantColumnConfig
 * DCDVC implementation — displays variant dynamic columns and navigates to DCSP.
 */

import { useMemo } from 'react'
import { GitBranch, ChevronLeft, Settings2 } from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useVariantColumnConfig } from '../hooks/useVariantColumnConfig'

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableSearch: false,
    enableSort: true,
}

export function VariantColumnConfig() {
    const { t } = useTranslation()

    const { docName, columnsQuery, depsQuery, handleConfigure, handleBack } =
        useVariantColumnConfig()

    const isLoading = columnsQuery.isLoading || depsQuery.isLoading
    const rows = (columnsQuery.data || []) as Record<string, unknown>[]

    // Build columns from dependency keywords + dynamic data
    const tableColumns: IDraggableColumn<Record<string, unknown>>[] =
        useMemo(() => {
            if (rows.length === 0) return []
            const keySet = new Set<string>()
            for (const row of rows) {
                for (const key of Object.keys(row)) {
                    keySet.add(key)
                }
            }
            return [
                ...Array.from(keySet).map((key) => ({
                    key,
                    header: key,
                    sortable: true,
                    minWidth: '160px',
                    render: (item: Record<string, unknown>) => {
                        const val = item[key]
                        if (val === null || val === undefined) {
                            return <span className="text-slate-400">—</span>
                        }
                        return (
                            <span className="text-xs text-slate-700 dark:text-slate-300">
                                {String(val)}
                            </span>
                        )
                    },
                })),
                {
                    key: '_actions',
                    header: '',
                    width: '50px',
                    render: (item: Record<string, unknown>) => (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleConfigure(item)
                            }}
                            title={t('config.docConfig.configure', 'Configure')}
                        >
                            <Settings2 className="w-4 h-4 text-primary-500" />
                        </Button>
                    ),
                },
            ]
        }, [rows, handleConfigure, t])

    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'back',
                label: t('common.back', 'Back'),
                icon: <ChevronLeft className="w-4 h-4" />,
                onClick: handleBack,
                variant: 'outline' as const,
            },
        ],
        [t, handleBack]
    )

    return (
        <div className="space-y-0">
            <ListingHeader
                title={t(
                    'config.docConfig.variantColumns',
                    'Variant Column Configuration'
                )}
                subtitle={docName}
                icon={GitBranch}
                actions={headerActions}
                hiddenControls={['search', 'filter', 'sort']}
            />

            <div className="bg-white dark:bg-slate-800">
                {isLoading ? (
                    <SectionLoader />
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <GitBranch className="w-10 h-10 mb-2 opacity-40" />
                        <p className="text-sm">
                            {t(
                                'config.docConfig.noVariantData',
                                'No variant data configured yet'
                            )}
                        </p>
                    </div>
                ) : (
                    <DraggableTable<Record<string, unknown>>
                        columns={tableColumns}
                        data={rows}
                        keyExtractor={(item) =>
                            String(
                                item.configdocvariantid ?? rows.indexOf(item)
                            )
                        }
                        config={TABLE_CONFIG}
                        pagination={{
                            type: 'arrowpage',
                            pageSize: 10,
                            showPageSize: true,
                        }}
                        className="text-sm"
                    />
                )}
            </div>
        </div>
    )
}
