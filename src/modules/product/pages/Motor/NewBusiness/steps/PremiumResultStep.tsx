/**
 * Premium Result Step (Step 3)
 * Full-width quote card with STP badge and share drawer
 */
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { PremiumResultCard } from '../components/PremiumResultCard'
import { QuoteShareDrawer } from '../components/QuoteShareDrawer'
import { MOTOR_WIZARD_STEPS } from '../../constants/motor'
import type { IMotorFormData } from '../../types/motor.types'

interface IPremiumResultStepProps {
    formData: IMotorFormData
    onNext: () => void
    onGoToStep: (step: string) => void
}

const PremiumResultStep: React.FC<IPremiumResultStepProps> = ({
    formData,
    onNext,
    onGoToStep,
}) => {
    const { t } = useTranslation()
    const [isShareOpen, setIsShareOpen] = useState(false)
    const { premiumBreakdown, quotationId } = formData

    if (!premiumBreakdown) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.premiumResult.noData',
                        'Premium not yet calculated. Please go back and complete customisation.'
                    )}
                </p>
                <button
                    type="button"
                    onClick={() => onGoToStep(MOTOR_WIZARD_STEPS.CUSTOMISE)}
                    className="mt-4 px-6 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700 text-white
                               text-sm font-medium transition-colors"
                >
                    {t(
                        'motor.premiumResult.backToCustomise',
                        'Back to Customise'
                    )}
                </button>
            </div>
        )
    }

    return (
        <>
            <PremiumResultCard
                breakdown={premiumBreakdown}
                onProceedToProposal={onNext}
                onShare={() => setIsShareOpen(true)}
                onEditVehicle={() => onGoToStep(MOTOR_WIZARD_STEPS.VEHICLE)}
                onEditCustomise={() => onGoToStep(MOTOR_WIZARD_STEPS.CUSTOMISE)}
            />

            {quotationId && (
                <QuoteShareDrawer
                    isOpen={isShareOpen}
                    onClose={() => setIsShareOpen(false)}
                    quotationId={quotationId}
                />
            )}
        </>
    )
}

export { PremiumResultStep }
