/**
 * Partner Mapping View
 * Shows Key Name / Nvest Value / Partner Value mapping for a selected API
 */

import { useMemo } from 'react'
import { Users, Save, Upload, Download, Plus, Trash2 } from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Button, Tooltip } from '@/components/ui'
import { IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { usePartnerMappingView } from './hooks/usePartnerMappingView'
import type { PartnerMappingRow } from '../../types/apiConfig/apiConfig.types'

export function PartnerMappingView() {
    const {
        t,
        apiDisplayName,
        rows,
        isLoading,
        isSaving,
        handleCellChange,
        handleAddRow,
        handleDelete,
        handleReorder,
        handleSave,
        handleDownload,
        handleUpload,
        handleFileChange,
        fileInputRef,
    } = usePartnerMappingView()

    // ============ Columns ============
    const columns: DraggableColumn<PartnerMappingRow>[] = useMemo(
        () => [
            {
                key: 'keyname',
                header: t(
                    'config.apiConfig.partnerMapping.keyName',
                    'Key Name'
                ),
                cellType: 'input' as const,
                inputType: 'text',
                placeholder: t(
                    'config.apiConfig.partnerMapping.keyNamePlaceholder',
                    'Key Name'
                ),
                minWidth: '200px',
                onCellChange: handleCellChange,
            },
            {
                key: 'keyvalue',
                header: t(
                    'config.apiConfig.partnerMapping.nvestValue',
                    'Nvest Value'
                ),
                cellType: 'input' as const,
                inputType: 'text',
                placeholder: t(
                    'config.apiConfig.partnerMapping.nvestValuePlaceholder',
                    'Nvest Value'
                ),
                minWidth: '200px',
                onCellChange: handleCellChange,
            },
            {
                key: 'partnervalue',
                header: t(
                    'config.apiConfig.partnerMapping.partnerValue',
                    'Partner Value'
                ),
                cellType: 'input' as const,
                inputType: 'text',
                placeholder: t(
                    'config.apiConfig.partnerMapping.partnerValuePlaceholder',
                    'Partner Value'
                ),
                minWidth: '200px',
                onCellChange: handleCellChange,
            },
            {
                key: 'actions',
                header: '',
                align: 'center' as const,
                width: '90px',
                render: (item: PartnerMappingRow) => {
                    const idx = rows.findIndex((r) => r.id === item.id)
                    const actions = [
                        {
                            icon: Plus,
                            label: t(
                                'config.apiConfig.partnerMapping.addRowBelow',
                                'Add row below'
                            ),
                            onClick: () => handleAddRow(idx),
                        },
                        {
                            icon: Trash2,
                            label: t(
                                'config.apiConfig.partnerMapping.deleteRow',
                                'Delete row'
                            ),
                            onClick: () => handleDelete(item.id),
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
        [t, handleCellChange, handleAddRow, handleDelete, rows]
    )

    return (
        <div className="space-y-2">
            <Input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
            />
            <div className="flex items-center justify-between">
                <ListingHeader
                    title={t(
                        'config.apiConfig.partnerMapping.title',
                        'Partner Mapping'
                    )}
                    subtitle={apiDisplayName}
                    icon={Users}
                    actions={[]}
                />
                <div className="flex items-center gap-1.5 sm:gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Upload className="w-3.5 h-3.5" />}
                        className="rounded-lg font-semibold text-xs"
                        onClick={handleUpload}
                    >
                        {t('config.apiConfig.partnerMapping.upload', 'Upload')}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Download className="w-3.5 h-3.5" />}
                        className="rounded-lg font-semibold text-xs"
                        onClick={handleDownload}
                    >
                        {t(
                            'config.apiConfig.partnerMapping.download',
                            'Download'
                        )}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Save className="w-3.5 h-3.5" />}
                        className="rounded-lg font-semibold text-xs"
                        onClick={handleSave}
                        loading={isSaving}
                    >
                        {t('config.apiConfig.partnerMapping.save', 'Save')}
                    </Button>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                {isLoading ? (
                    <SectionLoader />
                ) : (
                    <DraggableTable<PartnerMappingRow>
                        columns={columns}
                        data={rows}
                        keyExtractor={(item) => item.id}
                        onReorder={handleReorder}
                        emptyMessage={t(
                            'config.apiConfig.partnerMapping.noRows',
                            'No partner mapping rows. Click + to add a row.'
                        )}
                        config={{
                            enableDragDrop: false,
                            enableArrowReorder: false,
                            enableSequenceInput: false,
                            enablePagination: true,
                        }}
                    />
                )}
            </div>
        </div>
    )
}
