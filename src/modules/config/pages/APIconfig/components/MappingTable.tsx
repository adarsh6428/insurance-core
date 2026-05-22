/**
 * MappingTable - Config-driven generic table for API mapping rows
 */

import { useMemo } from 'react'
import { Plus, Trash2, Settings2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { Switch, Select, Tooltip } from '@/components/ui'
import { SearchableSelect } from '@/components/ui/form-inputs/SearchableSelect'
import { IconButton } from '@/components/ui/Button'
import type {
    MappingColumnDef,
    TabConfig,
    OptionMap,
    BaseRow,
} from '../../../types/apiConfig/apiConfig.types'

export function MappingTable<T extends BaseRow>({
    config,
    rows,
    options,
    onChange,
    onReorder,
    onDelete,
    onAddRow,
    searchTerm,
    onSearchChange,
}: {
    config: TabConfig
    rows: T[]
    options: OptionMap
    onChange: (item: T, key: string, newValue: string) => void
    onReorder: (items: T[]) => void
    onDelete: (id: string) => void
    onAddRow?: (afterIndex: number) => void
    searchTerm?: string
    onSearchChange?: (value: string) => void
}) {
    const { t } = useTranslation()
    const columns: DraggableColumn<T>[] = useMemo(() => {
        const cols: DraggableColumn<T>[] = config.columns.map(
            (def: MappingColumnDef) => {
                if (def.cellType === 'switch') {
                    return {
                        key: def.key,
                        header: def.header,
                        align: 'center' as const,
                        width: def.width || '100px',
                        render: (item: T) => (
                            <div className="flex justify-center">
                                <Switch
                                    checked={Boolean(
                                        (item as Record<string, unknown>)[
                                            def.key
                                        ]
                                    )}
                                    onChange={(checked: boolean) =>
                                        onChange(item, def.key, String(checked))
                                    }
                                    size="sm"
                                />
                            </div>
                        ),
                    }
                }

                if (def.cellType === 'creatable-select') {
                    const creatableOptions =
                        (def.optionsKey ? options[def.optionsKey] : []) || []
                    return {
                        key: def.key,
                        header: def.header,
                        minWidth: def.minWidth,
                        render: (item: T) => (
                            <SearchableSelect
                                value={String(
                                    (item as Record<string, unknown>)[
                                        def.key
                                    ] ?? ''
                                )}
                                onChange={(value) =>
                                    onChange(item, def.key, String(value))
                                }
                                options={creatableOptions}
                                placeholder={def.placeholder}
                                size="sm"
                                creatable
                            />
                        ),
                    }
                }

                if (def.cellType === 'select') {
                    const selectOptions =
                        (def.optionsKey ? options[def.optionsKey] : []) || []
                    if (def.dropdownMinWidth) {
                        return {
                            key: def.key,
                            header: def.header,
                            minWidth: def.minWidth,
                            render: (item: T) => (
                                <Select
                                    value={String(
                                        (item as Record<string, unknown>)[
                                            def.key
                                        ] ?? ''
                                    )}
                                    onChange={(value) =>
                                        onChange(item, def.key, String(value))
                                    }
                                    options={selectOptions}
                                    placeholder={def.placeholder}
                                    size="sm"
                                    minWidth={def.dropdownMinWidth}
                                    searchable={false}
                                />
                            ),
                        }
                    }
                    return {
                        key: def.key,
                        header: def.header,
                        cellType: 'select' as const,
                        options: selectOptions,
                        placeholder: def.placeholder,
                        minWidth: def.minWidth,
                        onCellChange: onChange,
                    }
                }

                return {
                    key: def.key,
                    header: def.header,
                    cellType: 'input' as const,
                    inputType: 'text',
                    placeholder: def.placeholder,
                    minWidth: def.minWidth,
                    onCellChange: onChange,
                }
            }
        )

        const actionBtnClass =
            'p-1.5! rounded-md! w-auto! h-auto! text-gray-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!'

        if (config.actionsType === 'property' && onAddRow) {
            cols.push({
                key: 'actions',
                header: '',
                align: 'center' as const,
                width: '120px',
                render: (item: T) => {
                    const idx = rows.findIndex((r) => r.id === item.id)
                    const actions = [
                        {
                            icon: Settings2,
                            label: t(
                                'config.apiConfig.mapping.settings',
                                'Settings'
                            ),
                            onClick: () => void item.id,
                        },
                        {
                            icon: Plus,
                            label: t(
                                'config.apiConfig.mapping.addRowBelow',
                                'Add row below'
                            ),
                            onClick: () => onAddRow(idx),
                        },
                        {
                            icon: Trash2,
                            label: t(
                                'config.apiConfig.mapping.deleteRow',
                                'Delete row'
                            ),
                            onClick: () => onDelete(item.id),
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
                                        className={actionBtnClass}
                                    />
                                </Tooltip>
                            ))}
                        </div>
                    )
                },
            })
        } else {
            const deleteLabel = t(
                'config.apiConfig.mapping.deleteRow',
                'Delete row'
            )
            cols.push({
                key: 'actions',
                header: '',
                align: 'center' as const,
                width: '50px',
                render: (item: T) => (
                    <Tooltip content={deleteLabel}>
                        <IconButton
                            icon={
                                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            }
                            aria-label={deleteLabel}
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                onDelete(item.id)
                            }}
                            className={actionBtnClass}
                        />
                    </Tooltip>
                ),
            })
        }

        return cols
    }, [config, options, onChange, onDelete, onAddRow, rows, t])

    return (
        <DraggableTable<T>
            columns={columns}
            data={rows}
            keyExtractor={(item) => item.id}
            onReorder={onReorder}
            searchTerm={searchTerm}
            onSearchChange={onSearchChange}
            searchKeys={['keyname', 'keyvalue', 'condition'] as (keyof T)[]}
            emptyMessage={t(
                'config.apiConfig.mapping.noRows',
                'No mapping rows. Click Add Row to begin.'
            )}
            config={{
                enableDragDrop: config.enableDragDrop,
                enableArrowReorder: false,
                enableSequenceInput: false,
                enablePagination: true,
            }}
        />
    )
}
