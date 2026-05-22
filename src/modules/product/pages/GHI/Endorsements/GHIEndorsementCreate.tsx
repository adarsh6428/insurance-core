import React, { useCallback } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { clsx } from 'clsx'
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { EndorsementStepType } from './components/EndorsementStepType'
import { EndorsementStepMembers } from './components/EndorsementStepMembers'
import { EndorsementStepPreview } from './components/EndorsementStepPreview'
import { useGHIEndorsement } from './hooks/useGHIEndorsement'
import { GHI_ENDORSEMENT_TYPE_LABELS } from '../types/ghiEndorsement.types'
import type { IGHIEndorsementMember } from '../types/ghiEndorsement.types'

interface IWizardStepConfig {
    key: 'type' | 'members' | 'preview'
    labelKey: string
    labelFallback: string
    number: number
}

const WIZARD_STEPS: IWizardStepConfig[] = [
    {
        key: 'type',
        labelKey: 'ghi.endorsement.step.type',
        labelFallback: 'Endorsement Type',
        number: 1,
    },
    {
        key: 'members',
        labelKey: 'ghi.endorsement.step.members',
        labelFallback: 'Members',
        number: 2,
    },
    {
        key: 'preview',
        labelKey: 'ghi.endorsement.step.preview',
        labelFallback: 'Review & Submit',
        number: 3,
    },
]

export const GHIEndorsementCreate: React.FC = () => {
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
        removeMember,
        handleSubmit,
        handleCalculatePremium,
    } = useGHIEndorsement()

    const currentStepIndex = WIZARD_STEPS.findIndex((s) => s.key === wizardStep)

    const handleBack = () => {
        if (currentStepIndex === 0) {
            navigate(`/product/ghi/endorsements/${policyId || 'new'}`)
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
            navigate(`/product/ghi/endorsements/${policyId}`)
        }
    }

    const handleAddMember = useCallback(() => {
        const action =
            selectedType === 'DELETION'
                ? 'DELETE'
                : selectedType === 'CORRECTION'
                  ? 'MODIFY'
                  : 'ADD'
        const newMember: IGHIEndorsementMember = {
            serialNo: String(members.length + 1),
            action,
            memberData: {
                insuredName: '',
                age: undefined,
                gender: undefined,
                insuredRelationship: '',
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
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <button
                    type="button"
                    onClick={handleBack}
                    className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                        {t('endorsement.create.title', 'New Endorsement')}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {selectedType
                            ? GHI_ENDORSEMENT_TYPE_LABELS[selectedType]
                            : t(
                                  'endorsement.create.subtitle',
                                  'Create a mid-term policy change'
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
                                        isActive && 'bg-primary-500 text-white',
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
                    <EndorsementStepMembers
                        members={members}
                        selectedType={selectedType}
                        validationErrors={validationErrors}
                        onAddMember={handleAddMember}
                        onRemoveMember={removeMember}
                    />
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
                <button
                    type="button"
                    onClick={handleBack}
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                    {currentStepIndex === 0
                        ? t('common.cancel', 'Cancel')
                        : t('common.back', 'Back')}
                </button>

                {wizardStep === 'preview' ? (
                    <button
                        type="button"
                        onClick={handleSubmitEndorsement}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-sm"
                    >
                        {isSubmitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Check className="w-4 h-4" />
                        )}
                        {t('endorsement.submit', 'Submit Endorsement')}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleNext}
                        disabled={!canProceed()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-sm"
                    >
                        {t('common.next', 'Next')}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    )
}
