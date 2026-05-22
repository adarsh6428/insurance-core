import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Wallet } from 'lucide-react'
import { formatCurrency } from '@/constants/currency'

interface PremiumAmountDisplayProps {
    premiumAmount: number
}

export const PremiumAmountDisplay: React.FC<PremiumAmountDisplayProps> = ({
    premiumAmount,
}) => {
    const { t } = useTranslation()

    return (
        <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary-600 to-primary-700 px-5 py-4 text-white shadow-lg">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-white/10 rounded-xl">
                        <Wallet className="w-6 h-6 text-primary-200" />
                    </div>
                    <div>
                        <p className="text-primary-200 text-xs font-medium uppercase tracking-wider">
                            {t('payment.totalPremium')}
                        </p>
                        <span className="text-2xl md:text-3xl font-bold tracking-tight">
                            {formatCurrency(premiumAmount)}
                        </span>
                    </div>
                </div>
                <p className="text-primary-200 text-xs hidden sm:block">
                    {t('payment.inclusiveOfTaxes')}
                </p>
            </div>
        </div>
    )
}
