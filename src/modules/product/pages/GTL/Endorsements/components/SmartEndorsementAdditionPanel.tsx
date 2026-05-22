/**
 * SmartEndorsementAdditionPanel - 4-step smart upload panel for MEMBER_ADDITION endorsements
 *
 * Upload -> Column Mapping -> Value Mapping -> Preview & Save
 * After save: shows member count + total SA summary with Re-upload option.
 *
 * Demo mode: shows a prominent "Load Demo Data" banner that skips to Preview instantly.
 */
import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    RotateCcw,
    Users,
    Upload,
    Download,
    CheckCircle2,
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

import { GTL_FILE_LIMITS } from '../../constants/gtl'
import type { IGTLEndorsementUploadMember } from '../../types/gtl.types'
import { useSmartEndorsementUpload } from '../hooks/useSmartEndorsementUpload'

// ============================================================================
// Types
// ============================================================================

interface ISmartEndorsementAdditionPanelProps {
    onMembersUploaded: (members: IGTLEndorsementUploadMember[]) => void
    existingUploadedMembers?: IGTLEndorsementUploadMember[]
    readOnly?: boolean
}

// ============================================================================
// Upload Step (inline dropzone with demo banner)
// ============================================================================

interface IEndorsementUploadStepProps {
    onFileUpload: (file: File) => void
    onDownloadTemplate: () => void
    isParsing: boolean
}

const EndorsementUploadStep: React.FC<IEndorsementUploadStepProps> = ({
    onFileUpload,
    onDownloadTemplate,
    isParsing,
}) => {
    const { t } = useTranslation()
    const fileInputRef = React.useRef<HTMLInputElement>(null)
    const [isDragOver, setIsDragOver] = useState(false)

    const handleFile = useCallback(
        (file: File) => {
            const validExtensions = ['.xlsx', '.xls']
            const ext = file.name
                .substring(file.name.lastIndexOf('.'))
                .toLowerCase()

            if (!validExtensions.includes(ext)) {
                toast.error('Please upload an Excel file (.xlsx or .xls)')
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
                {/* Download Template Banner */}
                <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <div>
                        <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100">
                            {t(
                                'gtl.endorsement.upload.needTemplate',
                                'Need the endorsement template?'
                            )}
                        </h4>
                        <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                            {t(
                                'gtl.endorsement.upload.templateDesc',
                                'Download a pre-formatted member addition template with required columns.'
                            )}
                        </p>
                    </div>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={onDownloadTemplate}
                        className="inline-flex items-center gap-2 px-4! py-2! text-sm! font-medium! text-blue-700! dark:text-blue-300! bg-white! dark:bg-gray-800! border! border-blue-300! dark:border-blue-700! hover:bg-blue-50! dark:hover:bg-gray-700!"
                    >
                        <Download className="w-4 h-4" />
                        {t('gtl.memberUpload.download', 'Download Template')}
                    </Button>
                </div>

                {/* Drop zone */}
                <div
                    className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
                        isDragOver
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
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
                        accept=".xlsx,.xls"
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
                                <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    {t(
                                        'gtl.endorsement.upload.parsing',
                                        'Parsing file...'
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
                                            'gtl.endorsement.upload.dragDrop',
                                            'Drag & drop your Excel file here'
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
                                        'gtl.endorsement.upload.fileFormats',
                                        'Supports .xlsx, .xls (max 5MB). Any column format accepted.'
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
// SmartEndorsementAdditionPanel
// ============================================================================

export const SmartEndorsementAdditionPanel: React.FC<
    ISmartEndorsementAdditionPanelProps
> = ({ onMembersUploaded, existingUploadedMembers, readOnly }) => {
    const { t } = useTranslation()
    const [saveComplete, setSaveComplete] = useState(false)
    const [savedMembers, setSavedMembers] = useState<
        IGTLEndorsementUploadMember[]
    >([])

    const handleSaveComplete = useCallback(
        (members: IGTLEndorsementUploadMember[]) => {
            setSavedMembers(members)
            setSaveComplete(true)
            onMembersUploaded(members)
        },
        [onMembersUploaded]
    )

    const endorsementUpload = useSmartEndorsementUpload({
        onSaveComplete: handleSaveComplete,
    })

    const indicatorSteps = useMemo(
        () =>
            endorsementUpload.steps.map((s) => ({ id: s.key, label: s.label })),
        [endorsementUpload.steps]
    )

    const handleStartOver = useCallback(() => {
        endorsementUpload.resetWizard()
        setSaveComplete(false)
        setSavedMembers([])
    }, [endorsementUpload])

    const handleNext = useCallback(() => {
        switch (endorsementUpload.currentStep) {
            case 'columnMapping':
                endorsementUpload.handleColumnMappingNext()
                break
            case 'valueMapping':
                endorsementUpload.handleValueMappingNext()
                break
        }
    }, [endorsementUpload])

    // ---- Summary view after save ----
    const displayMembers =
        savedMembers.length > 0 ? savedMembers : (existingUploadedMembers ?? [])
    const hasMembers =
        saveComplete ||
        (existingUploadedMembers && existingUploadedMembers.length > 0)

    if (hasMembers && displayMembers.length > 0) {
        const memberCount = displayMembers.length
        const totalSA = displayMembers.reduce(
            (sum, m) => sum + (m.sumAssured ?? 0),
            0
        )

        return (
            <div className="space-y-6">
                {/* Summary header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            {t(
                                'gtl.endorsement.upload.membersAdded',
                                'Members Added'
                            )}
                        </h4>
                    </div>
                    {!readOnly && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleStartOver}
                            className="flex items-center gap-1.5 px-3! py-1.5! text-xs! font-medium! text-primary-600! dark:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            {t('gtl.endorsement.upload.reUpload', 'Re-upload')}
                        </Button>
                    )}
                </div>

                {/* Summary stat cards */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30">
                        <div className="flex items-center gap-2 mb-1">
                            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <p className="text-[10px] text-blue-600 dark:text-blue-400 uppercase tracking-wider font-medium">
                                {t(
                                    'gtl.endorsement.upload.membersCount',
                                    'Members Added'
                                )}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                            {memberCount}
                        </p>
                    </div>
                    {totalSA > 0 && (
                        <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30">
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-medium mb-1">
                                {t(
                                    'gtl.endorsement.upload.totalSA',
                                    'Total Sum Assured'
                                )}
                            </p>
                            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                                {formatAmount(totalSA)}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        )
    }

    // ---- Upload wizard flow ----
    const isUploadStep = endorsementUpload.currentStep === 'upload'
    const isPreviewStep = endorsementUpload.currentStep === 'preview'

    return (
        <div className="space-y-6">
            {/* Step indicator */}
            <StepIndicator
                steps={indicatorSteps}
                currentStep={endorsementUpload.currentStep}
                variant="default"
                compact
            />

            {/* Current step content */}
            <div
                key={endorsementUpload.currentStep}
                className="animate-fade-in"
            >
                {endorsementUpload.currentStep === 'upload' && (
                    <EndorsementUploadStep
                        onFileUpload={endorsementUpload.handleFileUpload}
                        onDownloadTemplate={
                            endorsementUpload.handleDownloadTemplate
                        }
                        isParsing={endorsementUpload.isParsing}
                    />
                )}

                {endorsementUpload.currentStep === 'columnMapping' &&
                    endorsementUpload.rawData && (
                        <ColumnMappingStep
                            mappings={endorsementUpload.columnMappings}
                            keywords={
                                endorsementUpload.keywords as unknown as Parameters<
                                    typeof ColumnMappingStep
                                >[0]['keywords']
                            }
                            rawData={endorsementUpload.rawData}
                            stats={endorsementUpload.columnMappingStats}
                            onChangeTarget={
                                endorsementUpload.updateColumnMapping
                            }
                        />
                    )}

                {endorsementUpload.currentStep === 'valueMapping' && (
                    <ValueMappingStep
                        valueMappings={endorsementUpload.valueMappings}
                        keywords={
                            endorsementUpload.keywords as unknown as Parameters<
                                typeof ValueMappingStep
                            >[0]['keywords']
                        }
                        rawData={endorsementUpload.rawData}
                        columnMappings={endorsementUpload.columnMappings}
                        onUpdateMapping={endorsementUpload.updateValueMapping}
                    />
                )}

                {endorsementUpload.currentStep === 'preview' && (
                    <MemberPreviewStep
                        data={endorsementUpload.transformedData}
                        errors={endorsementUpload.validationErrors}
                        keywords={
                            endorsementUpload.keywords as unknown as Parameters<
                                typeof MemberPreviewStep
                            >[0]['keywords']
                        }
                        generateDemography={false}
                        onToggleDemography={() => {}}
                        generatedDemography={[]}
                        onUpdateField={endorsementUpload.updateTransformedField}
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
                            onClick={endorsementUpload.goBack}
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
                </div>

                <div>
                    {isUploadStep && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'gtl.endorsement.upload.uploadToBegin',
                                'Upload a file or load demo data to begin'
                            )}
                        </span>
                    )}

                    {!isUploadStep && !isPreviewStep && (
                        <Button
                            size="sm"
                            onClick={handleNext}
                            disabled={!endorsementUpload.canProceed}
                            className="inline-flex items-center gap-1.5 px-5! py-2! text-sm! font-medium! text-white! bg-blue-600! hover:bg-blue-700! disabled:bg-blue-400!"
                        >
                            {t('common.next', 'Next')}
                            <ArrowRight className="w-4 h-4" />
                        </Button>
                    )}

                    {isPreviewStep && (
                        <Button
                            size="sm"
                            onClick={endorsementUpload.handleSave}
                            disabled={
                                endorsementUpload.isSaving ||
                                !endorsementUpload.canProceed
                            }
                            className="inline-flex items-center gap-2 px-6! py-2.5! bg-blue-600! hover:bg-blue-700! disabled:bg-blue-400! text-white! text-sm! font-medium!"
                        >
                            {endorsementUpload.isSaving ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {t(
                                        'gtl.endorsement.upload.saving',
                                        'Saving...'
                                    )}
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    {t(
                                        'gtl.endorsement.upload.saveMembers',
                                        'Save Members'
                                    )}
                                </>
                            )}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
