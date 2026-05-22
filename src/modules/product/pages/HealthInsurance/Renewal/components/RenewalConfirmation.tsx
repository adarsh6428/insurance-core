/**
 * RenewalConfirmation — Success screen after renewal payment
 */
import { CheckCircle2, Download, ArrowRight, Shield } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'

interface RenewalConfirmationProps {
    policyNumber: string
    renewedPolicyNumber: string
    planName: string
    memberCount: number
    totalPremium: number
    effectiveDate: string
    expiryDate: string
    onBackToPolicy: () => void
}

function formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
    }).format(amount)
}

export const RenewalConfirmation = ({
    policyNumber,
    renewedPolicyNumber,
    planName,
    memberCount,
    totalPremium,
    effectiveDate,
    expiryDate,
    onBackToPolicy,
}: RenewalConfirmationProps) => {
    const { t } = useTranslation()

    return (
        <div className="max-w-lg mx-auto text-center space-y-6 py-8">
            {/* Success Icon */}
            <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
                </div>
            </div>

            {/* Title */}
            <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-1">
                    {t(
                        'health.renewal.success',
                        'Policy Renewed Successfully!'
                    )}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Your health insurance policy has been renewed for another
                    term.
                </p>
            </div>

            {/* Policy Details Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 text-left space-y-3">
                <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        Renewed Policy
                    </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            Previous Policy
                        </p>
                        <p className="font-medium text-slate-700 dark:text-slate-300">
                            {policyNumber}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            New Policy Number
                        </p>
                        <p className="font-semibold text-primary-600 dark:text-primary-400">
                            {renewedPolicyNumber}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            Plan
                        </p>
                        <p className="font-medium text-slate-700 dark:text-slate-300">
                            {planName}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            Members Covered
                        </p>
                        <p className="font-medium text-slate-700 dark:text-slate-300">
                            {memberCount} members
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            Effective Date
                        </p>
                        <p className="font-medium text-slate-700 dark:text-slate-300">
                            {effectiveDate}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            Expiry Date
                        </p>
                        <p className="font-medium text-slate-700 dark:text-slate-300">
                            {expiryDate}
                        </p>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        Premium Paid
                    </span>
                    <span className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatINR(totalPremium)}
                    </span>
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button
                    variant="ghost"
                    size="md"
                    icon={<Download />}
                    onClick={() => {
                        /* demo */
                    }}
                >
                    {t(
                        'health.renewal.downloadCertificate',
                        'Download Certificate'
                    )}
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    icon={<ArrowRight />}
                    iconPosition="right"
                    onClick={onBackToPolicy}
                >
                    {t('health.renewal.backToPolicy', 'View Policy')}
                </Button>
            </div>
        </div>
    )
}
