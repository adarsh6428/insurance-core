import React, { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CheckCircle,
    Download,
    Send,
    ArrowLeft,
    FileText,
    Shield,
    AlertTriangle,
    CreditCard,
    Upload,
    Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { formatCurrency } from '@/constants/currency'
import { CurrencyIcon } from '@/components/ui/CurrencyIcon'

// Generic form data interface for quote result
interface QuoteResultFormData {
    proposerName?: string
    policyStartDate?: string
    policyEndDate?: string
    locations?: Array<{
        id: string
        type: string
        address?: string
        coverages: Record<string, boolean>
    }>
}

interface QuoteResultProps {
    formData: QuoteResultFormData
    onBack: () => void
    onSubmit: () => void
}

// Mock quote calculation
const calculateQuote = (formData: QuoteResultFormData) => {
    const basePremium = 50000
    const locationCount = formData.locations?.length || 1
    const coverageMultiplier = (formData.locations || []).reduce((acc, loc) => {
        return acc + Object.values(loc.coverages).filter(Boolean).length * 0.15
    }, 1)

    const netPremium = Math.round(
        basePremium * locationCount * coverageMultiplier
    )
    const gst = Math.round(netPremium * 0.18)
    const totalPremium = netPremium + gst

    return {
        netPremium,
        gst,
        totalPremium,
        quoteNo: `QT-${Date.now().toString().slice(-8)}`,
        validTill: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        ).toLocaleDateString(),
    }
}

const termsAndConditions = [
    {
        id: 1,
        type: 'standard',
        title: 'Policy Period',
        description:
            'Coverage is valid for the policy period as mentioned in the schedule.',
    },
    {
        id: 2,
        type: 'standard',
        title: 'Premium Payment',
        description: 'Policy will be effective only upon receipt of premium.',
    },
    {
        id: 3,
        type: 'warranty',
        title: 'Fire Safety',
        description:
            'Adequate fire extinguishers must be maintained at all locations.',
    },
    {
        id: 4,
        type: 'warranty',
        title: 'Security',
        description:
            'Watchman/security guard must be deployed during non-working hours.',
    },
    {
        id: 5,
        type: 'exclusion',
        title: 'War & Nuclear',
        description:
            'Loss due to war, invasion, or nuclear reaction is excluded.',
    },
    {
        id: 6,
        type: 'exclusion',
        title: 'Wear & Tear',
        description:
            'Gradual deterioration, rust, or normal wear and tear is excluded.',
    },
    {
        id: 7,
        type: 'clause',
        title: 'Average Clause',
        description:
            'If sum insured is less than actual value, claim will be proportionately reduced.',
    },
    {
        id: 8,
        type: 'clause',
        title: 'Contribution Clause',
        description:
            'If other insurance exists, liability will be shared proportionately.',
    },
]

export const QuoteResult: React.FC<QuoteResultProps> = ({
    formData,
    onBack,
    onSubmit,
}) => {
    const { t } = useTranslation()
    const quote = calculateQuote(formData)
    const [activeTab, setActiveTab] = useState('summary')
    const [showTCModal, setShowTCModal] = useState(false)
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [showDocumentModal, setShowDocumentModal] = useState(false)

    const tabs = [
        {
            id: 'summary',
            label: t('quoteResult.quoteSummary'),
            icon: <FileText className="w-4 h-4" />,
        },
        {
            id: 'premium',
            label: t('quoteResult.premiumBreakup'),
            icon: <CurrencyIcon size="sm" />,
        },
        {
            id: 'terms',
            label: t('quoteResult.termsConditions'),
            icon: <Shield className="w-4 h-4" />,
        },
    ]

    return (
        <div className="max-w-4xl mx-auto animate-fade-in">
            {/* Success Header */}
            <div className="bg-linear-to-r from-primary-600 to-primary-500 dark:from-primary-700 dark:to-primary-600 text-white rounded-t-xl p-6">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white/20 rounded-full">
                        <CheckCircle className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">
                            {t('quoteResult.quoteGenerated')}
                        </h1>
                        <p className="text-primary-100 mt-1">
                            {t('quoteResult.quoteNo')}: {quote.quoteNo} |{' '}
                            {t('quoteResult.validTill')}: {quote.validTill}
                        </p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <Card padding="none" className="rounded-t-none border-t-0">
                <div className="p-4 border-b">
                    <Tabs
                        tabs={tabs}
                        activeTab={activeTab}
                        onChange={setActiveTab}
                    />
                </div>

                <div className="p-6">
                    {/* Summary Tab */}
                    <TabPanel tabId="summary" activeTab={activeTab}>
                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Quote Details */}
                            <div className="space-y-4">
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                                    {t('quoteResult.quoteDetails')}
                                </h3>
                                <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t('quoteResult.proposer')}
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {formData.proposerName}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t('quoteResult.policyPeriod')}
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {formData.policyStartDate} to{' '}
                                            {formData.policyEndDate}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t('quoteResult.noOfLocations')}
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {formData.locations?.length || 0}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Premium Summary */}
                            <div className="space-y-4">
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                                    {t('quoteResult.premiumSummary')}
                                </h3>
                                <div className="bg-primary-50 dark:bg-slate-800 rounded-lg p-4 space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t('quoteResult.netPremium')}
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {formatCurrency(quote.netPremium)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t('quoteResult.gst')}
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {formatCurrency(quote.gst)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pt-3 border-t border-primary-200 dark:border-primary-800">
                                        <span className="text-lg font-semibold text-primary-700 dark:text-primary-400">
                                            {t('quoteResult.totalPremium')}
                                        </span>
                                        <span className="text-lg font-bold text-primary-700 dark:text-primary-400">
                                            {formatCurrency(quote.totalPremium)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </TabPanel>

                    {/* Premium Breakup Tab */}
                    <TabPanel tabId="premium" activeTab={activeTab}>
                        <div className="space-y-4">
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                                {t('quoteResult.premiumByLocation')}
                            </h3>
                            {(formData.locations || []).map((loc, idx) => (
                                <div
                                    key={loc.id}
                                    className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {loc.type === 'mandatory'
                                                ? t(
                                                      'quoteResult.mandatoryLocation'
                                                  )
                                                : t(
                                                      'quoteResult.floaterLocation'
                                                  )}{' '}
                                            {idx + 1}
                                        </span>
                                        <span className="text-sm text-gray-500 dark:text-gray-400">
                                            {loc.address ||
                                                t('quoteResult.noAddress')}
                                        </span>
                                    </div>
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-left text-gray-500 dark:text-gray-400">
                                                <th className="py-2">
                                                    {t('quoteResult.coverage')}
                                                </th>
                                                <th className="py-2 text-right">
                                                    {t(
                                                        'quoteResult.sumInsured'
                                                    )}
                                                </th>
                                                <th className="py-2 text-right">
                                                    {t('quoteResult.rate')}
                                                </th>
                                                <th className="py-2 text-right">
                                                    {t('premium.netPremium')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-gray-900 dark:text-gray-100">
                                            {Object.entries(loc.coverages)
                                                .filter(
                                                    ([, selected]) => selected
                                                )
                                                .map(([code]) => (
                                                    <tr
                                                        key={code}
                                                        className="border-t border-gray-200 dark:border-slate-700"
                                                    >
                                                        <td className="py-2">
                                                            {code
                                                                .replace(
                                                                    '_FLAG',
                                                                    ''
                                                                )
                                                                .replace(
                                                                    /_/g,
                                                                    ' '
                                                                )}
                                                        </td>
                                                        <td className="py-2 text-right">
                                                            {formatCurrency(
                                                                1000000
                                                            )}
                                                        </td>
                                                        <td className="py-2 text-right">
                                                            0.05%
                                                        </td>
                                                        <td className="py-2 text-right font-medium">
                                                            {formatCurrency(
                                                                5000
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                </div>
                            ))}
                        </div>
                    </TabPanel>

                    {/* Terms Tab */}
                    <TabPanel tabId="terms" activeTab={activeTab}>
                        <div className="space-y-4">
                            {/* Standard Conditions */}
                            <div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">
                                    {t('quoteResult.standardConditions')}
                                </h4>
                                <div className="space-y-2">
                                    {termsAndConditions
                                        .filter((tc) => tc.type === 'standard')
                                        .map((term) => (
                                            <div
                                                key={term.id}
                                                className="bg-gray-50 dark:bg-slate-800 rounded-lg p-3"
                                            >
                                                <p className="font-medium text-gray-700 dark:text-gray-200">
                                                    {term.title}
                                                </p>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                                    {term.description}
                                                </p>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            {/* Warranties */}
                            <div>
                                <h4 className="font-medium text-secondary-700 dark:text-secondary-400 mb-3 flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4" />
                                    {t('quoteResult.warranties')}
                                </h4>
                                <div className="space-y-2">
                                    {termsAndConditions
                                        .filter((tc) => tc.type === 'warranty')
                                        .map((term) => (
                                            <div
                                                key={term.id}
                                                className="bg-secondary-50 dark:bg-slate-800 border border-secondary-200 dark:border-secondary-800 rounded-lg p-3"
                                            >
                                                <p className="font-medium text-secondary-800 dark:text-secondary-300">
                                                    {term.title}
                                                </p>
                                                <p className="text-sm text-secondary-700 dark:text-secondary-400">
                                                    {term.description}
                                                </p>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            {/* Exclusions */}
                            <div>
                                <h4 className="font-medium text-red-700 dark:text-red-400 mb-3">
                                    {t('quoteResult.exclusions')}
                                </h4>
                                <div className="space-y-2">
                                    {termsAndConditions
                                        .filter((tc) => tc.type === 'exclusion')
                                        .map((term) => (
                                            <div
                                                key={term.id}
                                                className="bg-red-50 dark:bg-slate-800 border border-red-200 dark:border-red-800 rounded-lg p-3"
                                            >
                                                <p className="font-medium text-red-800 dark:text-red-300">
                                                    {term.title}
                                                </p>
                                                <p className="text-sm text-red-700 dark:text-red-400">
                                                    {term.description}
                                                </p>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            {/* Clauses */}
                            <div>
                                <h4 className="font-medium text-blue-700 dark:text-blue-400 mb-3">
                                    {t('quoteResult.policyClauses')}
                                </h4>
                                <div className="space-y-2">
                                    {termsAndConditions
                                        .filter((tc) => tc.type === 'clause')
                                        .map((term) => (
                                            <div
                                                key={term.id}
                                                className="bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-blue-800 rounded-lg p-3"
                                            >
                                                <p className="font-medium text-blue-800 dark:text-blue-300">
                                                    {term.title}
                                                </p>
                                                <p className="text-sm text-blue-700 dark:text-blue-400">
                                                    {term.description}
                                                </p>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        </div>
                    </TabPanel>
                </div>

                {/* Action Buttons */}
                <div className="p-6 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <Button
                        variant="outline"
                        onClick={onBack}
                        icon={<ArrowLeft className="w-4 h-4" />}
                    >
                        {t('quoteResult.backToQuote')}
                    </Button>

                    <div className="flex flex-wrap gap-3">
                        <Button
                            variant="ghost"
                            icon={<Download className="w-4 h-4" />}
                        >
                            {t('quoteResult.downloadQuote')}
                        </Button>
                        <Button
                            variant="ghost"
                            icon={<Eye className="w-4 h-4" />}
                            onClick={() => setShowTCModal(true)}
                        >
                            {t('quoteResult.viewFullTC')}
                        </Button>
                        <Button
                            variant="outline"
                            icon={<Upload className="w-4 h-4" />}
                            onClick={() => setShowDocumentModal(true)}
                        >
                            {t('quoteResult.uploadDocuments')}
                        </Button>
                        <Button
                            variant="secondary"
                            icon={<CreditCard className="w-4 h-4" />}
                            onClick={() => setShowPaymentModal(true)}
                        >
                            {t('quoteResult.collectPayment')}
                        </Button>
                        <Button
                            variant="primary"
                            icon={<Send className="w-4 h-4" />}
                            onClick={onSubmit}
                        >
                            {t('quoteResult.submitToUW')}
                        </Button>
                    </div>
                </div>
            </Card>

            {/* T&C Modal */}
            <Modal
                isOpen={showTCModal}
                onClose={() => setShowTCModal(false)}
                title={t('quoteResult.termsConditions')}
                size="lg"
            >
                <div className="max-h-96 overflow-y-auto space-y-4">
                    {termsAndConditions.map((term) => (
                        <div
                            key={term.id}
                            className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg"
                        >
                            <div className="flex items-center gap-2 mb-2">
                                <span
                                    className={`px-2 py-0.5 text-xs rounded-full ${
                                        term.type === 'warranty'
                                            ? 'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400'
                                            : term.type === 'exclusion'
                                              ? 'bg-red-100 text-red-700 dark:bg-slate-700 dark:text-red-400'
                                              : term.type === 'clause'
                                                ? 'bg-blue-100 text-blue-700 dark:bg-slate-700 dark:text-blue-400'
                                                : 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-300'
                                    }`}
                                >
                                    {term.type}
                                </span>
                                <span className="font-medium text-gray-900 dark:text-gray-100">
                                    {term.title}
                                </span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                {term.description}
                            </p>
                        </div>
                    ))}
                </div>
            </Modal>

            {/* Payment Modal */}
            <Modal
                isOpen={showPaymentModal}
                onClose={() => setShowPaymentModal(false)}
                title={t('quoteResult.collectPayment')}
                size="md"
            >
                <div className="space-y-4">
                    <div className="bg-primary-50 dark:bg-slate-800 p-4 rounded-lg text-center">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t('quoteResult.totalPremiumLabel')}
                        </p>
                        <p className="text-3xl font-bold text-primary-700 dark:text-primary-400">
                            {formatCurrency(quote.totalPremium)}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <button className="p-4 border border-gray-200 dark:border-slate-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 transition-all text-center">
                            <CreditCard className="w-8 h-8 mx-auto mb-2 text-primary-600 dark:text-primary-400" />
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                                {t('quoteResult.paymentLink')}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {t('quoteResult.sendToCustomer')}
                            </p>
                        </button>
                        <button className="p-4 border border-gray-200 dark:border-slate-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 transition-all text-center">
                            <div className="flex justify-center mb-2">
                                <CurrencyIcon
                                    size="xl"
                                    className="text-primary-600 dark:text-primary-400"
                                />
                            </div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                                {t('quoteResult.chequeDD')}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {t('quoteResult.offlinePayment')}
                            </p>
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Document Modal */}
            <Modal
                isOpen={showDocumentModal}
                onClose={() => setShowDocumentModal(false)}
                title={t('quoteResult.uploadDocuments')}
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        {t('quoteResult.uploadRequired')}
                    </p>
                    {[
                        {
                            key: 'proposalFormSigned',
                            label: t('quoteResult.proposalFormSigned'),
                        },
                        {
                            key: 'riskInspectionReport',
                            label: t('quoteResult.riskInspectionReport'),
                        },
                        {
                            key: 'previousPolicyCopy',
                            label: t('quoteResult.previousPolicyCopy'),
                        },
                        {
                            key: 'kycDocuments',
                            label: t('quoteResult.kycDocuments'),
                        },
                    ].map((doc) => (
                        <div
                            key={doc.key}
                            className="flex items-center justify-between p-3 border border-gray-200 dark:border-slate-700 rounded-lg"
                        >
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {doc.label}
                            </span>
                            <Button
                                size="sm"
                                variant="outline"
                                icon={<Upload className="w-4 h-4" />}
                            >
                                {t('quoteResult.upload')}
                            </Button>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    )
}
