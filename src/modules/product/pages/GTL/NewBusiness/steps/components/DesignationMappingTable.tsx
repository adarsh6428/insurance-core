/**
 * DesignationMappingTable - Editable designation-to-SA mapping table
 *
 * Used by SATypeSelector when DESIGNATION SA type is selected.
 * Each row maps a designation string to a sum assured amount.
 */
import clsx from 'clsx'
import { Plus, Trash2 } from 'lucide-react'
import React, { useCallback } from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import type { IGTLDesignationMapping } from '../../../types/gtl.types'

interface IDesignationMappingTableProps {
    mappings: IGTLDesignationMapping[]
    onMappingsChange: (mappings: IGTLDesignationMapping[]) => void
    readOnly?: boolean
}

export const DesignationMappingTable: React.FC<
    IDesignationMappingTableProps
> = ({ mappings, onMappingsChange, readOnly }) => {
    const { t } = useTranslation()

    const handleDesignationChange = useCallback(
        (index: number, value: string) => {
            const updated = mappings.map((m, i) =>
                i === index ? { ...m, designation: value } : m
            )
            onMappingsChange(updated)
        },
        [mappings, onMappingsChange]
    )

    const handleSAChange = useCallback(
        (index: number, value: number) => {
            const updated = mappings.map((m, i) =>
                i === index ? { ...m, sumAssured: value } : m
            )
            onMappingsChange(updated)
        },
        [mappings, onMappingsChange]
    )

    const handleAddRow = useCallback(() => {
        onMappingsChange([...mappings, { designation: '', sumAssured: 0 }])
    }, [mappings, onMappingsChange])

    const handleDeleteRow = useCallback(
        (index: number) => {
            onMappingsChange(mappings.filter((_, i) => i !== index))
        },
        [mappings, onMappingsChange]
    )

    return (
        <div className="space-y-2">
            {/* Header */}
            <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium">
                    {t(
                        'gtl.wizard.plans.designationMappings',
                        'Designation Mappings'
                    )}
                </span>
                <span className="text-[10px] text-gray-400 dark:text-gray-500">
                    {mappings.length}{' '}
                    {t(
                        'gtl.wizard.plans.designationsConfigured',
                        'designations configured'
                    )}
                </span>
            </div>

            {/* Table */}
            <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                {/* Column headers */}
                <div className="grid grid-cols-[1fr_1fr_36px] bg-gray-50 dark:bg-slate-800 px-3 py-1.5 border-b border-gray-200 dark:border-slate-700">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium">
                        {t('gtl.wizard.plans.designation', 'Designation')}
                    </span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium">
                        {t('gtl.wizard.plans.sumAssured', 'Sum Assured')}
                    </span>
                    {!readOnly && <span />}
                </div>

                {/* Rows */}
                {mappings.length === 0 && (
                    <div className="px-3 py-4 text-center text-xs text-gray-400 dark:text-gray-500 italic">
                        {t(
                            'gtl.wizard.plans.noDesignations',
                            'No designations added yet. Click "Add Designation" below.'
                        )}
                    </div>
                )}

                {mappings.map((mapping, index) => (
                    <div
                        key={index}
                        className={clsx(
                            'grid px-3 py-1.5 border-b border-gray-100 dark:border-slate-700/50 items-center',
                            readOnly
                                ? 'grid-cols-[1fr_1fr]'
                                : 'grid-cols-[1fr_1fr_36px]'
                        )}
                    >
                        <input
                            type="text"
                            value={mapping.designation}
                            onChange={(e) =>
                                handleDesignationChange(index, e.target.value)
                            }
                            disabled={readOnly}
                            placeholder="e.g. Manager"
                            className="text-xs border border-gray-200 dark:border-slate-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50 mr-2"
                        />
                        <div className="flex items-center gap-1">
                            <input
                                type="number"
                                value={mapping.sumAssured || ''}
                                onChange={(e) =>
                                    handleSAChange(
                                        index,
                                        Number(e.target.value)
                                    )
                                }
                                disabled={readOnly}
                                placeholder="0"
                                className="text-xs border border-gray-200 dark:border-slate-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50 w-full"
                            />
                            {!readOnly && mapping.sumAssured > 0 && (
                                <span className="text-[9px] text-gray-400 dark:text-gray-500 whitespace-nowrap">
                                    {formatAmount(mapping.sumAssured)}
                                </span>
                            )}
                        </div>
                        {!readOnly && (
                            <IconButton
                                icon={<Trash2 />}
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteRow(index)}
                                className="text-gray-400! hover:text-red-500! hover:bg-red-50! dark:hover:bg-red-900/20!"
                                aria-label={`Delete ${mapping.designation || 'row'}`}
                            />
                        )}
                    </div>
                ))}
            </div>

            {/* Add button */}
            {!readOnly && (
                <Button
                    variant="link"
                    size="sm"
                    onClick={handleAddRow}
                    className="text-xs!"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t('gtl.wizard.plans.addDesignation', 'Add Designation')}
                </Button>
            )}
        </div>
    )
}
