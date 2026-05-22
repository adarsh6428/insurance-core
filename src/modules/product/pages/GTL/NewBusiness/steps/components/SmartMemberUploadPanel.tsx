/**
 * SmartMemberUploadPanel - Inline 4-step smart member upload panel
 *
 * Reuses existing upload hooks/components from MemberDataUpload:
 * Upload -> Column Mapping -> Value Mapping -> Preview & Save
 *
 * Designed for inline use within the plan detail Members tab.
 */
import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    RotateCcw,
    Users,
    Upload,
} from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'
import { ColumnMappingStep } from '@modules/product/pages/GTL/MemberDataUpload/components/ColumnMappingStep'
import { MemberPreviewStep } from '@modules/product/pages/GTL/MemberDataUpload/components/MemberPreviewStep'
import { UploadStep } from '@modules/product/pages/GTL/MemberDataUpload/components/UploadStep'
import { ValueMappingStep } from '@modules/product/pages/GTL/MemberDataUpload/components/ValueMappingStep'
import { useMemberUpload } from '@modules/product/pages/GTL/MemberDataUpload/hooks/useMemberUpload'

import type {
    IGTLDemographyRow,
    IGTLMemberRecord,
    IGTLDesignationMapping,
} from '../../../types/gtl.types'

import type { TransformedMemberRecord } from '@/shared/types/ghiMemberUpload.types'

interface ISmartMemberUploadPanelProps {
    groupId: string
    quotationId?: string
    planConfig: {
        saType: string
        flatAmount?: number
        salaryMultiplier?: number
        designationMappings?: IGTLDesignationMapping[]
    }
    existingMembers?: IGTLMemberRecord[]
    onMembersUploaded: (
        members: TransformedMemberRecord[],
        demography?: IGTLDemographyRow[]
    ) => void
    readOnly?: boolean
}

export const SmartMemberUploadPanel: React.FC<ISmartMemberUploadPanelProps> = ({
    groupId,
    quotationId,
    existingMembers,
    onMembersUploaded,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [showUploadWizard, setShowUploadWizard] = useState(
        !existingMembers || existingMembers.length === 0
    )
    const [saveComplete, setSaveComplete] = useState(false)
    const [savedCount, setSavedCount] = useState(0)

    const handleSaveComplete = useCallback(
        (
            members: TransformedMemberRecord[],
            demography?: IGTLDemographyRow[]
        ) => {
            setSavedCount(members.length)
            setSaveComplete(true)
            setShowUploadWizard(false)
            onMembersUploaded(members, demography)
        },
        [onMembersUploaded]
    )

    const upload = useMemberUpload({
        groupId,
        quotationId,
        onSaveComplete: handleSaveComplete,
    })

    const indicatorSteps = useMemo(
        () => upload.steps.map((s) => ({ id: s.key, label: s.label })),
        [upload.steps]
    )

    const handleStartOver = useCallback(() => {
        upload.resetWizard()
        setSaveComplete(false)
    }, [upload])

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

    const hasMembers =
        (existingMembers && existingMembers.length > 0) || saveComplete

    // Show member summary when data exists and not in upload mode
    if (hasMembers && !showUploadWizard) {
        const members = existingMembers || []
        const memberCount = saveComplete ? savedCount : members.length
        const totalSA = members.reduce((sum, m) => sum + (m.sumAssured || 0), 0)

        return (
            <div className="space-y-4">
                {/* Summary header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-green-500" />
                        <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            {t('gtl.wizard.plans.memberData', 'Member Data')}
                        </h4>
                    </div>
                    {!readOnly && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<Upload />}
                            onClick={() => {
                                handleStartOver()
                                setShowUploadWizard(true)
                            }}
                            className="text-primary-600! dark:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                        >
                            {t('gtl.wizard.plans.reUpload', 'Re-upload')}
                        </Button>
                    )}
                </div>

                {/* Summary stats */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30">
                        <p className="text-[10px] text-blue-600 dark:text-blue-400 uppercase tracking-wider font-medium">
                            Members
                        </p>
                        <p className="text-lg font-bold text-blue-700 dark:text-blue-300">
                            {memberCount}
                        </p>
                    </div>
                    {totalSA > 0 && (
                        <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30">
                            <p className="text-[10px] text-green-600 dark:text-green-400 uppercase tracking-wider font-medium">
                                Total SA
                            </p>
                            <p className="text-lg font-bold text-green-700 dark:text-green-300">
                                {formatAmount(totalSA)}
                            </p>
                        </div>
                    )}
                    {members.length > 0 && (
                        <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/30">
                            <p className="text-[10px] text-purple-600 dark:text-purple-400 uppercase tracking-wider font-medium">
                                Avg SA
                            </p>
                            <p className="text-lg font-bold text-purple-700 dark:text-purple-300">
                                {formatAmount(totalSA / members.length)}
                            </p>
                        </div>
                    )}
                </div>

                {/* Member table preview */}
                {members.length > 0 && (
                    <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto overflow-y-hidden">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                    <th className="px-3 py-2 text-left font-medium text-gray-500">
                                        #
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-500">
                                        {t('gtl.wizard.plans.empId', 'Emp ID')}
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-500">
                                        {t(
                                            'gtl.wizard.plans.memberName',
                                            'Name'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-center font-medium text-gray-500">
                                        {t('gtl.wizard.plans.age', 'Age')}
                                    </th>
                                    <th className="px-3 py-2 text-center font-medium text-gray-500">
                                        {t('gtl.wizard.plans.gender', 'Gender')}
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-500">
                                        {t(
                                            'gtl.wizard.plans.occupation',
                                            'Occ. Class'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-500">
                                        {t(
                                            'gtl.wizard.plans.sumAssured',
                                            'Sum Assured'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {members.slice(0, 10).map((member, idx) => (
                                    <tr
                                        key={
                                            member.employeeId || `member-${idx}`
                                        }
                                        className="border-b border-gray-100 dark:border-slate-800 last:border-0"
                                    >
                                        <td className="px-3 py-2 text-gray-400">
                                            {idx + 1}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                            {member.employeeId}
                                        </td>
                                        <td className="px-3 py-2 text-gray-900 dark:text-gray-100">
                                            {member.insuredName}
                                        </td>
                                        <td className="px-3 py-2 text-center text-gray-700 dark:text-gray-300">
                                            {member.age}
                                        </td>
                                        <td className="px-3 py-2 text-center text-gray-700 dark:text-gray-300">
                                            {member.gender === 'MALE'
                                                ? 'M'
                                                : member.gender === 'FEMALE'
                                                  ? 'F'
                                                  : member.gender ===
                                                      'THIRD_GENDER'
                                                    ? 'T'
                                                    : '-'}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                            {member.occupationClass}
                                        </td>
                                        <td className="px-3 py-2 text-right text-gray-900 dark:text-gray-100">
                                            {member.sumAssured?.toLocaleString(
                                                'en-IN'
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {members.length > 10 && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                        {t(
                            'gtl.wizard.plans.showingFirst',
                            'Showing first 10 of {{total}} members',
                            {
                                total: members.length,
                            }
                        )}
                    </p>
                )}
            </div>
        )
    }

    // Upload wizard flow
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

            {/* Navigation footer */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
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

                    {/* Back to summary if members exist */}
                    {isUploadStep && hasMembers && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<ArrowLeft />}
                            onClick={() => setShowUploadWizard(false)}
                            className="text-gray-600! dark:text-gray-400! hover:text-gray-900! dark:hover:text-gray-200!"
                        >
                            {t(
                                'gtl.wizard.plans.backToSummary',
                                'Back to Summary'
                            )}
                        </Button>
                    )}
                </div>

                <div>
                    {isUploadStep && !hasMembers && (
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
                            iconPosition="right"
                            icon={<ArrowRight />}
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
