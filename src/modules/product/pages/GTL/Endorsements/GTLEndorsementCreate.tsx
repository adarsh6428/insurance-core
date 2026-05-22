/**
 * GTLEndorsementCreate - 3-step wizard for creating GTL endorsements
 * Steps: Type -> Members -> Preview & Submit
 */
import { clsx } from 'clsx'
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Loader2,
    Upload,
    UserPlus,
} from 'lucide-react'
import React, { useCallback, useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'

import type { IGTLEndorsementMember } from '../services/gtlEndorsementService'

import { EndorsementBulkUpload } from './components/EndorsementBulkUpload'
import { EndorsementStepMembers } from './components/EndorsementStepMembers'
import { EndorsementStepPreview } from './components/EndorsementStepPreview'
import { EndorsementStepType } from './components/EndorsementStepType'
import {
    useGTLEndorsement,
    GTL_ENDORSEMENT_TYPE_LABELS,
} from './hooks/useGTLEndorsement'

// ============================================================================
// Types
// ============================================================================

interface IWizardStepConfig {
    key: 'type' | 'members' | 'preview'
    labelKey: string
    labelFallback: string
    number: number
}

// ============================================================================
// Constants
// ============================================================================

const WIZARD_STEPS: IWizardStepConfig[] = [
    {
        key: 'type',
        labelKey: 'gtl.endorsement.step.type',
        labelFallback: 'Endorsement Type',
        number: 1,
    },
    {
        key: 'members',
        labelKey: 'gtl.endorsement.step.members',
        labelFallback: 'Members',
        number: 2,
    },
    {
        key: 'preview',
        labelKey: 'gtl.endorsement.step.preview',
        labelFallback: 'Review & Submit',
        number: 3,
    },
]

// ============================================================================
// Action map for endorsement types
// ============================================================================

function getActionForType(
    selectedType: string | null
): 'ADD' | 'DELETE' | 'MODIFY' {
    switch (selectedType) {
        case 'MEMBER_ADDITION':
            return 'ADD'
        case 'MEMBER_DELETION':
            return 'DELETE'
        default:
            return 'MODIFY'
    }
}

// ============================================================================
// Component
// ============================================================================

export const GTLEndorsementCreate: React.FC = () => {
    const { t } = useTranslation()
    const { policyId } = useParams<{ policyId: string }>()
    const [searchParams] = useSearchParams()
    const quotationgroupid = searchParams.get('quotationgroupid') || ''
    const quotationid = searchParams.get('quotationid') || ''
    const navigate = useNavigate()

    const {
        wizardStep,
        selectedType,
        effectiveDate,
        members,
        premiumImpact,
        validationErrors,
        isLoading,
        isSubmitting,
        setWizardStep,
        selectType,
        setEffectiveDate,
        addMembers,
        updateMember,
        removeMember,
        handleSubmit,
        handleCalculatePremium,
        handleBulkUpload,
    } = useGTLEndorsement()

    const [inputMode, setInputMode] = useState<'bulk' | 'manual'>('bulk')

    useEffect(() => {
        setInputMode('bulk')
    }, [selectedType])

    const currentStepIndex = WIZARD_STEPS.findIndex((s) => s.key === wizardStep)

    const handleBack = () => {
        if (currentStepIndex === 0) {
            navigate(`/product/gtl/endorsements/${policyId || 'new'}`)
            return
        }
        setWizardStep(WIZARD_STEPS[currentStepIndex - 1].key)
    }

    const handleNext = () => {
        if (currentStepIndex < WIZARD_STEPS.length - 1) {
            const nextStep = WIZARD_STEPS[currentStepIndex + 1].key
            if (nextStep === 'preview' && quotationgroupid && quotationid) {
                handleCalculatePremium(quotationgroupid, quotationid)
            }
            setWizardStep(nextStep)
        }
    }

    const handleSubmitEndorsement = async () => {
        if (!policyId) return
        const success = await handleSubmit(
            policyId,
            quotationgroupid,
            quotationid
        )
        if (success) {
            navigate(`/product/gtl/endorsements/${policyId}`)
        }
    }

    const handleAddMember = useCallback(() => {
        const action = getActionForType(selectedType)
        const newMember: IGTLEndorsementMember = {
            serialNo: String(members.length + 1),
            action,
            memberData: {
                insuredName: '',
                age: undefined,
                gender: undefined,
                employeeId: '',
                sumAssured: undefined,
                salary: undefined,
                occupationClass: undefined,
                nomineeName: '',
                nomineeRelationship: '',
            },
        }
        addMembers([newMember])
    }, [selectedType, members.length, addMembers])

    const canProceed = (): boolean => {
        switch (wizardStep) {
            case 'type':
                return !!selectedType && !!effectiveDate
            case 'members':
                return members.length > 0
            case 'preview':
                return true
            default:
                return false
        }
    }

    return (
        <ErrorBoundary label="GTL Endorsement Create">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        onClick={handleBack}
                        className="text-gray-500! hover:bg-gray-100! dark:hover:bg-slate-800!"
                    />
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                            {t(
                                'gtl.endorsement.create.title',
                                'New GTL Endorsement'
                            )}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {selectedType
                                ? GTL_ENDORSEMENT_TYPE_LABELS[selectedType]
                                : t(
                                      'gtl.endorsement.create.subtitle',
                                      'Create a mid-term policy change for your GTL policy'
                                  )}
                        </p>
                    </div>
                </div>

                {/* Step indicator */}
                <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
                    {WIZARD_STEPS.map((step, idx) => {
                        const isActive = idx === currentStepIndex
                        const isCompleted = idx < currentStepIndex
                        return (
                            <React.Fragment key={step.key}>
                                {idx > 0 && (
                                    <div
                                        className={clsx(
                                            'flex-shrink-0 w-8 h-0.5 rounded-full',
                                            isCompleted
                                                ? 'bg-primary-500'
                                                : 'bg-gray-200 dark:bg-slate-700'
                                        )}
                                    />
                                )}
                                <div
                                    className={clsx(
                                        'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium flex-shrink-0 transition-colors',
                                        isActive &&
                                            'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400',
                                        isCompleted &&
                                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                                        !isActive &&
                                            !isCompleted &&
                                            'bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-gray-400'
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            'w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                                            isActive &&
                                                'bg-primary-500 text-white',
                                            isCompleted &&
                                                'bg-emerald-500 text-white',
                                            !isActive &&
                                                !isCompleted &&
                                                'bg-gray-300 dark:bg-slate-600 text-gray-600 dark:text-gray-400'
                                        )}
                                    >
                                        {isCompleted ? (
                                            <Check className="w-3 h-3" />
                                        ) : (
                                            step.number
                                        )}
                                    </span>
                                    <span className="hidden sm:inline">
                                        {t(step.labelKey, step.labelFallback)}
                                    </span>
                                </div>
                            </React.Fragment>
                        )
                    })}
                </div>

                {/* Step content */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
                    {wizardStep === 'type' && (
                        <EndorsementStepType
                            selectedType={selectedType}
                            effectiveDate={effectiveDate}
                            onSelectType={selectType}
                            onSetDate={setEffectiveDate}
                        />
                    )}

                    {wizardStep === 'members' && (
                        <div className="space-y-6">
                            {/* Input mode toggle */}
                            <div className="flex items-center gap-2 p-1 bg-gray-100 dark:bg-slate-800 rounded-lg w-fit">
                                <button
                                    type="button"
                                    onClick={() => setInputMode('bulk')}
                                    className={clsx(
                                        'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md transition-colors',
                                        inputMode === 'bulk'
                                            ? 'bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-400 shadow-sm'
                                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                    )}
                                >
                                    <Upload className="w-4 h-4" />
                                    {t(
                                        'gtl.endorsement.inputMode.bulk',
                                        'Bulk Upload'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setInputMode('manual')}
                                    className={clsx(
                                        'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md transition-colors',
                                        inputMode === 'manual'
                                            ? 'bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-400 shadow-sm'
                                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                    )}
                                >
                                    <UserPlus className="w-4 h-4" />
                                    {t(
                                        'gtl.endorsement.inputMode.manual',
                                        'Add One by One'
                                    )}
                                </button>
                            </div>

                            {/* Bulk upload panel — only in bulk mode */}
                            {inputMode === 'bulk' && selectedType && (
                                <EndorsementBulkUpload
                                    endorsementType={selectedType}
                                    onMembersUploaded={(uploadedMembers) =>
                                        handleBulkUpload(uploadedMembers)
                                    }
                                />
                            )}

                            {/* Member list + (in manual mode) Add Member button */}
                            <EndorsementStepMembers
                                members={members}
                                selectedType={selectedType}
                                validationErrors={validationErrors}
                                onAddMember={
                                    inputMode === 'manual'
                                        ? handleAddMember
                                        : undefined
                                }
                                onRemoveMember={removeMember}
                                onUpdateMember={updateMember}
                            />
                        </div>
                    )}

                    {wizardStep === 'preview' && (
                        <EndorsementStepPreview
                            selectedType={selectedType}
                            effectiveDate={effectiveDate}
                            members={members}
                            premiumImpact={premiumImpact}
                            isLoading={isLoading}
                        />
                    )}
                </div>

                {/* Footer actions */}
                <div className="flex items-center justify-between mt-6">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleBack}
                        className="px-4! py-2! text-sm! font-medium! text-gray-700! dark:text-gray-300! hover:bg-gray-100! dark:hover:bg-slate-800!"
                    >
                        {currentStepIndex === 0
                            ? t('common.cancel', 'Cancel')
                            : t('common.back', 'Back')}
                    </Button>

                    {wizardStep === 'preview' ? (
                        <Button
                            size="sm"
                            onClick={handleSubmitEndorsement}
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-2 px-5! py-2.5! text-sm! font-medium! text-white! bg-primary-600! hover:bg-primary-700! shadow-sm!"
                        >
                            {isSubmitting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Check className="w-4 h-4" />
                            )}
                            {t('gtl.endorsement.submit', 'Submit Endorsement')}
                        </Button>
                    ) : (
                        <Button
                            size="sm"
                            onClick={handleNext}
                            disabled={!canProceed()}
                            className="inline-flex items-center gap-2 px-5! py-2.5! text-sm! font-medium! text-white! bg-primary-600! hover:bg-primary-700! shadow-sm!"
                        >
                            {t('common.next', 'Next')}
                            <ArrowRight className="w-4 h-4" />
                        </Button>
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
}
