/**
 * RateTableSidePanel - Multi-step form for creating/editing rate tables
 *
 * Steps:
 *  1. Select Template / Add Fields
 *  2. Sequence Fields
 *  3. Upload Data
 */

import { FormProvider } from 'react-hook-form'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { Button } from '@/components/ui/Button'
import type { RateTableFormProps } from '../../types/RateTable/RateTableStepper.types'
import SequenceFieldsStep from './steps/SequenceFieldsStep'
import SelectTemplateStep from './steps/SelectTemplateStep'
import UploadDataStep from './steps/UploadDataStep'
import RateTableDataPanel from './RateTableDataPanel'
import { Table2 } from 'lucide-react'
import { STEP_ICONS, STEPS } from './stepsConstant'
import { useRateTableSidePanel } from './useRateTableSidePanel'
import clsx from 'clsx'

export default function RateTableSidePanel({
    isOpen,
    onClose,
    editingRateTable,
    panelMode = 'add',
    source,
    editableby,
}: RateTableFormProps) {
    const {
        t,
        form,
        isEditMode,
        currentStep,
        savedRateTableId,
        step2RefreshKey,
        step3RefreshKey,
        visitedSteps,
        isDataPanelOpen,
        setIsDataPanelOpen,
        showViewRateTable,
        setShowViewRateTable,
        uploadDetailUid,
        setUploadDetailUid,
        uploadOnly,
        viewMode,
        setViewMode,
        visibleSteps,
        currentIndex,
        isLastStep,
        isSaving,
        rateTableId,
        handleNext,
        handleSaveAndContinue,
        handleStepClick,
        handleJumpToUpload,
        handleClose,
    } = useRateTableSidePanel({ onClose, editingRateTable, panelMode, source })

    const { getValues } = form

    const renderStepContent = () => (
        <>
            <div
                className={
                    currentStep !== 'select-template' ? 'hidden' : undefined
                }
            >
                <SelectTemplateStep
                    editingRateTable={editingRateTable}
                    panelMode={panelMode}
                    onJumpToUpload={handleJumpToUpload}
                />
            </div>
            {currentStep === 'sequence-fields' && (
                <SequenceFieldsStep
                    key={`seq-${step2RefreshKey}`}
                    savedRateTableId={savedRateTableId}
                    editingRateTable={editingRateTable}
                    onGoToStep={handleStepClick}
                />
            )}
            {currentStep === 'upload-data' && (
                <UploadDataStep
                    key={`upload-${step3RefreshKey}`}
                    savedRateTableId={savedRateTableId}
                    editingRateTable={editingRateTable}
                    onViewRateTableToggle={setShowViewRateTable}
                    onUploadIdsChange={(ids) =>
                        setUploadDetailUid(ids.ratetabledetailuid)
                    }
                    panelMode={panelMode}
                    editableby={editableby}
                />
            )}
        </>
    )

    return (
        <FormProvider {...form}>
            <>
                <SlidePanel
                    isOpen={isOpen}
                    onClose={handleClose}
                    title={
                        panelMode === 'view'
                            ? t(
                                  'config.rateTables.viewRateTable',
                                  'View Rate Table'
                              )
                            : panelMode === 'upload'
                              ? t('config.rateTables.uploadData', 'Upload Data')
                              : panelMode === 'bulkReplace'
                                ? t(
                                      'config.rateTables.bulkReplace',
                                      'Bulk Replace'
                                  )
                                : panelMode === 'copy'
                                  ? t(
                                        'config.rateTables.copyRateTable',
                                        'Copy Rate Table'
                                    )
                                  : isEditMode
                                    ? t(
                                          'config.rateTables.editRateTable',
                                          'Edit Rate Table'
                                      )
                                    : t(
                                          'config.rateTables.addRateTable',
                                          'Add New Rate Table'
                                      )
                    }
                    size="full"
                    className="w-screen md:w-[98vw]"
                    contentClassName="px-4 sm:px-6 lg:px-5 py-6"
                    footer={
                        viewMode === 'card' ? null : (
                            <div className="flex flex-wrap items-center justify-between gap-2 w-full px-2 sm:px-6 py-3 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-200 dark:border-slate-700">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleClose}
                                    className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 sm:text-sm"
                                >
                                    {t('common.cancel', 'Cancel')}
                                </Button>
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                    {isLastStep &&
                                        rateTableId &&
                                        showViewRateTable && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setIsDataPanelOpen(true)
                                                }
                                                icon={
                                                    <Table2 className="w-4 h-4" />
                                                }
                                                aria-label={t(
                                                    'config.rateTables.viewRateTable',
                                                    'View Rate Table'
                                                )}
                                            >
                                                <span className="hidden sm:inline">
                                                    {t(
                                                        'config.rateTables.viewRateTable',
                                                        'View Rate Table'
                                                    )}
                                                </span>
                                            </Button>
                                        )}
                                    {!uploadOnly ? (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                const prevIndex =
                                                    currentIndex - 1
                                                if (prevIndex >= 0)
                                                    handleStepClick(
                                                        STEPS[prevIndex].id
                                                    )
                                            }}
                                            disabled={currentIndex === 0}
                                        >
                                            {t('common.previous', 'Previous')}
                                        </Button>
                                    ) : null}
                                    {!isLastStep && !uploadOnly ? (
                                        <Button
                                            variant="premium"
                                            size="sm"
                                            onClick={() =>
                                                handleSaveAndContinue()
                                            }
                                            loading={isSaving}
                                            disabled={isSaving}
                                        >
                                            <span className="hidden sm:inline">
                                                {t(
                                                    'config.rateTables.saveAndContinue',
                                                    'Save & Continue'
                                                )}
                                            </span>
                                            <span className="sm:hidden">
                                                {t('common.save', 'Save')}
                                            </span>
                                        </Button>
                                    ) : null}
                                    {!isLastStep && !uploadOnly ? (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleNext}
                                        >
                                            {t('common.next', 'Next')}
                                        </Button>
                                    ) : null}
                                </div>
                            </div>
                        )
                    }
                >
                    {/* Step Indicator */}
                    <div
                        className={clsx(
                            viewMode === 'stepper'
                                ? 'pb-3 mb-3 border-b border-slate-200 dark:border-slate-800'
                                : ''
                        )}
                    >
                        <StepIndicator
                            steps={visibleSteps}
                            currentStep={currentStep}
                            onStepClick={handleStepClick}
                            visitedSteps={visitedSteps}
                            variant="bar"
                            compact={true}
                            showViewToggle={panelMode === 'edit'}
                            viewMode={viewMode}
                            onViewModeChange={setViewMode}
                            stepIcons={STEP_ICONS}
                            renderStepContent={(stepId) => {
                                switch (stepId) {
                                    case 'select-template':
                                        return (
                                            <SelectTemplateStep
                                                editingRateTable={
                                                    editingRateTable
                                                }
                                                panelMode={panelMode}
                                                onJumpToUpload={
                                                    handleJumpToUpload
                                                }
                                            />
                                        )
                                    case 'sequence-fields':
                                        return (
                                            <SequenceFieldsStep
                                                key={`seq-${step2RefreshKey}`}
                                                savedRateTableId={
                                                    savedRateTableId
                                                }
                                                editingRateTable={
                                                    editingRateTable
                                                }
                                                onGoToStep={handleStepClick}
                                            />
                                        )
                                    case 'upload-data':
                                        return (
                                            <UploadDataStep
                                                key={`upload-${step3RefreshKey}`}
                                                savedRateTableId={
                                                    savedRateTableId
                                                }
                                                editingRateTable={
                                                    editingRateTable
                                                }
                                                onViewRateTableToggle={
                                                    setShowViewRateTable
                                                }
                                                onUploadIdsChange={(ids) =>
                                                    setUploadDetailUid(
                                                        ids.ratetabledetailuid
                                                    )
                                                }
                                                panelMode={panelMode}
                                                editableby={editableby}
                                            />
                                        )
                                    default:
                                        return null
                                }
                            }}
                            renderStepFooter={(stepId) => {
                                const stepIndex = STEPS.findIndex(
                                    (s) => s.id === stepId
                                )
                                const isLast = stepIndex === STEPS.length - 1

                                return (
                                    <>
                                        {!isLast ? (
                                            <Button
                                                variant="premium"
                                                size="sm"
                                                onClick={() =>
                                                    handleSaveAndContinue(
                                                        stepId
                                                    )
                                                }
                                                loading={isSaving}
                                                disabled={isSaving}
                                            >
                                                {t(
                                                    'config.rateTables.saveAndContinue',
                                                    'Save & Continue'
                                                )}
                                            </Button>
                                        ) : null}
                                        {isLast &&
                                        rateTableId &&
                                        showViewRateTable ? (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setIsDataPanelOpen(true)
                                                }
                                                icon={
                                                    <Table2 className="w-3.5 h-3.5" />
                                                }
                                            >
                                                {t(
                                                    'config.rateTables.viewRateTable',
                                                    'View Rate Table'
                                                )}
                                            </Button>
                                        ) : null}
                                    </>
                                )
                            }}
                        />
                    </div>

                    {/* Step Content — only in stepper mode */}
                    {viewMode === 'stepper' ? renderStepContent() : null}
                </SlidePanel>

                {/* Rate Table Data Panel */}
                {rateTableId ? (
                    <RateTableDataPanel
                        isOpen={isDataPanelOpen}
                        onClose={() => setIsDataPanelOpen(false)}
                        ratetabletypeuid={rateTableId}
                        ratetabledetailuid={
                            uploadDetailUid ??
                            editingRateTable?.ratetabledetailuid
                        }
                        ratetablename={getValues('ratetablename')}
                    />
                ) : null}
            </>
        </FormProvider>
    )
}
