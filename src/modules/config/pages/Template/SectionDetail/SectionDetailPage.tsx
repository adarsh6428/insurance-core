import { Layers, Pencil } from 'lucide-react'
import React, { useCallback, useMemo, useState } from 'react'

import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/Button'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Table, type Column } from '@/components/ui/Table'
import { Tooltip } from '@/components/ui/Tooltip'

import { ControlEditPanel } from '../../../components/Template/ControlEditPanel'
import { getControlTypeVariant } from '../../../constants'
import type { IModuleFormMappingItem } from '../../../types/Template/template.types'
import { useSectionDetail } from './useSectionDetail'

export const SectionDetailPage: React.FC = () => {
    const {
        t,
        templateId,
        companycode,
        sectionName,
        section,
        formItems,
        isLoading,
    } = useSectionDetail()

    const [editingItem, setEditingItem] =
        useState<IModuleFormMappingItem | null>(null)
    const isPanelOpen = editingItem !== null

    const handleEditClick = useCallback((item: IModuleFormMappingItem) => {
        setEditingItem(item)
    }, [])

    const handlePanelClose = useCallback(() => {
        setEditingItem(null)
    }, [])

    const handleSaveSuccess = useCallback(() => {
        setEditingItem(null)
    }, [])

    const columns: Column<IModuleFormMappingItem>[] = useMemo(
        () => [
            {
                key: 'caption',
                header: 'Caption',
                width: '25%',
                render: (item) => (
                    <span className="font-medium text-slate-700 dark:text-slate-200 text-xs">
                        {item?.caption || (
                            <span className="text-slate-300 dark:text-slate-600">
                                —
                            </span>
                        )}
                    </span>
                ),
            },
            {
                key: 'controlid',
                header: 'Control Id',
                width: '30%',
                render: (item) => (
                    <span className="font-mono text-slate-600 dark:text-slate-300 text-xs">
                        {item?.controlid}
                    </span>
                ),
            },
            {
                key: 'controltype',
                header: 'Type',
                width: '10%',
                align: 'center',
                render: (item) => (
                    <Badge
                        variant={getControlTypeVariant(item?.controltype)}
                        size="xs"
                    >
                        {item?.controltype}
                    </Badge>
                ),
            },
            {
                key: 'parentid',
                header: 'Parent',
                width: '27%',
                hideOnMobile: true,
                render: (item) => (
                    <span className="font-mono text-slate-400 dark:text-slate-500 text-xs">
                        {item?.parentid || (
                            <span className="text-slate-300 dark:text-slate-600">
                                —
                            </span>
                        )}
                    </span>
                ),
            },
            {
                key: 'action',
                header: '',
                width: '50px',
                align: 'center',
                render: (item) => (
                    <Tooltip content="Edit control" position="top">
                        <IconButton
                            icon={<Pencil className="w-3 h-3" />}
                            variant="ghost"
                            size="sm"
                            aria-label="Edit"
                            onClick={() => handleEditClick(item)}
                        />
                    </Tooltip>
                ),
            },
        ],
        [handleEditClick]
    )

    return (
        <div className="space-y-3">
            {/* Header */}
            <ListingHeader
                title={sectionName}
                subtitle={t(
                    'config.template.detail.pageLevelControls',
                    'Page Level Controls'
                )}
                icon={Layers}
                hiddenControls={['search', 'filter']}
            />

            {/* Table — compact row padding */}
            {isLoading ? (
                <SectionLoader />
            ) : (
                <div
                    style={
                        {
                            '--ui-table-cell-padding-y': '0.35rem',
                            '--ui-table-row-height': 'auto',
                        } as React.CSSProperties
                    }
                >
                    <Table<IModuleFormMappingItem>
                        columns={columns}
                        data={formItems}
                        keyField="id"
                        variant="striped"
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'config.template.detail.noControls',
                            'No controls found for this section'
                        )}
                    />
                </div>
            )}

            {/* Control Edit SlidePanel */}
            <ControlEditPanel
                isOpen={isPanelOpen}
                onClose={handlePanelClose}
                item={editingItem}
                templateId={templateId}
                module={section?.module ?? ''}
                moduleformcode={section?.moduleformcode ?? ''}
                companycode={companycode}
                onSaveSuccess={handleSaveSuccess}
            />
        </div>
    )
}
