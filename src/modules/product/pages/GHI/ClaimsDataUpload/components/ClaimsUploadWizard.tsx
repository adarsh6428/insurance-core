/**
 * ClaimsUploadWizard — 4-step wizard for claims data upload.
 *
 * Reuses UploadStep and ColumnMappingStep from MemberDataUpload.
 * Claims-specific: no demography generation, no auto-numbering.
 */
import React, { useState, useCallback, useMemo } from 'react'
import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    RotateCcw,
    Check,
    AlertCircle as AlertCircleIcon,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useClaimsUpload } from '../hooks/useClaimsUpload'
import { UploadStep } from '../../MemberDataUpload/components/UploadStep'
import { ClaimsPreviewStep } from './ClaimsPreviewStep'
import type {
    TransformedClaimsRecord,
    IClaimsUploadSummary,
    IClaimsDataKeyword,
} from '../../types/ghiClaimsUpload.types'

interface ClaimsUploadWizardProps {
    groupId: string
    onClose: () => void
    onSaveComplete?: (
        claims: TransformedClaimsRecord[],
        summary: IClaimsUploadSummary
    ) => void
}

export const ClaimsUploadWizard: React.FC<ClaimsUploadWizardProps> = ({
    groupId,
    onClose,
    onSaveComplete,
}) => {
    const { t } = useTranslation()
    const [saveComplete, setSaveComplete] = useState(false)
    const [savedSummary, setSavedSummary] =
        useState<IClaimsUploadSummary | null>(null)

    const handleSaveComplete = useCallback(
        (claims: TransformedClaimsRecord[], summary: IClaimsUploadSummary) => {
            setSavedSummary(summary)
            setSaveComplete(true)
            onSaveComplete?.(claims, summary)
        },
        [onSaveComplete]
    )

    const upload = useClaimsUpload({
        groupId,
        onSaveComplete: handleSaveComplete,
    })

    const indicatorSteps = useMemo(
        () => upload.steps.map((s) => ({ id: s.key, label: s.label })),
        [upload.steps]
    )

    const handleStartOver = useCallback(() => {
        if (
            confirm(
                t(
                    'ghi.claimsUpload.startOverConfirm',
                    'Are you sure you want to start over? All current progress will be lost.'
                )
            )
        ) {
            upload.resetWizard()
        }
    }, [upload, t])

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

    // Post-save summary
    if (saveComplete && savedSummary) {
        return (
            <div className="space-y-6 text-center py-8">
                <div className="w-16 h-16 mx-auto bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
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
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                        {t(
                            'ghi.claimsUpload.savedSuccess',
                            'Claims Data Saved Successfully'
                        )}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                        {savedSummary.totalClaims} claims records saved
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                    {Object.entries(savedSummary.statusBreakdown).map(
                        ([status, count]) => (
                            <div
                                key={status}
                                className="bg-gray-50 dark:bg-gray-800 rounded-lg p-2 text-center"
                            >
                                <p className="text-xs text-gray-500 uppercase">
                                    {status}
                                </p>
                                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                    {count}
                                </p>
                            </div>
                        )
                    )}
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                    {t('common.done', 'Done')}
                </button>
            </div>
        )
    }

    const isUploadStep = upload.currentStep === 'upload'
    const isPreviewStep = upload.currentStep === 'preview'

    return (
        <div className="space-y-6">
            <StepIndicator
                steps={indicatorSteps}
                currentStep={upload.currentStep}
                variant="default"
                compact
            />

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
                    <ClaimsColumnMappingStep
                        mappings={upload.columnMappings}
                        keywords={upload.keywords}
                        rawData={upload.rawData}
                        stats={upload.columnMappingStats}
                        onChangeTarget={upload.updateColumnMapping}
                    />
                )}

                {upload.currentStep === 'valueMapping' && (
                    <ClaimsValueMappingStep
                        valueMappings={upload.valueMappings}
                        keywords={upload.keywords}
                        rawData={upload.rawData}
                        columnMappings={upload.columnMappings}
                        onUpdateMapping={upload.updateValueMapping}
                    />
                )}

                {upload.currentStep === 'preview' && (
                    <ClaimsPreviewStep
                        data={upload.transformedData}
                        errors={upload.validationErrors}
                        keywords={upload.keywords}
                    />
                )}
            </div>

            {/* Navigation footer */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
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
                    {!isUploadStep && (
                        <button
                            type="button"
                            onClick={handleStartOver}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            {t('ghi.claimsUpload.startOver', 'Start Over')}
                        </button>
                    )}
                </div>

                <div>
                    {isUploadStep && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'ghi.claimsUpload.uploadToBegin',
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
                                    {t('ghi.claimsUpload.saving', 'Saving...')}
                                </>
                            ) : (
                                t(
                                    'ghi.claimsUpload.saveClaims',
                                    'Save Claims Data'
                                )
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Inline sub-components for column/value mapping (claims-specific wrappers)
// ============================================================================

import { Card } from '@/components/ui/Card'

import type {
    IColumnMapping,
    IValueMapping,
    IRawExcelData,
} from '../../types/ghiMemberUpload.types'
import { getSampleValues } from '../../services'

/** Claims column mapping step — simplified version (no ProductConfig dependency) */
const ClaimsColumnMappingStep: React.FC<{
    mappings: IColumnMapping[]
    keywords: IClaimsDataKeyword[]
    rawData: IRawExcelData
    stats: {
        mapped: number
        total: number
        mandatoryMissing: Array<{ keyword: string; caption: string }>
    }
    onChangeTarget: (sourceIndex: number, targetKeyword: string) => void
}> = ({ mappings, keywords, rawData, stats, onChangeTarget }) => {
    const { t } = useTranslation()
    const assignedKeywords = new Set(
        mappings.map((m) => m.targetKeyword).filter(Boolean)
    )

    return (
        <Card variant="default" padding="none">
            <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {t('ghi.claimsUpload.mapColumns', 'Map Columns')}
                    </h3>
                    <span className="text-xs text-gray-500">
                        {stats.mapped} of {stats.total} mapped
                    </span>
                </div>

                {stats.mandatoryMissing.length > 0 && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950 rounded-lg px-3 py-2">
                        Missing mandatory:{' '}
                        {stats.mandatoryMissing
                            .map((k) => k.caption)
                            .join(', ')}
                    </div>
                )}

                <div className="max-h-96 overflow-y-auto space-y-2">
                    {mappings.map((mapping) => {
                        const sampleVals = rawData
                            ? getSampleValues(rawData, mapping.sourceColumn, 3)
                            : []
                        return (
                            <div
                                key={mapping.sourceIndex}
                                className="flex items-center gap-3 py-2 border-b border-gray-100 dark:border-gray-800 last:border-0"
                            >
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                                        {mapping.sourceColumn}
                                    </p>
                                    {sampleVals.length > 0 && (
                                        <p className="text-xs text-gray-400 truncate">
                                            {sampleVals.join(', ')}
                                        </p>
                                    )}
                                </div>
                                <span className="text-gray-400">→</span>
                                <select
                                    value={mapping.targetKeyword}
                                    onChange={(e) =>
                                        onChangeTarget(
                                            mapping.sourceIndex,
                                            e.target.value
                                        )
                                    }
                                    className="flex-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                >
                                    <option value="">
                                        {t(
                                            'ghi.claimsUpload.unmapped',
                                            '— Unmapped —'
                                        )}
                                    </option>
                                    {keywords.map((kw) => (
                                        <option
                                            key={kw.keyword}
                                            value={kw.keyword}
                                            disabled={
                                                assignedKeywords.has(
                                                    kw.keyword
                                                ) &&
                                                mapping.targetKeyword !==
                                                    kw.keyword
                                            }
                                        >
                                            {kw.caption}{' '}
                                            {kw.isMandatory ? '*' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )
                    })}
                </div>
            </div>
        </Card>
    )
}

/** Claims value mapping step — inline implementation (no member-specific deps) */
const ClaimsValueMappingStep: React.FC<{
    valueMappings: IValueMapping[]
    keywords: IClaimsDataKeyword[]
    rawData: IRawExcelData | null
    columnMappings: IColumnMapping[]
    onUpdateMapping: (
        keyword: string,
        sourceValue: string,
        targetValue: string
    ) => void
}> = ({ valueMappings, keywords, onUpdateMapping }) => {
    const { t } = useTranslation()
    const kwMap = new Map(keywords.map((k) => [k.keyword, k]))

    return (
        <Card variant="default" padding="none">
            <div className="p-4 space-y-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {t('ghi.claimsUpload.mapValues', 'Map Values')}
                </h3>
                {valueMappings.map((vm) => {
                    const kw = kwMap.get(vm.keyword)
                    if (!kw) return null
                    const allSourceValues = [
                        ...Object.keys(vm.mappings),
                        ...vm.unmappedValues,
                    ].sort()
                    const isComplete = vm.unmappedValues.length === 0

                    return (
                        <div
                            key={vm.keyword}
                            className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
                        >
                            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                                <div className="flex items-center gap-2">
                                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                        {kw.caption}
                                    </h4>
                                    <span className="text-xs text-gray-500">
                                        ({kw.keyword})
                                    </span>
                                </div>
                                {isComplete ? (
                                    <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                                        <Check className="w-3.5 h-3.5" /> All
                                        mapped
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                                        <AlertCircleIcon className="w-3.5 h-3.5" />{' '}
                                        {vm.unmappedValues.length} unmapped
                                    </span>
                                )}
                            </div>
                            <div className="divide-y divide-gray-100 dark:divide-gray-700">
                                {allSourceValues.map((sourceValue) => {
                                    const currentTarget =
                                        vm.mappings[sourceValue] || ''
                                    const isUnmapped = !currentTarget
                                    return (
                                        <div
                                            key={sourceValue}
                                            className="flex items-center gap-3 px-4 py-2"
                                        >
                                            <div className="flex-1 min-w-0">
                                                <span
                                                    className={`text-sm ${isUnmapped ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-gray-700 dark:text-gray-300'}`}
                                                >
                                                    &quot;{sourceValue}&quot;
                                                </span>
                                            </div>
                                            <span className="text-gray-400 text-sm flex-shrink-0">
                                                →
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <select
                                                    className={`w-full text-sm border rounded-md px-2 py-1 bg-white dark:bg-gray-800 ${isUnmapped ? 'border-amber-300 dark:border-amber-600' : 'border-gray-300 dark:border-gray-600'} text-gray-900 dark:text-gray-100`}
                                                    value={currentTarget}
                                                    onChange={(e) =>
                                                        onUpdateMapping(
                                                            vm.keyword,
                                                            sourceValue,
                                                            e.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="">
                                                        — Select —
                                                    </option>
                                                    <option value="__SKIP__">
                                                        — Skip (leave empty) —
                                                    </option>
                                                    {kw.options.map((o) => (
                                                        <option
                                                            key={o.value}
                                                            value={o.value}
                                                        >
                                                            {o.display} (
                                                            {o.value})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </div>
        </Card>
    )
}
