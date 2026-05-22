import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useAuthStore } from '@/store'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { intimateClaim } from '@/services/claimService'
import { ClaimIntimateForm } from './components/ClaimIntimateForm'
import { ClaimIntimateDocuments } from './components/ClaimIntimateDocuments'

interface IIntimateFormData {
    policyNumber: string
    lossDate: string
    lossDescription: string
    lossType: string
    lossLocation: string
    estimatedAmount: string
    claimantName: string
    claimantType: string
    claimantContact: string
    claimantEmail: string
}

const INITIAL_FORM: IIntimateFormData = {
    policyNumber: '',
    lossDate: '',
    lossDescription: '',
    lossType: '',
    lossLocation: '',
    estimatedAmount: '',
    claimantName: '',
    claimantType: 'INSURED',
    claimantContact: '',
    claimantEmail: '',
}

const ClaimIntimate: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const user = useAuthStore((s) => s.user)
    const [formData, setFormData] = useState<IIntimateFormData>(INITIAL_FORM)
    const [errors, setErrors] = useState<
        Partial<Record<keyof IIntimateFormData, string>>
    >({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isPolicySearching, setIsPolicySearching] = useState(false)
    const [isPolicyValid, setIsPolicyValid] = useState<boolean | null>(null)
    const [isClaimantOpen, setIsClaimantOpen] = useState(false)

    const updateField = useCallback(
        <K extends keyof IIntimateFormData>(
            field: K,
            value: IIntimateFormData[K]
        ) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setErrors((prev) => ({ ...prev, [field]: '' }))
        },
        []
    )

    const handlePolicySearch = useCallback(async () => {
        if (!formData.policyNumber.trim()) {
            setErrors((prev) => ({
                ...prev,
                policyNumber: t(
                    'claims.intimate.validation.policyRequired',
                    'Policy number is required'
                ),
            }))
            return
        }
        setIsPolicySearching(true)
        try {
            await new Promise((resolve) => setTimeout(resolve, 800))
            setIsPolicyValid(true)
        } catch {
            setIsPolicyValid(false)
        } finally {
            setIsPolicySearching(false)
        }
    }, [formData.policyNumber, t])

    const validate = useCallback((): boolean => {
        const newErrors: Partial<Record<keyof IIntimateFormData, string>> = {}
        if (!formData.policyNumber.trim())
            newErrors.policyNumber = t(
                'claims.intimate.validation.policyRequired',
                'Policy number is required'
            )
        if (!formData.lossDate)
            newErrors.lossDate = t(
                'claims.intimate.validation.lossDateRequired',
                'Loss date is required'
            )
        if (!formData.lossDescription.trim())
            newErrors.lossDescription = t(
                'claims.intimate.validation.lossDescriptionRequired',
                'Loss description is required'
            )
        if (!formData.lossType)
            newErrors.lossType = t(
                'claims.intimate.validation.lossTypeRequired',
                'Loss type is required'
            )
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [formData, t])

    const handleSubmit = useCallback(async () => {
        if (!validate()) return
        setIsSubmitting(true)
        try {
            const result = await intimateClaim({
                policynumber: formData.policyNumber,
                lossdate: formData.lossDate,
                lossdescription: formData.lossDescription,
                losstype: formData.lossType,
                losslocation: formData.lossLocation,
                claimamount: formData.estimatedAmount
                    ? parseFloat(formData.estimatedAmount)
                    : undefined,
                claimantdetails: isClaimantOpen
                    ? {
                          claimantname: formData.claimantName || undefined,
                          claimanttype: formData.claimantType || undefined,
                          contactnumber: formData.claimantContact || undefined,
                          email: formData.claimantEmail || undefined,
                      }
                    : undefined,
                userid: user?.id || 'SYSTEM',
            })

            if (result) {
                toast.success(
                    t(
                        'claims.intimate.successWithNumber',
                        'Claim {{number}} intimated successfully',
                        { number: result.claimnumber }
                    )
                )
                navigate(`/product/claims/${result.claimid}`)
            } else {
                toast.success(
                    t('claims.intimate.success', 'Claim intimated successfully')
                )
                navigate('/product/claims')
            }
        } catch (error) {
            logger.error('ClaimIntimate', 'Failed to intimate claim', error)
            toast.error(
                t(
                    'claims.intimate.error',
                    'Failed to intimate claim. Please try again.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }, [formData, validate, navigate, user, isClaimantOpen, t])

    const handleBack = useCallback(() => {
        navigate('/product/claims')
    }, [navigate])

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={handleBack}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                        {t('claims.intimate.title', 'Intimate New Claim')}
                    </h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                        {t(
                            'claims.intimate.subtitle',
                            'Register a new insurance claim'
                        )}
                    </p>
                </div>
            </div>

            <div className="max-w-3xl space-y-6">
                <ClaimIntimateForm
                    formData={formData}
                    errors={errors}
                    isPolicySearching={isPolicySearching}
                    isPolicyValid={isPolicyValid}
                    onUpdateField={updateField}
                    onPolicySearch={handlePolicySearch}
                />

                <ClaimIntimateDocuments
                    isClaimantOpen={isClaimantOpen}
                    claimantName={formData.claimantName}
                    claimantType={formData.claimantType}
                    claimantContact={formData.claimantContact}
                    claimantEmail={formData.claimantEmail}
                    onToggle={() => setIsClaimantOpen(!isClaimantOpen)}
                    onClaimantNameChange={(v) => updateField('claimantName', v)}
                    onClaimantTypeChange={(v) => updateField('claimantType', v)}
                    onClaimantContactChange={(v) =>
                        updateField('claimantContact', v)
                    }
                    onClaimantEmailChange={(v) =>
                        updateField('claimantEmail', v)
                    }
                />

                {/* Actions */}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 px-6 py-2.5 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg shadow-sm transition-colors disabled:opacity-50"
                    >
                        {isSubmitting && (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        {t('claims.intimate.submit', 'Submit Claim')}
                    </button>
                </div>
            </div>
        </div>
    )
}

export { ClaimIntimate }
