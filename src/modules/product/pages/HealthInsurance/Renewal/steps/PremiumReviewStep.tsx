/**
 * PremiumReviewStep — Step 4: Premium comparison + review before payment
 */
import { Calculator, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { PremiumComparison } from '../components/PremiumComparison'
import type { IRenewalFormData } from '../types'

interface PremiumReviewStepProps {
    formData: IRenewalFormData
    isPremiumCalculating: boolean
    onCalculate: () => void
    onNext: () => void
    onPrev: () => void
}

export const PremiumReviewStep = ({
    formData,
    isPremiumCalculating,
    onCalculate,
    onNext,
    onPrev,
}: PremiumReviewStepProps) => {
    const { t } = useTranslation()
    const comparison = formData.premiumComparison

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                    {t('health.renewal.premiumReview', 'Premium & Review')}
                </h3>
            </div>

            {/* Calculate Button or Results */}
            {!comparison && !isPremiumCalculating && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-8">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <div className="w-14 h-14 rounded-full bg-primary-100 dark:bg-primary-800 flex items-center justify-center">
                            <Calculator className="w-7 h-7 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                                Calculate Renewal Premium
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Compare your current premium with the renewal
                                premium including all changes.
                            </p>
                        </div>
                        <Button
                            variant="primary"
                            size="lg"
                            icon={<Calculator />}
                            onClick={onCalculate}
                        >
                            Calculate Premium
                        </Button>
                    </div>
                </div>
            )}

            {/* Loading */}
            {isPremiumCalculating && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-8">
                    <div className="flex flex-col items-center gap-4">
                        <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Calculating renewal premium...
                        </p>
                    </div>
                </div>
            )}

            {/* Premium Comparison */}
            {comparison && !isPremiumCalculating && (
                <>
                    <PremiumComparison comparison={comparison} />

                    {/* Recalculate */}
                    <div className="flex justify-center">
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<Calculator />}
                            onClick={onCalculate}
                        >
                            Recalculate
                        </Button>
                    </div>
                </>
            )}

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
                    icon={<ArrowRight />}
                    iconPosition="right"
                    onClick={onNext}
                    disabled={!comparison}
                >
                    {t('health.renewal.proceedToPayment', 'Proceed to Payment')}
                </Button>
            </div>
        </div>
    )
}
