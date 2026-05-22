import { Table2, X } from 'lucide-react'
import React, { useState, useMemo, useCallback, useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { Select } from '@/components/ui/form-inputs/Select'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'
import { useFormulaRateTables } from '@/modules/config/hooks/useFormulaRateTables'
import { useCategorizedKeywords } from '@/modules/config/hooks/useFormulas'
import type { ITablesSlidepanelProps, RateRow } from '@/modules/config/types'

import { FormulaTextarea } from './FormulaTextarea'
import {
    FUNCTIONS,
    FUNCTION_TEMPLATES,
} from '@/modules/config/hooks/useAddFormulaForm'
import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'

export type { ITablesSlidepanelProps } from '@/modules/config/types'

// ============================================================================
// Component
// ============================================================================

export const TablesSlidepanel: React.FC<ITablesSlidepanelProps> = React.memo(
    ({ isOpen, onClose, apiParams, onInsertTable }) => {
        const { t } = useTranslation()
        const [editorValue, setEditorValue] = useState('')
        const [tableSearch, setTableSearch] = useState('')
        const editorRef = useRef<ICodeEditorHandle>(null)

        // Load keywords directly — same API as AddFormula uses
        const { lookups: keywordLookups, categorizedData } =
            useCategorizedKeywords(apiParams, isOpen)

        const {
            dropdownOptions,
            isLoadingList,
            selectedTable,
            handleSelectTable,
            rateTableData,
            isLoadingData,
        } = useFormulaRateTables(apiParams)

        // ── Dynamic columns from rate data ──

        const columns = useMemo<IDraggableColumn<RateRow>[]>(() => {
            if (!rateTableData?.ratedata?.length) return []
            const firstRow = rateTableData.ratedata[0]
            return Object.keys(firstRow)
                .filter((k) => k !== 'rowid')
                .map((key) => ({
                    key,
                    header: key,
                    minWidth: '100px',
                    render: (item: RateRow) => (
                        <span
                            className="cursor-pointer hover:text-primary-600 dark:hover:text-primary-400 transition-colors whitespace-nowrap"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleCellClick(String(item[key] ?? ''))
                            }}
                            title={t(
                                'config.formula.clickToInsert',
                                'Click to insert into editor'
                            )}
                        >
                            {String(item[key] ?? '')}
                        </span>
                    ),
                }))
        }, [rateTableData, t])

        const rows = useMemo<RateRow[]>(
            () => rateTableData?.ratedata ?? [],
            [rateTableData]
        )

        // ── Handlers ──

        const handleInsertOperator = useCallback((op: string) => {
            const editor = editorRef.current
            const insertion =
                FUNCTION_TEMPLATES[op] ??
                (FUNCTIONS.includes(op) ? `${op}()` : op)
            if (editor) {
                editor.insertText(insertion)
            } else {
                setEditorValue((prev) => prev + insertion)
            }
        }, [])

        const handleCellClick = useCallback((value: string) => {
            const editor = editorRef.current
            if (editor) {
                editor.insertText(value)
            } else {
                setEditorValue((prev) => prev + value)
            }
        }, [])

        const handleAdd = useCallback(() => {
            if (editorValue.trim()) {
                onInsertTable(editorValue.trim())
                setEditorValue('')
                editorRef.current?.clear()
                onClose()
            }
        }, [editorValue, onInsertTable, onClose])

        const handleClear = useCallback(() => {
            setEditorValue('')
            editorRef.current?.clear()
        }, [])

        return (
            <SlidePanel
                isOpen={isOpen}
                onClose={onClose}
                title={t('config.formula.tables', 'Tables')}
                subtitle={t(
                    'config.formula.buildFormulaFromTable',
                    'Build formula using rate table data'
                )}
                headerIcon={<Table2 className="w-5 h-5" />}
                size="full"
                position="right"
            >
                <div className="flex flex-col h-full overflow-hidden">
                    {/* ── Top: Formula Editor + Clear/Add ── */}
                    <div className="px-4 py-3 space-y-2 shrink-0">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                {t(
                                    'config.formula.formulaEditor',
                                    'Formula Editor'
                                )}
                            </h4>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    icon={<X />}
                                    onClick={handleClear}
                                    disabled={!editorValue.trim()}
                                >
                                    {t('common.clear', 'Clear')}
                                </Button>
                                <Button
                                    variant="primary"
                                    size="xs"
                                    onClick={handleAdd}
                                    disabled={!editorValue.trim()}
                                >
                                    {t(
                                        'config.formula.addToFormula',
                                        'Add to Formula'
                                    )}
                                </Button>
                            </div>
                        </div>

                        <FormulaTextarea
                            value={editorValue}
                            onChange={setEditorValue}
                            editorRef={editorRef}
                            onInsertOperator={handleInsertOperator}
                            lookups={keywordLookups}
                            categorizedData={categorizedData}
                            functionSets={['js', 'csharp']}
                        />
                    </div>

                    {/* ── Middle: ListingHeader with dropdown + search ── */}
                    <div className="shrink-0 px-4">
                        <ListingHeader
                            title={t(
                                'config.formula.rateTableData',
                                'Rate Table Data'
                            )}
                            icon={Table2}
                            searchValue={tableSearch}
                            onSearchChange={setTableSearch}
                            searchPlaceholder={t(
                                'config.formula.searchTableData',
                                'Search table data...'
                            )}
                            hiddenControls={['filter', 'sort']}
                            actions={[
                                {
                                    key: 'dropdown',
                                    label: '',
                                    onClick: () => {},
                                    render: () => (
                                        <div className="w-56">
                                            <Select
                                                options={dropdownOptions}
                                                value={
                                                    selectedTable?.ratetabletypeuid ??
                                                    ''
                                                }
                                                onChange={(val) =>
                                                    handleSelectTable(
                                                        val as string
                                                    )
                                                }
                                                placeholder={
                                                    isLoadingList
                                                        ? t(
                                                              'common.loading',
                                                              'Loading...'
                                                          )
                                                        : t(
                                                              'config.formula.selectRateTable',
                                                              'Select...'
                                                          )
                                                }
                                                size="sm"
                                                searchable
                                                clearable
                                                disabled={isLoadingList}
                                                className="!h-8"
                                            />
                                        </div>
                                    ),
                                },
                            ]}
                        />
                    </div>

                    {/* ── Bottom: Rate table data (only this scrolls) ── */}
                    <div className="flex-1 min-h-0 overflow-auto scrollbar-hide px-4 pt-3 pb-2">
                        {selectedTable ? (
                            <DraggableTable<RateRow>
                                columns={columns}
                                data={rows}
                                keyExtractor={(item) =>
                                    String(
                                        (item.rowid as number) ?? Math.random()
                                    )
                                }
                                loading={isLoadingData}
                                emptyMessage={t(
                                    'config.formula.noRateData',
                                    'No rate data available'
                                )}
                                emptyIcon={<Table2 />}
                                stickyHeader
                                searchTerm={tableSearch}
                                config={{
                                    enablePagination: true,
                                }}
                                pagination={{
                                    pageSize: 10,
                                    showPageSize: true,
                                    pageSizeOptions: [10, 25, 50],
                                }}
                            />
                        ) : null}
                    </div>
                </div>
            </SlidePanel>
        )
    }
)

TablesSlidepanel.displayName = 'TablesSlidepanel'
