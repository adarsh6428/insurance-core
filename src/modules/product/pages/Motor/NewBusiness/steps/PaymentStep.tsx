/**
 * Payment Step (Step 5)
 * Premium summary + 4-option payment method selector (UPI / Net Banking / Card / Wallet)
 */
import { Building2, CreditCard, Lock, Smartphone, Wallet } from 'lucide-react'
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

type PaymentMethodId = 'UPI' | 'NETBANKING' | 'CARD' | 'WALLET'

interface IPaymentMethod {
    id: PaymentMethodId
    label: string
    icon: React.ReactNode
    desc: string
}

const PAYMENT_METHODS: IPaymentMethod[] = [
    {
        id: 'UPI',
        label: 'UPI',
        icon: <Smartphone className="w-5 h-5" />,
        desc: 'Pay using any UPI app',
    },
    {
        id: 'NETBANKING',
        label: 'Net Banking',
        icon: <Building2 className="w-5 h-5" />,
        desc: 'All major banks supported',
    },
    {
        id: 'CARD',
        label: 'Debit / Credit Card',
        icon: <CreditCard className="w-5 h-5" />,
        desc: 'Visa, Mastercard, RuPay',
    },
    {
        id: 'WALLET',
        label: 'Wallet',
        icon: <Wallet className="w-5 h-5" />,
        desc: 'Paytm, PhonePe, Amazon Pay',
    },
]

const BANKS = [
    'State Bank of India',
    'HDFC Bank',
    'ICICI Bank',
    'Axis Bank',
    'Kotak Mahindra Bank',
    'Punjab National Bank',
    'Bank of Baroda',
    'Canara Bank',
    'Union Bank of India',
    'IndusInd Bank',
]

const WALLETS = ['Paytm', 'PhonePe', 'Amazon Pay', 'Google Pay']

interface IPaymentStepProps {
    totalPremium?: number
    onNext: () => void
    onPrev: () => void
}

const PaymentStep: React.FC<IPaymentStepProps> = ({
    totalPremium,
    onNext,
    onPrev,
}) => {
    const { t } = useTranslation()

    const [selectedMethod, setSelectedMethod] =
        useState<PaymentMethodId | null>(null)
    const [upiId, setUpiId] = useState('')
    const [selectedBank, setSelectedBank] = useState('')
    const [selectedWallet, setSelectedWallet] = useState('')
    const [cardNumber, setCardNumber] = useState('')
    const [cardExpiry, setCardExpiry] = useState('')
    const [cardCVV, setCardCVV] = useState('')

    const canProceed = !!selectedMethod

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Premium summary */}
            {totalPremium !== undefined && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                        {t('motor.payment.premiumSummary', 'Premium Summary')}
                    </h2>
                    <div className="flex items-center justify-between">
                        <span className="text-gray-600 dark:text-gray-400">
                            {t('motor.payment.totalDue', 'Total Amount Due')}
                        </span>
                        <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {fmt(totalPremium)}
                        </span>
                    </div>
                </div>
            )}

            {/* Payment method selection */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {t('motor.payment.selectMethod', 'Payment Method')}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((method) => {
                        const isSelected = selectedMethod === method.id
                        return (
                            <button
                                key={method.id}
                                type="button"
                                onClick={() => setSelectedMethod(method.id)}
                                className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all
                                    ${
                                        isSelected
                                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/10'
                                            : 'border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700'
                                    }`}
                            >
                                <div
                                    className={`p-2 rounded-lg shrink-0 ${
                                        isSelected
                                            ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                                            : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400'
                                    }`}
                                >
                                    {method.icon}
                                </div>
                                <div>
                                    <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                        {method.label}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {method.desc}
                                    </p>
                                </div>
                            </button>
                        )
                    })}
                </div>

                {/* Method-specific inputs */}
                {selectedMethod === 'UPI' && (
                    <div className="pt-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            UPI ID
                        </label>
                        <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="yourname@upi"
                            className="w-full px-3 py-2.5 rounded-lg
                                       border border-gray-300 dark:border-slate-600
                                       bg-white dark:bg-slate-800
                                       text-gray-900 dark:text-gray-100 text-sm
                                       focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                )}

                {selectedMethod === 'NETBANKING' && (
                    <div className="pt-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            Select Bank
                        </label>
                        <select
                            value={selectedBank}
                            onChange={(e) => setSelectedBank(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-lg
                                       border border-gray-300 dark:border-slate-600
                                       bg-white dark:bg-slate-800
                                       text-gray-900 dark:text-gray-100 text-sm
                                       focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                            <option value="">Choose your bank</option>
                            {BANKS.map((bank) => (
                                <option key={bank} value={bank}>
                                    {bank}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {selectedMethod === 'CARD' && (
                    <div className="pt-2 space-y-3">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Card Number
                            </label>
                            <input
                                type="text"
                                value={cardNumber}
                                onChange={(e) =>
                                    setCardNumber(
                                        e.target.value
                                            .replace(/\D/g, '')
                                            .slice(0, 16)
                                            .replace(/(.{4})/g, '$1 ')
                                            .trim()
                                    )
                                }
                                placeholder="1234 5678 9012 3456"
                                maxLength={19}
                                className="w-full px-3 py-2.5 rounded-lg
                                           border border-gray-300 dark:border-slate-600
                                           bg-white dark:bg-slate-800
                                           text-gray-900 dark:text-gray-100 text-sm font-mono
                                           focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    Expiry (MM/YY)
                                </label>
                                <input
                                    type="text"
                                    value={cardExpiry}
                                    onChange={(e) => {
                                        const val = e.target.value
                                            .replace(/\D/g, '')
                                            .slice(0, 4)
                                        setCardExpiry(
                                            val.length > 2
                                                ? `${val.slice(0, 2)}/${val.slice(2)}`
                                                : val
                                        )
                                    }}
                                    placeholder="MM/YY"
                                    maxLength={5}
                                    className="w-full px-3 py-2.5 rounded-lg
                                               border border-gray-300 dark:border-slate-600
                                               bg-white dark:bg-slate-800
                                               text-gray-900 dark:text-gray-100 text-sm
                                               focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    CVV
                                </label>
                                <input
                                    type="password"
                                    value={cardCVV}
                                    onChange={(e) =>
                                        setCardCVV(
                                            e.target.value
                                                .replace(/\D/g, '')
                                                .slice(0, 4)
                                        )
                                    }
                                    placeholder="•••"
                                    maxLength={4}
                                    className="w-full px-3 py-2.5 rounded-lg
                                               border border-gray-300 dark:border-slate-600
                                               bg-white dark:bg-slate-800
                                               text-gray-900 dark:text-gray-100 text-sm
                                               focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {selectedMethod === 'WALLET' && (
                    <div className="pt-2">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Select Wallet
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {WALLETS.map((wallet) => (
                                <button
                                    key={wallet}
                                    type="button"
                                    onClick={() => setSelectedWallet(wallet)}
                                    className={`py-2.5 rounded-lg text-sm font-medium transition-colors border
                                        ${
                                            selectedWallet === wallet
                                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/10 text-primary-600 dark:text-primary-400'
                                                : 'border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                                        }`}
                                >
                                    {wallet}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl
                               border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300
                               hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    disabled={!canProceed}
                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl
                               bg-green-600 hover:bg-green-700
                               text-white font-semibold text-sm transition-colors
                               disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Lock className="w-4 h-4" />
                    {totalPremium !== undefined
                        ? `Pay ${fmt(totalPremium)} — Secure & Encrypted`
                        : t('motor.payment.confirm', 'Confirm Payment')}
                </button>
            </div>
        </div>
    )
}

export { PaymentStep }
