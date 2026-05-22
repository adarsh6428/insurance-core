import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import {
    Check,
    XCircle,
    Download,
    Home,
    RefreshCw,
    Phone,
    Calendar,
    Building2,
    FileCheck,
    ArrowRight,
    Package,
    Wallet,
    AlertTriangle,
    Eye,
} from 'lucide-react'
import { Button } from '@/components/ui'
import { formatCurrency } from '@/constants/currency'
import { storage } from '@/hooks/useStorage'
import {
    saveProposal,
    getProposalInfo,
    extractPremiumPaid,
} from '@/services/applicationService'
import { getProductsList } from '@/services/productService'

// ============ TYPES ============

interface PolicyIssuedStepProps {
    formData: {
        payment?: {
            paymentStatus?: 'pending' | 'success' | 'failed' | ''
            transactionId?: string
        }
        policyIssuanceStatus?: 'success' | 'failed'
        premiumAmount?: number
        premiumData?: {
            totalPayablePremium?: number
            grossPremium?: number
            totalPremium?: number
        }
        proposerName?: string
        organizationName?: string
        policyStartDate?: string
        policyEndDate?: string
        policyNumber?: string
        policyId?: string | number
        issuedDate?: string
        PROPOSERNAME?: string
        INSUREDNAME?: string
        ORGANIZATIONNAME?: string
        POLICYPERIOD?: string
        EFFECTIVEDATE?: string
        effectivedate?: string
    } & Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
}

// ============ CONFETTI ============

const CONFETTI_COLORS = [
    'var(--color-primary-400)',
    'var(--color-primary-500)',
    '#22c55e',
    '#fbbf24',
    '#f97316',
    '#06b6d4',
]

const ConfettiParticle: React.FC<{
    delay: number
    left: number
    color: string
}> = ({ delay, left, color }) => (
    <div
        className="absolute w-2 h-2 rounded-full opacity-0"
        style={{
            left: `${left}%`,
            top: '-10px',
            backgroundColor: color,
            animation: `confetti-fall 3s ease-out ${delay}s forwards`,
        }}
    />
)

// ============ DETAIL ITEM ============

const DetailItem: React.FC<{
    icon: React.ReactNode
    label: string
    value: React.ReactNode
    highlight?: boolean
}> = ({ icon, label, value, highlight }) => (
    <div
        className={`p-3 rounded-xl border transition-colors ${
            highlight
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-emerald-950/20 dark:to-green-950/10 border-green-200/60 dark:border-green-800/40'
                : 'bg-gray-50 dark:bg-slate-700/50 border-gray-100 dark:border-slate-600/50 hover:border-primary-200 dark:hover:border-primary-800'
        }`}
    >
        <div
            className={`flex items-center gap-1.5 mb-1 ${
                highlight
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-gray-400 dark:text-gray-500'
            }`}
        >
            {icon}
            <span className="text-[10px] sm:text-xs uppercase tracking-wider font-medium">
                {label}
            </span>
        </div>
        <p
            className={`text-sm sm:text-base font-semibold truncate ${
                highlight
                    ? 'text-green-700 dark:text-green-300'
                    : 'text-gray-900 dark:text-white'
            }`}
        >
            {value}
        </p>
    </div>
)

// ============ COMPONENT ============

export const PolicyIssuedStep: React.FC<PolicyIssuedStepProps> = ({
    formData,
    updateFormData,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()
    const [showContent, setShowContent] = useState(false)
    const [isRetrying, setIsRetrying] = useState(false)
    const [retryError, setRetryError] = useState<string | null>(null)
    const [fetchedInsuredName, setFetchedInsuredName] = useState<string | null>(
        null
    )
    const [fetchedPremiumPaid, setFetchedPremiumPaid] = useState<number | null>(
        null
    )
    const [fetchedEffectiveDate, setFetchedEffectiveDate] = useState<
        string | null
    >(null)
    const [fetchedProductName, setFetchedProductName] = useState<string | null>(
        null
    )

    const isSuccess = formData.policyIssuanceStatus === 'success'
    const policyNumber =
        formData.policyNumber || `POL-${Date.now().toString().slice(-8)}`

    const insuredName =
        fetchedInsuredName ||
        formData.organizationName ||
        formData.ORGANIZATIONNAME ||
        formData.proposerName ||
        formData.PROPOSERNAME ||
        formData.INSUREDNAME ||
        '-'
    const premiumAmount =
        fetchedPremiumPaid ??
        formData.premiumAmount ??
        formData.premiumData?.totalPayablePremium ??
        formData.premiumData?.grossPremium ??
        formData.premiumData?.totalPremium ??
        0
    const effectiveDate = fetchedEffectiveDate || '-'
    const productName = fetchedProductName || '-'

    useEffect(() => {
        const timer = setTimeout(() => setShowContent(true), 500)
        return () => clearTimeout(timer)
    }, [])

    // Fetch proposal details
    useEffect(() => {
        const fetchProposalDetails = async () => {
            const selectedConfig = storage.getData<{ proposalid?: string }>(
                'selectedConfig'
            )
            const proposalId = selectedConfig?.proposalid
            if (!proposalId || !isSuccess) return

            try {
                const proposalInfo = await getProposalInfo({ proposalId })

                const paid = extractPremiumPaid(
                    proposalInfo.receipts,
                    proposalId
                )
                if (paid > 0) setFetchedPremiumPaid(paid)

                // Customer details take priority over prospect details
                const customerName =
                    proposalInfo.customerdetails?.basicdetails?.fullname
                const prospectName =
                    proposalInfo.prospectdetails?.basicdetails?.fullname
                const fullname = customerName || prospectName
                if (fullname) setFetchedInsuredName(fullname)

                const propEffDate = proposalInfo.proposaleffectivedate as
                    | string
                    | undefined
                if (propEffDate) {
                    const date = new Date(propEffDate)
                    setFetchedEffectiveDate(date.toLocaleDateString('en-IN'))
                }

                const productId = proposalInfo.productid as number | undefined
                if (productId) {
                    try {
                        const products = await getProductsList()
                        const product = products.find(
                            (p) => p.productid === productId
                        )
                        if (product) setFetchedProductName(product.productname)
                    } catch (productErr) {
                        logger.error(
                            'PolicyIssuedStep',
                            'Failed to fetch product name',
                            productErr
                        )
                    }
                }
            } catch (err) {
                logger.error(
                    'PolicyIssuedStep',
                    'Failed to fetch proposal details',
                    err
                )
            }
        }
        fetchProposalDetails()
    }, [isSuccess])

    const handleDownloadPolicy = () => {
        logger.warn('PolicyIssuedStep', 'Policy download not yet implemented')
    }

    const handleGoToDashboard = () => {
        navigate('/product/dashboard')
    }

    const handleViewPolicy = () => {
        const policyId = formData.policyId || formData.policyNumber
        if (!policyId) return
        const selectedConfig = storage.getData<{ sublob?: string }>(
            'selectedConfig'
        )
        navigateSecure('/product/policies', String(policyId), {
            queryParams: selectedConfig?.sublob
                ? { sublob: selectedConfig.sublob }
                : undefined,
        })
    }

    const handleRetryIssuance = async () => {
        const selectedConfig = storage.getData<{ proposalid?: string }>(
            'selectedConfig'
        )
        const proposalId = selectedConfig?.proposalid

        if (!proposalId) {
            setRetryError(
                t('policy.proposalIdNotFound', 'Proposal ID not found')
            )
            return
        }

        setIsRetrying(true)
        setRetryError(null)

        try {
            await saveProposal({
                proposalid: proposalId,
                stagecode: 'ISRD',
            })
            updateFormData({
                policyIssuanceStatus: 'success',
                issuedDate: new Date().toLocaleDateString('en-IN'),
            })
        } catch (err) {
            setRetryError(
                err instanceof Error
                    ? err.message
                    : t('policy.issuanceFailed', 'Policy issuance failed')
            )
        } finally {
            setIsRetrying(false)
        }
    }

    const handleContactSupport = () => {
        window.open('mailto:support@example.com', '_blank')
    }

    // ============ SUCCESS STATE ============

    if (isSuccess) {
        return (
            <div className="relative max-w-2xl mx-auto overflow-hidden">
                {/* Confetti */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {Array.from({ length: 16 }).map((_, i) => (
                        <ConfettiParticle
                            key={i}
                            delay={Math.random() * 0.5}
                            left={Math.random() * 100}
                            color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
                        />
                    ))}
                </div>

                {/* ── Single Card ── */}
                <div
                    className={`relative transition-all duration-700 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                >
                    <div className="relative bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden shadow-sm">
                        {/* Thin green accent line */}
                        <div className="h-1 bg-gradient-to-r from-green-400 via-emerald-500 to-green-400" />

                        {/* ── Header: success badge + policy number ── */}
                        <div className="px-5 pt-4 pb-3">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center animate-check">
                                        <Check
                                            className="w-4.5 h-4.5 text-green-600 dark:text-green-400"
                                            strokeWidth={3}
                                        />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">
                                            {t('policy.issuedSuccess')}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                            {t(
                                                'policy.congratulations',
                                                'Congratulations'
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/40 rounded-full text-[11px] font-semibold text-green-700 dark:text-green-400 uppercase tracking-wide">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                    {t('policy.active', 'Active')}
                                </span>
                            </div>

                            {/* Policy number — hero element */}
                            <div className="flex items-center gap-3 px-3.5 py-2.5 bg-gray-50 dark:bg-slate-700/50 rounded-xl border border-gray-100 dark:border-slate-600/50">
                                <FileCheck className="w-4.5 h-4.5 text-primary-500 dark:text-primary-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-[10px] uppercase tracking-widest font-medium text-gray-400 dark:text-gray-500">
                                        {t('policy.policyNumber')}
                                    </p>
                                    <p className="text-base sm:text-lg font-bold text-gray-900 dark:text-white tracking-wide font-mono truncate">
                                        {policyNumber}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Divider */}
                        <div className="mx-5 border-t border-gray-100 dark:border-slate-700" />

                        {/* ── Details + Actions ── */}
                        <div className="p-4 pt-3">
                            {/* 2×2 compact detail grid */}
                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <DetailItem
                                    icon={<Building2 className="w-3.5 h-3.5" />}
                                    label={t(
                                        'policy.customerName',
                                        'Customer Name'
                                    )}
                                    value={insuredName}
                                />
                                <DetailItem
                                    icon={<Wallet className="w-3.5 h-3.5" />}
                                    label={t('policy.premiumPaid')}
                                    value={formatCurrency(premiumAmount)}
                                    highlight
                                />
                                <DetailItem
                                    icon={<Calendar className="w-3.5 h-3.5" />}
                                    label={t(
                                        'policy.effectiveDate',
                                        'Effective Date'
                                    )}
                                    value={effectiveDate}
                                />
                                <DetailItem
                                    icon={<Package className="w-3.5 h-3.5" />}
                                    label={t('policy.productName', 'Product')}
                                    value={productName}
                                />
                            </div>

                            {/* Actions */}
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    onClick={handleViewPolicy}
                                    className="group flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-primary-600 hover:bg-primary-500 text-white transition-colors shadow-sm hover:shadow-md"
                                >
                                    <Eye className="w-4 h-4" />
                                    {t('policy.viewPolicy', 'View Policy')}
                                </button>
                                <button
                                    onClick={handleDownloadPolicy}
                                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 border border-gray-200 dark:border-slate-600 transition-colors group"
                                >
                                    <Download className="w-4 h-4" />
                                    {t('policy.downloadPolicy')}
                                </button>
                                <button
                                    onClick={handleGoToDashboard}
                                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 border border-gray-200 dark:border-slate-600 transition-colors group"
                                >
                                    <Home className="w-4 h-4" />
                                    {t('policy.goToDashboard')}
                                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // ============ FAILURE STATE ============

    return (
        <div className="max-w-2xl mx-auto">
            {/* Failure Header */}
            <div
                className={`text-center mb-5 transition-all duration-700 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
            >
                <div className="relative inline-flex items-center justify-center mb-3">
                    <div
                        className="absolute w-16 h-16 rounded-full bg-red-400/20 dark:bg-red-500/10 animate-ping pointer-events-none"
                        style={{ animationDuration: '2s' }}
                    />
                    <div className="relative w-14 h-14 bg-gradient-to-br from-red-400 to-red-600 dark:from-red-500 dark:to-red-700 rounded-full flex items-center justify-center shadow-lg shadow-red-500/25 animate-shake">
                        <XCircle
                            className="w-7 h-7 text-white"
                            strokeWidth={2}
                        />
                    </div>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">
                    {t('policy.issuedFailed')}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                    {t('policy.failedMessage')}
                </p>
            </div>

            {/* Failure Card */}
            <div
                className={`transition-all duration-700 delay-200 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
            >
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <div className="p-4 space-y-3">
                        {/* Transaction details */}
                        {formData.payment?.transactionId && (
                            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider font-medium text-gray-400 dark:text-gray-500 mb-0.5">
                                        {t('payment.transactionId')}
                                    </p>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                        {formData.payment.transactionId}
                                    </p>
                                </div>
                                <div className="w-9 h-9 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                                    <XCircle className="w-4.5 h-4.5 text-red-500 dark:text-red-400" />
                                </div>
                            </div>
                        )}

                        {/* Help banner */}
                        <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-200/60 dark:border-amber-800/40">
                            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                                {t(
                                    'policy.failedHelpText',
                                    'Your payment was successful but policy issuance failed. Please retry or contact support.'
                                )}
                            </p>
                        </div>

                        {/* Retry error */}
                        {retryError && (
                            <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-xl border border-red-200/60 dark:border-red-800/40">
                                <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                                <p className="text-xs text-red-800 dark:text-red-200 leading-relaxed">
                                    {retryError}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="px-4 pb-4 flex gap-2.5">
                        <Button
                            variant="primary"
                            size="md"
                            onClick={handleRetryIssuance}
                            loading={isRetrying}
                            disabled={isRetrying}
                            className="flex-1"
                        >
                            <span className="inline-flex items-center gap-1.5">
                                {!isRetrying && (
                                    <RefreshCw className="w-4 h-4" />
                                )}
                                {isRetrying
                                    ? t(
                                          'policy.issuingPolicy',
                                          'Issuing Policy...'
                                      )
                                    : t(
                                          'policy.retryIssuance',
                                          'Retry Policy Issuance'
                                      )}
                            </span>
                        </Button>
                        <Button
                            variant="outline"
                            size="md"
                            onClick={handleContactSupport}
                            disabled={isRetrying}
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="w-4 h-4" />
                                <span className="hidden sm:inline">
                                    {t('policy.contactSupport')}
                                </span>
                            </span>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default PolicyIssuedStep
