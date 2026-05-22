/**
 * MemberUploadWizard -- Container component
 *
 * Step indicator + unified navigation footer.
 * Orchestrates the 4-step GTL smart member upload flow:
 * Upload -> Column Map -> Value Map -> Preview & Save
 */
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'

import type { IGTLDemographyRow } from '../../types/gtl.types'
import { useMemberUpload } from '../hooks/useMemberUpload'

import { ColumnMappingStep } from './ColumnMappingStep'
import { MemberPreviewStep } from './MemberPreviewStep'
import { UploadStep } from './UploadStep'
import { ValueMappingStep } from './ValueMappingStep'

import type { TransformedMemberRecord } from '@/shared/types/ghiMemberUpload.types'

interface IMemberUploadWizardProps {
    groupId: string
    quotationId?: string
    onClose: () => void
    onSaveComplete?: (
        members: TransformedMemberRecord[],
        demography?: IGTLDemographyRow[]
    ) => void
}

export const MemberUploadWizard: React.FC<IMemberUploadWizardProps> = ({
    groupId,
    quotationId,
    onClose,
    onSaveComplete,
}) => {
    const { t } = useTranslation()
    const [saveComplete, setSaveComplete] = useState(false)
    const [savedCount, setSavedCount] = useState(0)

    const handleSaveComplete = useCallback(
        (
            members: TransformedMemberRecord[],
            demography?: IGTLDemographyRow[]
        ) => {
            setSavedCount(members.length)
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

    // Steps for StepIndicator
    const indicatorSteps = useMemo(
        () => upload.steps.map((s) => ({ id: s.key, label: s.label })),
        [upload.steps]
    )

    // Handle "Start Over" with confirmation
    const handleStartOver = useCallback(() => {
        if (
            confirm(
                t(
                    'gtl.memberUpload.startOverConfirm',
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

    if (saveComplete) {
        return (
            <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                    <svg
                        className="w-8 h-8 text-green-600 dark:text-green-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    {t(
                        'gtl.memberUpload.saveSuccess',
                        'Member Data Saved Successfully'
                    )}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                    {t(
                        'gtl.memberUpload.savedCount',
                        '{{count}} member records have been saved.',
                        {
                            count: String(savedCount),
                        }
                    )}
                </p>
                <Button
                    variant="primary"
                    size="sm"
                    icon={<ArrowLeft />}
                    onClick={onClose}
                >
                    {t('gtl.memberUpload.goBack', 'Go Back')}
                </Button>
            </div>
        )
    }

    const isUploadStep = upload.currentStep === 'upload'
    const isPreviewStep = upload.currentStep === 'preview'

    return (
        <div className="space-y-6">
            {/* Step indicator */}
            <StepIndicator
                steps={indicatorSteps}
                currentStep={upload.currentStep}
                variant="default"
                compact
            />

            {/* Current step content */}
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

            {/* Unified navigation footer */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                {/* Left side: Back / Start Over */}
                <div className="flex items-center gap-3">
                    {!isUploadStep && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<ArrowLeft />}
                            onClick={upload.goBack}
                            className="text-gray-600! dark:text-gray-400! hover:text-gray-900! dark:hover:text-gray-200!"
                        >
                            {t('common.back', 'Back')}
                        </Button>
                    )}

                    {!isUploadStep && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<RotateCcw />}
                            onClick={handleStartOver}
                            className="text-gray-400! dark:text-gray-500! hover:text-gray-600! dark:hover:text-gray-300!"
                        >
                            {t('gtl.memberUpload.startOver', 'Start Over')}
                        </Button>
                    )}
                </div>

                {/* Right side: Next / Save */}
                <div>
                    {isUploadStep && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'gtl.memberUpload.uploadToBegin',
                                'Upload a file to begin'
                            )}
                        </span>
                    )}

                    {!isUploadStep && !isPreviewStep && (
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<ArrowRight />}
                            iconPosition="right"
                            onClick={handleNext}
                            disabled={!upload.canProceed}
                        >
                            {t('common.next', 'Next')}
                        </Button>
                    )}

                    {isPreviewStep && (
                        <Button
                            variant="primary"
                            onClick={upload.handleSave}
                            disabled={!upload.canProceed}
                            loading={upload.isSaving}
                            loadingText={t(
                                'gtl.memberUpload.saving',
                                'Saving...'
                            )}
                        >
                            {t(
                                'gtl.memberUpload.saveMembers',
                                'Save Member Data'
                            )}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
