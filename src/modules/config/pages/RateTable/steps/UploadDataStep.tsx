import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import SubStepSidebar from './components/SubStepSidebar'
import DownloadFormatStep from './components/DownloadFormatStep'
import FileSelectedCard from './components/FileSelectedCard'
import ValidationStatsCard from './components/ValidationStatusCard'
import SaveResultSummary from './components/SaveResultSummary'
import SplitConfiguration from './components/SplitConfiguration'

import type { StepComponentProps } from '@/modules/config/types/RateTable/RateTableStepper.types'
import type { RateTableSidePanelFormData } from '@/modules/config/schemas/rateTableSidePanel.schema'
import FileUpload from './components/FileUpload'
import { useUploadDataFlow } from '@/modules/config/hooks/RateTable/useUploadDataFlow'

export default function UploadDataStep({
    savedRateTableId,
    editingRateTable,
    onViewRateTableToggle,
    onUploadIdsChange,
    panelMode,
    editableby,
}: Pick<
    StepComponentProps,
    | 'savedRateTableId'
    | 'editingRateTable'
    | 'onViewRateTableToggle'
    | 'onUploadIdsChange'
    | 'panelMode'
> & { editableby?: string }) {
    const { watch } = useFormContext<RateTableSidePanelFormData>()
    const ratetablename = watch('ratetablename')
    const {
        activeSubStep,
        setActiveSubStep,
        visitedSteps,
        subSteps,
        selectedFile,
        isDragging,
        validationPhase,
        validationStats,
        splitRows,
        parameterOptions,
        handleDragOver,
        handleDragLeave,
        handleDrop,
        handleFileChange,
        handleDownload,
        handleUploadAndValidate,
        handleCheckStatus,
        handleReupload,
        handleSaveTable,
        handleDownloadRecords,
        handleAddSplitRow,
        handleRemoveSplitRow,
        handleSplitRowChange,
        handleCheckSplits,
        handleEditSplit,
        splitSaveResult,
        isEditingSplit,
        formatFileSize,
        isTemplateDownloading,
        isSaving,
        isRecordsDownloading,
        isSavingSplit,
        savedTypeUid,
        savedDetailUid,
        isSaveSuccessful,
    } = useUploadDataFlow({
        ratetablename,
        savedRateTableId,
        editingRateTable,
        panelMode,
        editableby,
    })

    const isUW = !!editableby

    // Toggle "View Rate Table" button in parent component when validation is successful and user is on the stats sub-step
    // Hide for UW flows
    useEffect(() => {
        onViewRateTableToggle?.(
            !isUW && validationPhase === 'saved' && activeSubStep === 1
        )
    }, [validationPhase, activeSubStep, onViewRateTableToggle, isUW])

    // Notify parent when upload API returns IDs (for view rate table & downstream APIs)
    useEffect(() => {
        if (savedTypeUid && savedDetailUid) {
            onUploadIdsChange?.({
                ratetabletypeuid: savedTypeUid,
                ratetabledetailuid: savedDetailUid,
            })
        }
    }, [savedTypeUid, savedDetailUid, onUploadIdsChange])

    return (
        <div className="flex flex-col lg:flex-row gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700 h-full">
            {/* 1. Sidebar - Vertical Progress */}
            <SubStepSidebar
                subSteps={subSteps}
                activeSubStep={activeSubStep}
                visitedSteps={visitedSteps}
                onStepClick={setActiveSubStep}
            />

            {/* 2. Main Content Area */}
            <div className="flex-1 min-w-0">
                {/* Sub-step 0: Download Format */}
                {activeSubStep === 0 && (
                    <DownloadFormatStep
                        ratetablename={ratetablename}
                        onDownload={handleDownload}
                        isDownloading={isTemplateDownloading}
                        onContinueToUpload={() => setActiveSubStep(1)}
                    />
                )}

                {/* Sub-step 1: Upload Data */}
                {activeSubStep === 1 && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-10 duration-700 pb-6">
                        {/* Upload Zone - shown when no file selected and not in stats phase */}
                        {!selectedFile && validationPhase !== 'stats' && (
                            <FileUpload
                                isDragging={isDragging}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onFileChange={handleFileChange}
                            />
                        )}

                        {/* File Selected Card - shown during idle, uploading, validating, checking, error phases */}
                        {selectedFile && validationPhase !== 'stats' && (
                            <FileSelectedCard
                                file={selectedFile}
                                validationPhase={validationPhase}
                                onReupload={handleReupload}
                                onUploadAndValidate={handleUploadAndValidate}
                                onCheckStatus={handleCheckStatus}
                                formatFileSize={formatFileSize}
                            />
                        )}

                        {/* Validation Results - Stats Screen */}
                        {validationPhase === 'stats' && validationStats && (
                            <ValidationStatsCard
                                stats={validationStats}
                                onReupload={handleReupload}
                                onSaveTable={handleSaveTable}
                                onDownloadRecords={handleDownloadRecords}
                                isSaving={isSaving}
                                isDownloading={isRecordsDownloading}
                            />
                        )}

                        {/* Save Result Summary - shown after save with stats */}
                        {validationPhase === 'saved' && validationStats && (
                            <SaveResultSummary
                                stats={validationStats}
                                onReupload={handleReupload}
                                isSaveSuccessful={isSaveSuccessful}
                            />
                        )}

                        {/* Split Configuration - shown after save success, hidden for UW */}
                        {validationPhase === 'saved' && !isUW ? (
                            <SplitConfiguration
                                splitRows={splitRows}
                                parameterOptions={parameterOptions}
                                onAddRow={handleAddSplitRow}
                                onRemoveRow={handleRemoveSplitRow}
                                onRowChange={handleSplitRowChange}
                                onCheckSplits={handleCheckSplits}
                                onReupload={handleReupload}
                                splitSaveResult={splitSaveResult}
                                isSavingSplit={isSavingSplit}
                                isEditingSplit={isEditingSplit}
                                onEditSplit={handleEditSplit}
                            />
                        ) : null}
                    </div>
                )}
            </div>
        </div>
    )
}
