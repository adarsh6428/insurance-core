import {
    FolderPlus,
    ArrowRight,
    ArrowLeft,
    Save,
    Layers,
    ListChecks,
} from 'lucide-react'
import React, { memo, useMemo } from 'react'

import { SlidePanel, Button, DraggableTable } from '@/components/ui'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { VariesOnEditor } from '@/modules/config/components/Formula/FormulaListComponents'
import {
    useAddGroupPanel,
    type IFormulaRow,
} from '@/modules/config/hooks/useAddGroupPanel'
import type { IAddGroupPanelProps } from '@/modules/config/types'

export type { IAddGroupPanelProps } from '@/modules/config/types'

// ============================================================================
// Constants
// ============================================================================

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: true,
    enableSave: false,
    enablePagination: true,
}

// ============================================================================
// Component
// ============================================================================

export const AddGroupPanel: React.FC<IAddGroupPanelProps> = memo(
    ({ isOpen, onClose, apiParams, activeTab }) => {
        const {
            steps,
            currentStep,
            visitedSteps,
            handleStepClick,
            handleNext,
            handleBack,
            variesOnItems,
            setVariesOnItems,
            variesOnKeywordOptions,
            formulaRows,
            selectedFormulaIds,
            handleToggleFormula,
            handleToggleAll,
            isLoadingFormulas,
            totalFormulaCount,
            handleSave,
            isSaving,
            handleReset,
            t,
        } = useAddGroupPanel(apiParams, isOpen, onClose, activeTab)

        // Selection state
        const allSelected =
            formulaRows.length > 0 &&
            selectedFormulaIds.size === formulaRows.length
        const someSelected =
            selectedFormulaIds.size > 0 &&
            selectedFormulaIds.size < formulaRows.length

        // ── Table columns: checkbox + keyword + formula ──
        const columns: IDraggableColumn<IFormulaRow>[] = useMemo(
            () => [
                {
                    key: '_select',
                    header: (
                        <Checkbox
                            checked={allSelected}
                            indeterminate={someSelected}
                            onChange={() => handleToggleAll(!allSelected)}
                            aria-label={t('common.selectAll', 'Select all')}
                            size="sm"
                        />
                    ),
                    width: '44px',
                    align: 'center' as const,
                    render: (item) => (
                        <Checkbox
                            checked={selectedFormulaIds.has(item.id)}
                            onChange={() => handleToggleFormula(item.id)}
                            aria-label={item.keyword}
                            size="sm"
                        />
                    ),
                },
                {
                    key: 'keyword',
                    header: t('config.formula.keyword', 'Keyword'),
                    width: '180px',
                    render: (item) => (
                        <code className="px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600">
                            {item.keyword}
                        </code>
                    ),
                },
                {
                    key: 'formula',
                    header: t('config.formula.formula', 'Formula'),
                    width: '1fr',
                    render: (item) => (
                        <code
                            className="block px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 truncate"
                            title={item.formula}
                        >
                            {item.formula || '-'}
                        </code>
                    ),
                },
            ],
            [
                t,
                allSelected,
                someSelected,
                selectedFormulaIds,
                handleToggleAll,
                handleToggleFormula,
            ]
        )

        const handleClose = () => {
            handleReset()
            onClose()
        }

        return (
            <SlidePanel
                isOpen={isOpen}
                onClose={handleClose}
                title={t('formula.addGroup', 'Add Group')}
                headerIcon={<FolderPlus className="w-4 h-4" />}
                size="wide"
                position="right"
                animation="slide-right"
                footer={
                    <div className="flex items-center justify-between">
                        <div>
                            {currentStep === 'select-formulas' ? (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<ArrowLeft className="w-3.5 h-3.5" />}
                                    onClick={handleBack}
                                >
                                    {t('common.back', 'Back')}
                                </Button>
                            ) : (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleClose}
                                >
                                    {t('common.cancel', 'Cancel')}
                                </Button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {currentStep === 'varies-on' ? (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    icon={
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    }
                                    onClick={handleNext}
                                >
                                    {t('common.next', 'Next')}
                                </Button>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    icon={<Save className="w-3.5 h-3.5" />}
                                    onClick={handleSave}
                                    disabled={
                                        selectedFormulaIds.size === 0 ||
                                        isSaving
                                    }
                                    loading={isSaving}
                                >
                                    {t(
                                        'config.formula.saveFormulas',
                                        'Save Formulas'
                                    )}
                                </Button>
                            )}
                        </div>
                    </div>
                }
            >
                {/* Stepper */}
                <div className="px-4 pt-4 pb-2">
                    <StepIndicator
                        steps={steps}
                        currentStep={currentStep}
                        onStepClick={handleStepClick}
                        visitedSteps={visitedSteps}
                        variant="bar"
                        compact
                        stepIcons={{
                            'varies-on': <Layers className="w-4 h-4" />,
                            'select-formulas': (
                                <ListChecks className="w-4 h-4" />
                            ),
                        }}
                    />
                </div>

                {/* Step content */}
                <div className="flex-1 overflow-auto p-4 space-y-4">
                    {currentStep === 'varies-on' ? (
                        /* ── Step 1: VariesOn ── */
                        <VariesOnEditor
                            items={variesOnItems}
                            onChange={setVariesOnItems}
                            keywordOptions={variesOnKeywordOptions}
                            draggable
                        />
                    ) : (
                        /* ── Step 2: Formula table (keyword + formula) ── */
                        <>
                            {/* Count + selection info */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                        {t(
                                            'config.formula.totalFormulas',
                                            'Total Formulas'
                                        )}
                                        : <strong>{totalFormulaCount}</strong>
                                    </span>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {selectedFormulaIds.size}{' '}
                                        {t(
                                            'config.formula.formulasSelected',
                                            'selected'
                                        )}
                                    </p>
                                </div>
                                {selectedFormulaIds.size > 0 ? (
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        onClick={() => handleToggleAll(false)}
                                    >
                                        {t(
                                            'common.clearSelection',
                                            'Clear selection'
                                        )}
                                    </Button>
                                ) : null}
                            </div>

                            {/* Formula table */}
                            {isLoadingFormulas ? (
                                <SectionLoader size="md" padding="lg" />
                            ) : (
                                <DraggableTable<IFormulaRow>
                                    data={formulaRows}
                                    onReorder={() => {}}
                                    columns={columns}
                                    keyExtractor={(item) => item.id}
                                    config={TABLE_CONFIG}
                                    stickyHeader
                                    emptyMessage={t(
                                        'config.formula.noFormulasWithoutVariesOn',
                                        'No formulas without varies on found'
                                    )}
                                />
                            )}
                        </>
                    )}
                </div>
            </SlidePanel>
        )
    }
)

AddGroupPanel.displayName = 'AddGroupPanel'
