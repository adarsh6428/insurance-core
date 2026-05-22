import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { FileText, Settings } from 'lucide-react'
import { FormProvider } from 'react-hook-form'

import { Accordion, AccordionItem, Button } from '@/components/ui'
import { DraggableTable } from '@/components/ui/DraggableTable/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import { useCreateParameterSet } from '../../../../hooks/STPRules/useCreateParameterSet'
import type { ICreateParameterSetPanelProps } from '../../../../types/STPRules/medicalGrid.types'

import { DependencyFieldsSection } from './DependencyFieldsSection'

// ============ Section Header ============

function SectionHeader({
    icon: Icon,
    title,
    subtitle,
}: {
    icon: LucideIcon
    title: string
    subtitle: string
}) {
    return (
        <div className="flex items-center gap-3">
            <div className="rounded-lg flex items-center justify-center w-7 h-7 bg-slate-100 dark:bg-slate-700">
                <Icon className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-display tracking-tight">
                    {title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {subtitle}
                </p>
            </div>
        </div>
    )
}

// ============ Main Component ============

export function CreateParameterSetPanel({
    isOpen,
    onClose,
    lob,
    editingSet,
}: ICreateParameterSetPanelProps) {
    const { t } = useTranslation()
    const panel = useCreateParameterSet(lob, isOpen, onClose, editingSet)

    const hasData = panel.valueTableColumns.length > 0

    // Build DraggableTable columns from valueTableColumns — same as RuleSetupTab
    const valueTableDraggableColumns = useMemo<
        IDraggableColumn<Record<string, string>>[]
    >(
        () =>
            panel.valueTableColumns.map((col) => {
                const header = col.label

                switch (col.controlType) {
                    case 'Dropdown':
                        return {
                            key: col.label,
                            header,
                            minWidth: '160px',
                            cellType: 'select' as const,
                            options: [],
                        }
                    case 'Number':
                        return {
                            key: col.label,
                            header,
                            minWidth: '160px',
                            cellType: 'input' as const,
                            inputType: 'number' as const,
                        }
                    case 'Date':
                    case 'DOB':
                    case 'Text':
                    default:
                        return {
                            key: col.label,
                            header,
                            minWidth: '160px',
                            cellType: 'input' as const,
                            inputType: 'text' as const,
                        }
                }
            }),
        [panel.valueTableColumns]
    )

    // Value table rows
    const [valueTableRows, setValueTableRows] = useState<
        Record<string, string>[]
    >([])

    // When columns arrive, populate rows from editingSet.metadata or seed empty row
    useEffect(() => {
        if (hasData && valueTableRows.length === 0) {
            if (editingSet?.metadata?.length) {
                // Edit mode — bind existing metadata rows
                const rows = editingSet.metadata.map((row, i) => {
                    const mapped: Record<string, string> = {
                        _id: `row-${i + 1}`,
                    }
                    for (const col of panel.valueTableColumns) {
                        mapped[col.label] = String(row[col.label] ?? '')
                    }
                    return mapped
                })
                setValueTableRows(rows)
            } else {
                // Create mode — seed one empty row
                const emptyRow = panel.valueTableColumns.reduce(
                    (acc, col) => ({ ...acc, [col.label]: '' }),
                    { _id: 'row-1' } as Record<string, string>
                )
                setValueTableRows([emptyRow])
            }
        }
    }, [hasData, panel.valueTableColumns, editingSet])

    // Reset on panel close
    useEffect(() => {
        if (!isOpen) {
            setValueTableRows([])
        }
    }, [isOpen])

    const keyExtractor = useCallback(
        (item: Record<string, string>) => item._id ?? '',
        []
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                panel.isEditMode
                    ? t(
                          'config.stp.medicalGrid.editParameterSet',
                          'Edit Parameter Set'
                      )
                    : t(
                          'config.stp.medicalGrid.newParameterSet',
                          'New Parameter Set'
                      )
            }
            headerIcon={<Settings className="w-5 h-5" />}
            size="full"
            className="w-screen md:w-[90vw]"
            contentClassName="px-4 sm:px-6 lg:px-5 py-6"
            footer={
                <div className="flex items-center justify-end gap-2.5 w-full">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...panel.form}>
                <div className="space-y-3">
                    {/* ============ Section 1: Parameter Set ============ */}
                    <AccordionItem
                        id="parameterSet"
                        isOpen
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 shadow-xs overflow-hidden"
                        headerClassName="px-4 py-3"
                        bodyClassName="px-4 pb-4"
                        header={
                            <SectionHeader
                                icon={FileText}
                                title={t(
                                    'config.stp.medicalGrid.parameterSet',
                                    'Parameter Set'
                                )}
                                subtitle={t(
                                    'config.stp.medicalGrid.parameterSetDesc',
                                    'Define the name and parameters for this set'
                                )}
                            />
                        }
                    >
                        <div className="space-y-4">
                            <RHFTextInput
                                name="setName"
                                label={t(
                                    'config.stp.medicalGrid.parameterSetName',
                                    'Parameter Set Name'
                                )}
                                placeholder={t(
                                    'config.stp.medicalGrid.enterParameterSetName',
                                    'Enter parameter set name'
                                )}
                                required
                                size="sm"
                            />

                            <DependencyFieldsSection panel={panel} />
                        </div>
                    </AccordionItem>

                    {/* ============ Section 2: Value Table — same as RuleSetupTab ============ */}
                    {hasData ? (
                        <Accordion
                            defaultOpen={['value-table']}
                            className="space-y-3"
                        >
                            {({ isOpen: isAccOpen, toggle }) => (
                                <AccordionItem
                                    id="value-table"
                                    isOpen={isAccOpen('value-table')}
                                    onToggle={() => toggle('value-table')}
                                    className="rounded-xl border border-slate-200 dark:border-slate-700 border-l-2 border-l-emerald-400/60 bg-white dark:bg-slate-900/40 overflow-hidden"
                                    headerClassName="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                    bodyClassName="px-4 pb-4"
                                    header={
                                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                                            {t(
                                                'config.stp.medicalGrid.parameterValueTable',
                                                'Parameter Value Table'
                                            )}
                                        </span>
                                    }
                                >
                                    <DraggableTable<Record<string, string>>
                                        columns={valueTableDraggableColumns}
                                        data={valueTableRows}
                                        keyExtractor={keyExtractor}
                                        onSave={panel.handleSaveValueTable}
                                        config={{
                                            enableAddRow: true,
                                            enableDeleteRow: true,
                                            enableUpload: true,
                                            enableDownload: true,
                                            enableSave: true,
                                            saveButtonLabel: t(
                                                'config.stp.medicalGrid.saveValueTable',
                                                'Save Value Table'
                                            ),
                                        }}
                                        emptyMessage={t(
                                            'config.stp.medicalGrid.noValuesYet',
                                            'No rows yet. Click "Add Row" to get started.'
                                        )}
                                        downloadFileName="parameter-values.xlsx"
                                    />
                                </AccordionItem>
                            )}
                        </Accordion>
                    ) : (
                        <div className="rounded-xl border border-slate-200/60 dark:border-slate-700/40 border-l-2 border-l-slate-300/50 bg-slate-50/60 dark:bg-slate-900/20 px-4 py-3">
                            <span className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                                {t(
                                    'config.stp.medicalGrid.parameterValueTable',
                                    'Parameter Value Table'
                                )}
                            </span>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                {t(
                                    'config.stp.medicalGrid.valueTableDesc',
                                    'Create parameter table first to populate values'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
