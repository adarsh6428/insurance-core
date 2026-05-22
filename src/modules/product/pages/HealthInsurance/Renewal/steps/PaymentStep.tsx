/**
 * PaymentStep — Step 5: Health declaration, payment mode, submit renewal
 */
import { useState } from 'react'
import {
    CreditCard,
    Landmark,
    Smartphone,
    ArrowLeft,
    CheckCircle2,
    FileText,
    AlertTriangle,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { RenewalConfirmation } from '../components/RenewalConfirmation'
import { HEALTH_DECLARATION_QUESTIONS } from '../data/renewalDemoData'
import type { IRenewalFormData } from '../types'

function formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
    }).format(amount)
}

const PAYMENT_MODES = [
    {
        value: 'ONLINE' as const,
        label: 'Online Payment',
        description: 'UPI, Net Banking, Debit/Credit Card',
        Icon: CreditCard,
    },
    {
        value: 'NEFT' as const,
        label: 'NEFT / RTGS',
        description: 'Direct bank transfer',
        Icon: Landmark,
    },
    {
        value: 'CHEQUE' as const,
        label: 'Cheque',
        description: 'Pay by demand draft / cheque',
        Icon: Smartphone,
    },
]

interface PaymentStepProps {
    formData: IRenewalFormData
    onUpdateFormData: (updates: Partial<IRenewalFormData>) => void
    onSubmit: () => void
    isSubmitting: boolean
    onPrev: () => void
    onBackToPolicy: () => void
}

export const PaymentStep = ({
    formData,
    onUpdateFormData,
    onSubmit,
    isSubmitting,
    onPrev,
    onBackToPolicy,
}: PaymentStepProps) => {
    const { t } = useTranslation()
    const [declarations, setDeclarations] = useState<
        Record<number, 'yes' | 'no'>
    >(() =>
        Object.fromEntries(
            HEALTH_DECLARATION_QUESTIONS.map((_, i) => [i, 'no' as const])
        )
    )
    const [agreedToTerms, setAgreedToTerms] = useState(false)

    // Success state
    if (formData.isSubmitted && formData.renewedPolicyNumber) {
        const policy = formData.sourcePolicy
        const expiryDate = new Date(policy.policyEndDate)
        const newStart = new Date(expiryDate)
        newStart.setDate(newStart.getDate() + 1)
        const newEnd = new Date(newStart)
        newEnd.setFullYear(newEnd.getFullYear() + 1)
        newEnd.setDate(newEnd.getDate() - 1)

        return (
            <RenewalConfirmation
                policyNumber={policy.policyNumber}
                renewedPolicyNumber={formData.renewedPolicyNumber}
                planName={policy.planName}
                memberCount={formData.members.length}
                totalPremium={formData.premiumComparison?.renewalTotal || 0}
                effectiveDate={newStart.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                })}
                expiryDate={newEnd.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                })}
                onBackToPolicy={onBackToPolicy}
            />
        )
    }

    const premiumAmount = formData.premiumComparison?.renewalTotal || 0
    const allDeclared = HEALTH_DECLARATION_QUESTIONS.every(
        (_, i) => declarations[i] !== undefined
    )
    const hasYesDeclaration = Object.values(declarations).some(
        (v) => v === 'yes'
    )
    const canSubmit = formData.paymentMode && allDeclared && agreedToTerms

    return (
        <div className="space-y-6">
            {/* Premium to Pay */}
            <div className="rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 p-5 flex items-center justify-between">
                <div>
                    <p className="text-xs text-primary-600 dark:text-primary-400 mb-0.5">
                        Renewal Premium Payable
                    </p>
                    <p className="text-2xl font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                        {formatINR(premiumAmount)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Inclusive of GST · {formData.members.length} members ·{' '}
                        {formData.sourcePolicy.planName}
                    </p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-primary-400" />
            </div>

            {/* Health Declaration */}
            <div>
                <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-4.5 h-4.5 text-primary-500" />
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        Health Declaration
                    </h4>
                    <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded-full font-medium">
                        Required
                    </span>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700/50 overflow-hidden">
                    {HEALTH_DECLARATION_QUESTIONS.map((question, i) => (
                        <div
                            key={i}
                            className="px-4 py-3 bg-white dark:bg-slate-800 flex items-start gap-3"
                        >
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-700 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                                {i + 1}
                            </span>
                            <div className="flex-1">
                                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mb-2">
                                    {question}
                                </p>
                                <div className="flex items-center gap-3">
                                    {(['no', 'yes'] as const).map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() =>
                                                setDeclarations((prev) => ({
                                                    ...prev,
                                                    [i]: val,
                                                }))
                                            }
                                            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                                                declarations[i] === val
                                                    ? val === 'yes'
                                                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-300 dark:border-amber-700'
                                                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700'
                                                    : 'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-600 hover:border-slate-300'
                                            }`}
                                        >
                                            {val === 'yes' ? 'Yes' : 'No'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {hasYesDeclaration && (
                    <div className="flex items-start gap-2 mt-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/40">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                        <p className="text-[11px] text-amber-700 dark:text-amber-400">
                            One or more declarations require review. Renewal may
                            be subject to underwriting assessment and additional
                            premium loading.
                        </p>
                    </div>
                )}
            </div>

            {/* Payment Mode Selection */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    {t(
                        'health.renewal.selectPaymentMode',
                        'Select Payment Mode'
                    )}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {PAYMENT_MODES.map((mode) => {
                        const isSelected = formData.paymentMode === mode.value
                        return (
                            <button
                                key={mode.value}
                                type="button"
                                onClick={() =>
                                    onUpdateFormData({
                                        paymentMode: mode.value,
                                    })
                                }
                                className={`rounded-xl border p-4 text-left transition-all ${
                                    isSelected
                                        ? 'border-primary-500 dark:border-primary-400 bg-primary-50/50 dark:bg-primary-900/20 shadow-sm'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div
                                        className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                            isSelected
                                                ? 'bg-primary-100 dark:bg-primary-800 text-primary-600 dark:text-primary-400'
                                                : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                        }`}
                                    >
                                        <mode.Icon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p
                                            className={`text-sm font-semibold ${
                                                isSelected
                                                    ? 'text-primary-700 dark:text-primary-300'
                                                    : 'text-slate-800 dark:text-slate-200'
                                            }`}
                                        >
                                            {mode.label}
                                        </p>
                                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                                            {mode.description}
                                        </p>
                                    </div>
                                </div>
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Terms Declaration */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        className="mt-1 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        I hereby declare that all the information provided above
                        is true and correct to the best of my knowledge. I
                        understand that any misrepresentation or non-disclosure
                        of material facts may render the policy void. I agree to
                        the terms, conditions, and exclusions of the renewed
                        policy as per the policy wordings filed with IRDAI. I
                        authorize the deduction of the renewal premium of{' '}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatINR(premiumAmount)}
                        </span>{' '}
                        from the selected payment method.
                    </span>
                </label>
            </div>

            {/* Navigation */}
            <div className="flex justify-between">
                <Button
                    variant="ghost"
                    size="lg"
                    icon={<ArrowLeft />}
                    onClick={onPrev}
                >
                    {t('common.back', 'Back')}
                </Button>
                <Button
                    variant="primary"
                    size="lg"
                    onClick={onSubmit}
                    disabled={!canSubmit || isSubmitting}
                    loading={isSubmitting}
                >
                    {isSubmitting
                        ? 'Processing Payment...'
                        : `Pay ${formatINR(premiumAmount)} & Renew Policy`}
                </Button>
            </div>
        </div>
    )
}
