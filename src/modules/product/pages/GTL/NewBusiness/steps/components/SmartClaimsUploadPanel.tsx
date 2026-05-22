/**
 * SmartClaimsUploadPanel - Inline 4-step smart claims upload panel
 *
 * Upload -> Column Mapping -> Value Mapping -> Preview & Save
 * After save: shows claims summary + analytics dashboard.
 */
import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    RotateCcw,
    FileBarChart,
    Upload,
} from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'
import { toast } from '@/utils/toast'
import { ColumnMappingStep } from '@modules/product/pages/GTL/MemberDataUpload/components/ColumnMappingStep'
import { MemberPreviewStep } from '@modules/product/pages/GTL/MemberDataUpload/components/MemberPreviewStep'
import { ValueMappingStep } from '@modules/product/pages/GTL/MemberDataUpload/components/ValueMappingStep'

import { GTL_FILE_LIMITS } from '../../../constants/gtl'
import type {
    IGTLClaimsExperienceData,
    IGTLClaimsExperienceAnalytics,
    IGTLBuhlmannResult,
} from '../../../types/gtl.types'
import { useSmartClaimsUpload } from '../hooks/useSmartClaimsUpload'

import { ClaimsExperienceDashboard } from './ClaimsExperienceDashboard'

interface ISmartClaimsUploadPanelProps {
    onClaimsUploaded: (data: IGTLClaimsExperienceData) => void
    existingClaimsData?: IGTLClaimsExperienceData | null
    analytics?: IGTLClaimsExperienceAnalytics | null
    buhlmannResult?: IGTLBuhlmannResult | null
    readOnly?: boolean
}

// ============================================================================
// Claims Upload Step (inline dropzone)
// ============================================================================

interface IClaimsUploadStepProps {
    onFileUpload: (file: File) => void
    onDownloadTemplate: () => void
    isParsing: boolean
}

const ClaimsUploadStep: React.FC<IClaimsUploadStepProps> = ({
    onFileUpload,
    onDownloadTemplate,
    isParsing,
}) => {
    const { t } = useTranslation()
    const fileInputRef = React.useRef<HTMLInputElement>(null)
    const [isDragOver, setIsDragOver] = useState(false)

    const handleFile = useCallback(
        (file: File) => {
            const validExtensions = ['.xlsx', '.xls', '.csv']
            const ext = file.name
                .substring(file.name.lastIndexOf('.'))
                .toLowerCase()

            if (!validExtensions.includes(ext)) {
                toast.error(
                    'Please upload an Excel or CSV file (.xlsx, .xls, or .csv)'
                )
                return
            }

            if (file.size > GTL_FILE_LIMITS.MAX_UPLOAD_SIZE_BYTES) {
                toast.error('File size exceeds 5MB limit.')
                return
            }

            onFileUpload(file)
        },
        [onFileUpload]
    )

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            setIsDragOver(false)
            const file = e.dataTransfer.files[0]
            if (file) handleFile(file)
        },
        [handleFile]
    )

    return (
        <Card variant="default" padding="lg">
            <div className="space-y-6">
                {/* Download Template */}
                <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div>
                        <h4 className="text-sm font-medium text-amber-900 dark:text-amber-100">
                            {t(
                                'gtl.wizard.plans.claimsTemplate',
                                'Need the claims template?'
                            )}
                        </h4>
                        <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                            {t(
                                'gtl.wizard.plans.claimsTemplateDesc',
                                'Download a pre-formatted claims experience template with required columns.'
                            )}
                        </p>
                    </div>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={onDownloadTemplate}
                        className="inline-flex items-center gap-2 px-4! py-2! text-sm! font-medium! text-amber-700! dark:text-amber-300! bg-white! dark:bg-gray-800! border! border-amber-300! dark:border-amber-700! hover:bg-amber-50! dark:hover:bg-gray-700!"
                    >
                        <FileBarChart className="w-4 h-4" />
                        {t('gtl.memberUpload.download', 'Download Template')}
                    </Button>
                </div>

                {/* Drop zone */}
                <div
                    className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
                        isDragOver
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950'
                            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                    } ${isParsing ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}
                    onDrop={handleDrop}
                    onDragOver={(e) => {
                        e.preventDefault()
                        setIsDragOver(true)
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handleFile(file)
                            if (fileInputRef.current)
                                fileInputRef.current.value = ''
                        }}
                    />

                    <div className="flex flex-col items-center gap-3">
                        {isParsing ? (
                            <>
                                <div className="w-10 h-10 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    {t(
                                        'gtl.wizard.plans.parsingClaims',
                                        'Parsing claims file...'
                                    )}
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                                    <Upload className="w-8 h-8 text-gray-400" />
                                </div>
                                <div>
                                    <p className="text-base font-medium text-gray-700 dark:text-gray-300">
                                        {t(
                                            'gtl.wizard.plans.dragDropClaims',
                                            'Drag & drop your claims Excel file here'
                                        )}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                        {t(
                                            'gtl.memberUpload.orClick',
                                            'or click to browse'
                                        )}
                                    </p>
                                </div>
                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                    {t(
                                        'gtl.memberUpload.fileLimit',
                                        'Supports .xlsx, .xls, .csv (max 5MB). Any column format accepted.'
                                    )}
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    )
}

// ============================================================================
// SmartClaimsUploadPanel
// ============================================================================

export const SmartClaimsUploadPanel: React.FC<ISmartClaimsUploadPanelProps> = ({
    onClaimsUploaded,
    existingClaimsData,
    analytics,
    buhlmannResult,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [showUploadWizard, setShowUploadWizard] =
        useState(!existingClaimsData)
    const [saveComplete, setSaveComplete] = useState(false)
    const [localClaimsData, setLocalClaimsData] =
        useState<IGTLClaimsExperienceData | null>(null)

    const handleSaveComplete = useCallback(
        (data: IGTLClaimsExperienceData) => {
            setSaveComplete(true)
            setShowUploadWizard(false)
            setLocalClaimsData(data)
            onClaimsUploaded(data)
        },
        [onClaimsUploaded]
    )

    const claimsUpload = useSmartClaimsUpload({
        onSaveComplete: handleSaveComplete,
    })

    const indicatorSteps = useMemo(
        () => claimsUpload.steps.map((s) => ({ id: s.key, label: s.label })),
        [claimsUpload.steps]
    )

    const handleStartOver = useCallback(() => {
        claimsUpload.resetWizard()
        setSaveComplete(false)
    }, [claimsUpload])

    const handleNext = useCallback(() => {
        switch (claimsUpload.currentStep) {
            case 'columnMapping':
                claimsUpload.handleColumnMappingNext()
                break
            case 'valueMapping':
                claimsUpload.handleValueMappingNext()
                break
        }
    }, [claimsUpload])

    const activeClaimsData = localClaimsData || existingClaimsData
    const hasClaimsData = !!activeClaimsData || saveComplete

    // Show claims summary + analytics when data exists and not in upload mode
    if (hasClaimsData && !showUploadWizard && activeClaimsData) {
        const totalClaims = activeClaimsData.details?.length || 0
        const totalClaimAmount =
            activeClaimsData.details?.reduce(
                (sum, d) => sum + (d.claimAmount || 0),
                0
            ) || 0
        const years = activeClaimsData.summaryByYear?.length || 0

        return (
            <div className="space-y-6">
                {/* Summary header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <FileBarChart className="w-4 h-4 text-amber-500" />
                        <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            {t(
                                'gtl.wizard.plans.claimsExperience',
                                'Claims Experience'
                            )}
                        </h4>
                    </div>
                    {!readOnly && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                                handleStartOver()
                                setShowUploadWizard(true)
                            }}
                            className="flex items-center gap-1.5 px-3! py-1.5! text-xs! font-medium! text-primary-600! dark:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            {t('gtl.wizard.plans.reUploadClaims', 'Re-upload')}
                        </Button>
                    )}
                </div>

                {/* Summary stats */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30">
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 uppercase tracking-wider font-medium">
                            Claims
                        </p>
                        <p className="text-lg font-bold text-amber-700 dark:text-amber-300">
                            {totalClaims}
                        </p>
                    </div>
                    <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30">
                        <p className="text-[10px] text-red-600 dark:text-red-400 uppercase tracking-wider font-medium">
                            Total Amount
                        </p>
                        <p className="text-lg font-bold text-red-700 dark:text-red-300">
                            {formatAmount(totalClaimAmount)}
                        </p>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30">
                        <p className="text-[10px] text-blue-600 dark:text-blue-400 uppercase tracking-wider font-medium">
                            Years
                        </p>
                        <p className="text-lg font-bold text-blue-700 dark:text-blue-300">
                            {years}
                        </p>
                    </div>
                    {buhlmannResult && (
                        <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/30">
                            <p className="text-[10px] text-purple-600 dark:text-purple-400 uppercase tracking-wider font-medium">
                                EMR
                            </p>
                            <p className="text-lg font-bold text-purple-700 dark:text-purple-300">
                                {buhlmannResult.emr.toFixed(3)}
                            </p>
                        </div>
                    )}
                </div>

                {/* Analytics dashboard */}
                {analytics && buhlmannResult && (
                    <ClaimsExperienceDashboard
                        analytics={analytics}
                        buhlmannResult={buhlmannResult}
                    />
                )}
            </div>
        )
    }

    // Upload wizard flow
    const isUploadStep = claimsUpload.currentStep === 'upload'
    const isPreviewStep = claimsUpload.currentStep === 'preview'

    return (
        <div className="space-y-6">
            {/* Step indicator */}
            <StepIndicator
                steps={indicatorSteps}
                currentStep={claimsUpload.currentStep}
                variant="default"
                compact
            />

            {/* Current step content */}
            <div key={claimsUpload.currentStep} className="animate-fade-in">
                {claimsUpload.currentStep === 'upload' && (
                    <ClaimsUploadStep
                        onFileUpload={claimsUpload.handleFileUpload}
                        onDownloadTemplate={claimsUpload.handleDownloadTemplate}
                        isParsing={claimsUpload.isParsing}
                    />
                )}

                {claimsUpload.currentStep === 'columnMapping' &&
                    claimsUpload.rawData && (
                        <ColumnMappingStep
                            mappings={claimsUpload.columnMappings}
                            keywords={
                                claimsUpload.keywords as unknown as Parameters<
                                    typeof ColumnMappingStep
                                >[0]['keywords']
                            }
                            rawData={claimsUpload.rawData}
                            stats={claimsUpload.columnMappingStats}
                            onChangeTarget={claimsUpload.updateColumnMapping}
                        />
                    )}

                {claimsUpload.currentStep === 'valueMapping' && (
                    <ValueMappingStep
                        valueMappings={claimsUpload.valueMappings}
                        keywords={
                            claimsUpload.keywords as unknown as Parameters<
                                typeof ValueMappingStep
                            >[0]['keywords']
                        }
                        rawData={claimsUpload.rawData}
                        columnMappings={claimsUpload.columnMappings}
                        onUpdateMapping={claimsUpload.updateValueMapping}
                    />
                )}

                {claimsUpload.currentStep === 'preview' && (
                    <MemberPreviewStep
                        data={claimsUpload.transformedData}
                        errors={claimsUpload.validationErrors}
                        keywords={
                            claimsUpload.keywords as unknown as Parameters<
                                typeof MemberPreviewStep
                            >[0]['keywords']
                        }
                        generateDemography={false}
                        onToggleDemography={() => {}}
                        generatedDemography={[]}
                        onUpdateField={() => {}}
                        hideDemography
                    />
                )}
            </div>

            {/* Navigation footer */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3">
                    {!isUploadStep && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={claimsUpload.goBack}
                            className="inline-flex items-center gap-1.5 px-4! py-2! text-sm! text-gray-600! dark:text-gray-400! hover:text-gray-900! dark:hover:text-gray-200!"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('common.back', 'Back')}
                        </Button>
                    )}

                    {!isUploadStep && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleStartOver}
                            className="inline-flex items-center gap-1.5 px-3! py-2! text-xs! text-gray-400! dark:text-gray-500! hover:text-gray-600! dark:hover:text-gray-300!"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            {t('gtl.memberUpload.startOver', 'Start Over')}
                        </Button>
                    )}

                    {/* Back to summary if claims exist */}
                    {isUploadStep && hasClaimsData && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowUploadWizard(false)}
                            className="inline-flex items-center gap-1.5 px-4! py-2! text-sm! text-gray-600! dark:text-gray-400! hover:text-gray-900! dark:hover:text-gray-200!"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t(
                                'gtl.wizard.plans.backToAnalytics',
                                'Back to Analytics'
                            )}
                        </Button>
                    )}
                </div>

                <div>
                    {isUploadStep && !hasClaimsData && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'gtl.wizard.plans.uploadClaimsToBegin',
                                'Upload a claims file to begin'
                            )}
                        </span>
                    )}

                    {!isUploadStep && !isPreviewStep && (
                        <Button
                            size="sm"
                            onClick={handleNext}
                            disabled={!claimsUpload.canProceed}
                            className="inline-flex items-center gap-1.5 px-5! py-2! text-sm! font-medium! text-white! bg-amber-600! hover:bg-amber-700! disabled:bg-amber-400!"
                        >
                            {t('common.next', 'Next')}
                            <ArrowRight className="w-4 h-4" />
                        </Button>
                    )}

                    {isPreviewStep && (
                        <Button
                            size="sm"
                            onClick={claimsUpload.handleSave}
                            disabled={
                                claimsUpload.isSaving ||
                                !claimsUpload.canProceed
                            }
                            className="inline-flex items-center gap-2 px-6! py-2.5! bg-amber-600! hover:bg-amber-700! disabled:bg-amber-400! text-white! text-sm! font-medium!"
                        >
                            {claimsUpload.isSaving ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {t(
                                        'gtl.wizard.plans.processingClaims',
                                        'Processing...'
                                    )}
                                </>
                            ) : (
                                t(
                                    'gtl.wizard.plans.saveClaimsData',
                                    'Save Claims Data'
                                )
                            )}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
