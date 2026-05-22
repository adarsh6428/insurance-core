/**
 * MemberUploadWizard — Container component
 *
 * Premium step indicator (shared StepIndicator) + unified navigation footer.
 * Orchestrates the 4-step smart member upload flow.
 */
import React, { useState, useCallback, useMemo } from 'react'
import { ArrowLeft, ArrowRight, Loader2, RotateCcw } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useMemberUpload } from '../hooks/useMemberUpload'
import { UploadStep } from './UploadStep'
import { ColumnMappingStep } from './ColumnMappingStep'
import { ValueMappingStep } from './ValueMappingStep'
import { MemberPreviewStep } from './MemberPreviewStep'
import { MemberUploadSummary } from './MemberUploadSummary'
import type { TransformedMemberRecord } from '../../types/ghiMemberUpload.types'
import type { IDemographyRow } from '../../types/ghi.types'

interface MemberUploadWizardProps {
    groupId: string
    quotationId?: string
    onClose: () => void
    onSaveComplete?: (
        members: TransformedMemberRecord[],
        demography?: IDemographyRow[]
    ) => void
}

export const MemberUploadWizard: React.FC<MemberUploadWizardProps> = ({
    groupId,
    quotationId,
    onClose,
    onSaveComplete,
}) => {
    const { t } = useTranslation()
    const [saveComplete, setSaveComplete] = useState(false)
    const [savedSummary, setSavedSummary] = useState<{
        count: number
        breakdown: Record<string, number>
        demographyGenerated: boolean
        demographyRows: IDemographyRow[]
    } | null>(null)

    const handleSaveComplete = useCallback(
        (members: TransformedMemberRecord[], demography?: IDemographyRow[]) => {
            // Compute summary
            const breakdown: Record<string, number> = {}
            for (const m of members) {
                const rel = String(m['MEMBERDATARELATIONSHIP'] || 'Unknown')
                breakdown[rel] = (breakdown[rel] || 0) + 1
            }

            setSavedSummary({
                count: members.length,
                breakdown,
                demographyGenerated: !!demography,
                demographyRows: demography || [],
            })
            setSaveComplete(true)
            onSaveComplete?.(members, demography)
        },
        [onSaveComplete]
    )

    const upload = useMemberUpload({
        groupId,
        quotationId,
        onSaveComplete: handleSaveComplete,
    })

    // Steps for StepIndicator (id must match step key)
    const indicatorSteps = useMemo(
        () => upload.steps.map((s) => ({ id: s.key, label: s.label })),
        [upload.steps]
    )

    // Handle "Start Over" with confirmation
    const handleStartOver = useCallback(() => {
        if (
            confirm(
                t(
                    'ghi.memberUpload.startOverConfirm',
                    'Are you sure you want to start over? All current progress will be lost.'
                )
            )
        ) {
            upload.resetWizard()
        }
    }, [upload, t])

    // Determine what the "Next" button does for each step
    const handleNext = useCallback(() => {
        switch (upload.currentStep) {
            case 'columnMapping':
                upload.handleColumnMappingNext()
                break
            case 'valueMapping':
                upload.handleValueMappingNext()
                break
        }
    }, [upload])

    if (saveComplete && savedSummary) {
        return (
            <MemberUploadSummary
                memberCount={savedSummary.count}
                relationshipBreakdown={savedSummary.breakdown}
                demographyGenerated={savedSummary.demographyGenerated}
                demographyRows={savedSummary.demographyRows}
                onGoBack={onClose}
            />
        )
    }

    const isUploadStep = upload.currentStep === 'upload'
    const isPreviewStep = upload.currentStep === 'preview'

    return (
        <div className="space-y-6">
            {/* Shared StepIndicator (B1) */}
            <StepIndicator
                steps={indicatorSteps}
                currentStep={upload.currentStep}
                variant="default"
                compact
            />

            {/* Current step content with transition (B10) */}
            <div key={upload.currentStep} className="animate-fade-in">
                {upload.currentStep === 'upload' && (
                    <UploadStep
                        onFileUpload={upload.handleFileUpload}
                        onDownloadTemplate={upload.handleDownloadTemplate}
                        hasSavedMapping={upload.hasSavedMapping}
                        useSavedMapping={upload.useSavedMapping}
                        onToggleSavedMapping={upload.setUseSavedMapping}
                        isLoading={upload.isLoadingMapping}
                        isParsing={upload.isParsing}
                    />
                )}

                {upload.currentStep === 'columnMapping' && upload.rawData && (
                    <ColumnMappingStep
                        mappings={upload.columnMappings}
                        keywords={upload.keywords}
                        rawData={upload.rawData}
                        stats={upload.columnMappingStats}
                        onChangeTarget={upload.updateColumnMapping}
                    />
                )}

                {upload.currentStep === 'valueMapping' && (
                    <ValueMappingStep
                        valueMappings={upload.valueMappings}
                        keywords={upload.keywords}
                        rawData={upload.rawData}
                        columnMappings={upload.columnMappings}
                        onUpdateMapping={upload.updateValueMapping}
                    />
                )}

                {upload.currentStep === 'preview' && (
                    <MemberPreviewStep
                        data={upload.transformedData}
                        errors={upload.validationErrors}
                        keywords={upload.keywords}
                        generateDemography={upload.generateDemography}
                        onToggleDemography={upload.setGenerateDemography}
                        generatedDemography={upload.generatedDemography}
                        onUpdateField={upload.updateMemberField}
                    />
                )}
            </div>

            {/* Unified navigation footer (B7) */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                {/* Left side: Back / Start Over */}
                <div className="flex items-center gap-3">
                    {!isUploadStep && (
                        <button
                            type="button"
                            onClick={upload.goBack}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('common.back', 'Back')}
                        </button>
                    )}

                    {/* Start Over (B6) — show when beyond upload step */}
                    {!isUploadStep && (
                        <button
                            type="button"
                            onClick={handleStartOver}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            {t('ghi.memberUpload.startOver', 'Start Over')}
                        </button>
                    )}
                </div>

                {/* Right side: Next / Save */}
                <div>
                    {isUploadStep && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'ghi.memberUpload.uploadToBegin',
                                'Upload a file to begin'
                            )}
                        </span>
                    )}

                    {!isUploadStep && !isPreviewStep && (
                        <button
                            type="button"
                            onClick={handleNext}
                            disabled={!upload.canProceed}
                            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed rounded-lg transition-colors"
                        >
                            {t('common.next', 'Next')}
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    )}

                    {isPreviewStep && (
                        <button
                            type="button"
                            onClick={upload.handleSave}
                            disabled={upload.isSaving || !upload.canProceed}
                            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                        >
                            {upload.isSaving ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {t('ghi.memberUpload.saving', 'Saving...')}
                                </>
                            ) : (
                                t(
                                    'ghi.memberUpload.saveMembers',
                                    'Save Member Data'
                                )
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
