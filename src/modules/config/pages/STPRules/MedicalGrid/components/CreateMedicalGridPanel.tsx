import { useEffect, useState } from 'react'
import {
    ArrowLeft,
    ArrowRight,
    Download,
    FileText,
    Grid3X3,
    Loader2,
    Upload,
} from 'lucide-react'
import clsx from 'clsx'
import { FormProvider } from 'react-hook-form'

import { Button } from '@/components/ui'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'

import { useCreateMedicalGrid } from '../../../../hooks/STPRules/useCreateMedicalGrid'
import type {
    ICreateMedicalGridPanelProps,
    MedicalGridStep,
} from '../../../../types/STPRules/medicalGrid.types'

import { DefineGridStep } from './DefineGridStep'
import { UploadDataStep } from './UploadDataStep'

// ============ Steps Config ============

const STEPS = [
    { id: 'define', label: 'Define Grid' },
    { id: 'upload', label: 'Upload Data' },
]

const STEP_ICONS = {
    define: <FileText className="w-4 h-4" />,
    upload: <Upload className="w-4 h-4" />,
}

// ============ Main Component ============

export function CreateMedicalGridPanel({
    isOpen,
    onClose,
    lob,
    editingGrid,
}: ICreateMedicalGridPanelProps) {
    const { t } = useTranslation()
    const panel = useCreateMedicalGrid(lob, isOpen, onClose, editingGrid)
    const isEditMode = panel.isEditMode

    // Edit → card by default (user can toggle). Add → stepper only.
    const [viewMode, setViewMode] = useState<'stepper' | 'card'>('stepper')

    // Reset view mode when panel opens
    useEffect(() => {
        if (isOpen) {
            setViewMode(editingGrid ? 'card' : 'stepper')
        }
    }, [isOpen, editingGrid])

    const handleStepClick = (stepId: string) => {
        if (
            stepId === 'define' ||
            (stepId === 'upload' && panel.savedGridUid)
        ) {
            panel.setActiveStep(stepId as MedicalGridStep)
        }
    }

    const renderStepContent = (stepId: string) => {
        switch (stepId) {
            case 'define':
                return <DefineGridStep panel={panel} />
            case 'upload':
                return <UploadDataStep panel={panel} />
            default:
                return null
        }
    }

    // Footer only in stepper mode
    const footer =
        viewMode === 'card' ? undefined : (
            <div className="flex items-center justify-between w-full">
                <div>
                    {panel.activeStep === 'upload' && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => panel.setActiveStep('define')}
                            icon={<ArrowLeft className="w-4 h-4" />}
                        >
                            {t('common.back', 'Back')}
                        </Button>
                    )}
                </div>
                <div className="flex items-center gap-2.5">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    {panel.activeStep === 'define' && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={panel.onSubmitSaveAndDownload}
                                disabled={
                                    panel.isSaving ||
                                    panel.isTemplateDownloading
                                }
                                icon={
                                    panel.isTemplateDownloading ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Download className="w-4 h-4" />
                                    )
                                }
                            >
                                {t(
                                    'config.stp.medicalGrid.saveAndDownload',
                                    'Save & Download Format'
                                )}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={panel.onSubmitNext}
                                disabled={panel.isSaving}
                                icon={
                                    panel.isSaving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <ArrowRight className="w-4 h-4" />
                                    )
                                }
                                iconPosition="right"
                            >
                                {t('common.next', 'Next')}
                            </Button>
                        </>
                    )}
                </div>
            </div>
        )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('config.stp.medicalGrid.editGrid', 'Edit Medical Grid')
                    : t('config.stp.medicalGrid.newGrid', 'New Medical Grid')
            }
            headerIcon={<Grid3X3 className="w-5 h-5" />}
            size="full"
            className="w-screen md:w-[90vw]"
            contentClassName="px-4 sm:px-6 lg:px-5 py-6"
            footer={footer}
        >
            <FormProvider {...panel.form}>
                <div className="space-y-6">
                    {/* Step Indicator */}
                    <div
                        className={clsx(
                            viewMode === 'stepper'
                                ? 'pb-3 mb-3 border-b border-slate-200 dark:border-slate-800'
                                : ''
                        )}
                    >
                        <StepIndicator
                            steps={STEPS}
                            currentStep={panel.activeStep}
                            onStepClick={handleStepClick}
                            visitedSteps={
                                panel.savedGridUid
                                    ? ['define', 'upload']
                                    : ['define']
                            }
                            stepIcons={STEP_ICONS}
                            variant="bar"
                            compact
                            showViewToggle={isEditMode}
                            viewMode={viewMode}
                            onViewModeChange={setViewMode}
                            renderStepContent={renderStepContent}
                            renderStepFooter={(stepId) => {
                                if (stepId === 'define') {
                                    return (
                                        <>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={
                                                    panel.onSubmitSaveAndDownload
                                                }
                                                disabled={
                                                    panel.isSaving ||
                                                    panel.isTemplateDownloading
                                                }
                                                icon={
                                                    panel.isTemplateDownloading ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <Download className="w-4 h-4" />
                                                    )
                                                }
                                            >
                                                {t(
                                                    'config.stp.medicalGrid.saveAndDownload',
                                                    'Save & Download'
                                                )}
                                            </Button>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={panel.onSubmitNext}
                                            >
                                                {t('common.next', 'Next')}
                                            </Button>
                                        </>
                                    )
                                }
                                return null
                            }}
                        />
                    </div>

                    {/* Step Content — only in stepper mode (card mode renders inside StepIndicator) */}
                    {viewMode === 'stepper'
                        ? renderStepContent(panel.activeStep)
                        : null}
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
