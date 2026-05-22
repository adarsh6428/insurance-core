/**
 * FinancialAccountActions - Reusable component for Set Limit, Block, and Unblock operations
 * Used across Receipt, Cash Deposit, Bank Guarantee, and Credit Line detail pages
 *
 * Refined institutional fintech aesthetic with glassmorphism and precise interactions
 */
import React, { useState, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/context/LanguageContext'
import {
    Gauge,
    Lock,
    Unlock,
    X,
    CheckCircle2,
    Loader2,
    TrendingUp,
    Shield,
    Wallet,
    FileText,
    ArrowRight,
    Banknote,
    PlusCircle,
    GitBranch,
    Undo2,
    Settings,
} from 'lucide-react'
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { formatCurrency } from '@/constants/currency'
import { useFeedback } from '@/components/ui/feedback'
import { feedbackModal } from '@/store/feedbackModalStore'
import { Select, Input, Textarea } from '@/components/ui/form-inputs'
import { SaveReceiptModal } from './SaveReceiptModal'

// ===== Type Definitions =====

export type FinancialAccountType =
    | 'RCPT'
    | 'BKGT'
    | 'CRLN'
    | 'RECEIPT'
    | 'CCD'
    | 'ACD'
    | 'FCD'
    | 'BG'
    | 'CL'

export interface FinancialAccountActionsProps {
    /** Account type code */
    accountType: FinancialAccountType
    /** Account identifier */
    accountId: string
    /** Current available balance */
    currentBalance?: number
    /** Current limit amount (for CD, BG, CL) */
    currentLimit?: number
    /** Current blocked amount */
    blockedAmount?: number
    /** Currency code */
    currencyCode?: string
    /** Callback after successful action */
    onActionComplete?: () => void
    /** Optional className for container */
    className?: string
    /** Show as compact buttons */
    compact?: boolean
    /** Disable all actions */
    disabled?: boolean
    /** Show Add Funds action - defaults to true for CHDP/BKGT/CRLN, false for RCPT */
    showAddFunds?: boolean
    /** Show Set Limit action - defaults to false (use Limits tab with LimitsTable instead) */
    showSetLimit?: boolean
    /** Show Block/Unblock actions - defaults to true */
    showBlock?: boolean
    /** Custom callback when Set Limit is clicked - if provided, uses custom modal instead of built-in */
    onSetLimitClick?: () => void
    /** Custom callback when Block is clicked - if provided, uses custom modal instead of built-in */
    onBlockClick?: () => void
    /** Show Map Receipt action - only for receipt accounts with balance > 0 */
    showMapReceipt?: boolean
    /** Custom callback when Map Receipt is clicked */
    onMapReceiptClick?: () => void
    /** Show Refund action - for accounts with refundable balance */
    showRefund?: boolean
    /** Custom callback when Refund is clicked */
    onRefundClick?: () => void
    /** Show Close Account action */
    showCloseAccount?: boolean
    /** Custom callback when Close Account is clicked */
    onCloseAccountClick?: () => void
    /** Show Utilise action - for accounts with balance to create receipt */
    showUtilise?: boolean
    /** Custom callback when Utilise is clicked */
    onUtiliseClick?: () => void
    /** When provided, wraps actions in a styled card with this title. If no actions available, renders nothing. */
    cardTitle?: string
}

type ActionType = 'setLimit' | 'block' | 'unblock'

interface ModalState {
    isOpen: boolean
    type: ActionType | null
}

// ===== Account Type Config =====

const ACCOUNT_CONFIG: Record<
    FinancialAccountType,
    {
        label: string
        icon: React.ElementType
        color: string
        bgGradient: string
    }
> = {
    RCPT: {
        label: 'Receipt',
        icon: FileText,
        color: 'text-blue-600 dark:text-blue-400',
        bgGradient: 'from-blue-500/10 to-blue-600/5',
    },
    RECEIPT: {
        label: 'Receipt',
        icon: FileText,
        color: 'text-blue-600 dark:text-blue-400',
        bgGradient: 'from-blue-500/10 to-blue-600/5',
    },
    CCD: {
        label: 'Cash Deposit',
        icon: Wallet,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgGradient: 'from-emerald-500/10 to-emerald-600/5',
    },
    ACD: {
        label: 'Agent Cash Deposit',
        icon: Wallet,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgGradient: 'from-emerald-500/10 to-emerald-600/5',
    },
    FCD: {
        label: 'Financier Cash Deposit',
        icon: Wallet,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgGradient: 'from-emerald-500/10 to-emerald-600/5',
    },
    BKGT: {
        label: 'Bank Guarantee',
        icon: Shield,
        color: 'text-violet-600 dark:text-violet-400',
        bgGradient: 'from-violet-500/10 to-violet-600/5',
    },
    BG: {
        label: 'Bank Guarantee',
        icon: Shield,
        color: 'text-violet-600 dark:text-violet-400',
        bgGradient: 'from-violet-500/10 to-violet-600/5',
    },
    CRLN: {
        label: 'Credit Line',
        icon: TrendingUp,
        color: 'text-amber-600 dark:text-amber-400',
        bgGradient: 'from-amber-500/10 to-amber-600/5',
    },
    CL: {
        label: 'Credit Line',
        icon: TrendingUp,
        color: 'text-amber-600 dark:text-amber-400',
        bgGradient: 'from-amber-500/10 to-amber-600/5',
    },
}

// ===== Helper Components =====

const ActionButton: React.FC<{
    icon: React.ReactNode
    label: string
    description?: string
    onClick: () => void
    variant: 'primary' | 'warning' | 'success'
    disabled?: boolean
    compact?: boolean
}> = ({ icon, label, onClick, variant, disabled, compact }) => {
    const variantStyles = {
        primary: {
            icon: 'bg-primary-100 dark:bg-slate-700 text-primary-600 dark:text-primary-400 group-hover:bg-primary-200 dark:group-hover:bg-slate-600',
            text: 'text-slate-700 dark:text-slate-200 group-hover:text-primary-700 dark:group-hover:text-primary-300',
            border: 'border-slate-200/60 dark:border-slate-700 group-hover:border-primary-200 dark:group-hover:border-slate-600',
            arrow: 'text-primary-500',
        },
        warning: {
            icon: 'bg-amber-100 dark:bg-slate-700 text-amber-600 dark:text-amber-400 group-hover:bg-amber-200 dark:group-hover:bg-slate-600',
            text: 'text-slate-700 dark:text-slate-200 group-hover:text-amber-700 dark:group-hover:text-amber-300',
            border: 'border-slate-200/60 dark:border-slate-700 group-hover:border-amber-200 dark:group-hover:border-slate-600',
            arrow: 'text-amber-500',
        },
        success: {
            icon: 'bg-emerald-100 dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-200 dark:group-hover:bg-slate-600',
            text: 'text-slate-700 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300',
            border: 'border-slate-200/60 dark:border-slate-700 group-hover:border-emerald-200 dark:group-hover:border-slate-600',
            arrow: 'text-emerald-500',
        },
    }

    const styles = variantStyles[variant]

    if (compact) {
        return (
            <button
                onClick={onClick}
                disabled={disabled}
                className={`group inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-800 border ${styles.border} ${styles.text}`}
                title={label}
            >
                <span
                    className={`p-1 rounded-md transition-colors ${styles.icon}`}
                >
                    {icon}
                </span>
                <span>{label}</span>
            </button>
        )
    }

    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`group w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed bg-white/50 dark:bg-slate-800/50 border ${styles.border} hover:bg-white dark:hover:bg-slate-800 hover:shadow-xs`}
        >
            <div className="flex items-center gap-3">
                <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${styles.icon}`}
                >
                    {icon}
                </div>
                <span
                    className={`text-sm font-medium transition-colors ${styles.text}`}
                >
                    {label}
                </span>
            </div>
            <ArrowRight
                className={`w-4 h-4 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 ${styles.arrow}`}
            />
        </button>
    )
}

const ModalOverlay: React.FC<{
    isOpen: boolean
    onClose: () => void
    children: React.ReactNode
    size?: 'default' | 'large'
}> = ({ isOpen, onClose, children, size = 'default' }) => {
    if (!isOpen) return null

    const sizeClass = size === 'large' ? 'max-w-2xl' : 'max-w-lg'

    // Use portal to render at document.body level, escaping parent overflow/stacking contexts
    return createPortal(
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
                onClick={onClose}
            />

            {/* Modal Container */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    className={`relative w-full ${sizeClass} transform transition-all`}
                    onClick={(e) => e.stopPropagation()}
                >
                    {children}
                </div>
            </div>
        </div>,
        document.body
    )
}

// ===== Main Component =====

export const FinancialAccountActions: React.FC<
    FinancialAccountActionsProps
> = ({
    accountType,
    accountId,
    currentBalance = 0,
    currentLimit = 0,
    blockedAmount = 0,
    currencyCode = 'INR',
    onActionComplete,
    className = '',
    compact = false,
    disabled = false,
    showAddFunds,
    showSetLimit = false,
    showBlock = true,
    onSetLimitClick,
    onBlockClick,
    showMapReceipt = false,
    onMapReceiptClick,
    showRefund = false,
    onRefundClick,
    // showCloseAccount and onCloseAccountClick are in the interface but not yet implemented
    showUtilise = false,
    onUtiliseClick,
    cardTitle,
}) => {
    // Default: show Add Funds for CHDP, BKGT, CRLN (and their new counterparts)
    // Hide for RCPT / RECEIPT (receipt amount is fixed at creation)
    const shouldShowAddFunds =
        showAddFunds ?? (accountType !== 'RCPT' && accountType !== 'RECEIPT')
    const { t } = useTranslation()

    // Check if any action would be visible
    const hasAnyAction = useMemo(() => {
        return (
            shouldShowAddFunds ||
            (showUtilise && onUtiliseClick) ||
            (showMapReceipt && onMapReceiptClick) ||
            (showRefund && onRefundClick) ||
            showSetLimit ||
            showBlock
        )
    }, [
        shouldShowAddFunds,
        showUtilise,
        onUtiliseClick,
        showMapReceipt,
        onMapReceiptClick,
        showRefund,
        onRefundClick,
        showSetLimit,
        showBlock,
    ])

    // Return null if no actions available
    if (!hasAnyAction) {
        return null
    }
    const { showSuccess, showError } = useFeedback()

    // Modal state
    const [modal, setModal] = useState<ModalState>({
        isOpen: false,
        type: null,
    })
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Add Funds modal - uses SaveReceiptModal
    const [showAddFundsModal, setShowAddFundsModal] = useState(false)

    // Form state
    const [limitAmount, setLimitAmount] = useState('')
    const [blockAmount, setBlockAmount] = useState('')
    const [unblockAmount, setUnblockAmount] = useState('')
    const [policyId, setPolicyId] = useState('')
    const [reference, setReference] = useState('')
    const [remarks, setRemarks] = useState('')
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})

    // Account config
    const config = ACCOUNT_CONFIG[accountType]
    const AccountIcon = config.icon

    // Available balance for unblock
    const availableForUnblock = useMemo(
        () => Math.min(blockedAmount, currentBalance),
        [blockedAmount, currentBalance]
    )

    // Open modal
    const openModal = useCallback(
        (type: ActionType) => {
            setModal({ isOpen: true, type })
            setFormErrors({})
            // Reset form fields
            setLimitAmount(currentLimit > 0 ? currentLimit.toString() : '')
            setBlockAmount('')
            setUnblockAmount('')
            setPolicyId('')
            setReference('')
            setRemarks('')
        },
        [currentLimit]
    )

    // Close modal
    const closeModal = useCallback(() => {
        setModal({ isOpen: false, type: null })
        setFormErrors({})
    }, [])

    // Validate form
    const validateForm = useCallback(
        (type: ActionType): boolean => {
            const errors: Record<string, string> = {}

            if (type === 'setLimit') {
                if (!limitAmount || parseFloat(limitAmount) < 0) {
                    errors.limitAmount = t(
                        'finance.errors.validLimitRequired',
                        'Please enter a valid limit amount'
                    )
                }
            }

            if (type === 'block') {
                const amount = parseFloat(blockAmount)
                if (!blockAmount || amount <= 0) {
                    errors.blockAmount = t(
                        'finance.errors.validBlockAmountRequired',
                        'Please enter a valid amount to block'
                    )
                } else if (amount > currentBalance) {
                    errors.blockAmount = t(
                        'finance.errors.blockExceedsBalance',
                        'Block amount cannot exceed available balance'
                    )
                }
            }

            if (type === 'unblock') {
                const amount = parseFloat(unblockAmount)
                if (!unblockAmount || amount <= 0) {
                    errors.unblockAmount = t(
                        'finance.errors.validUnblockAmountRequired',
                        'Please enter a valid amount to unblock'
                    )
                } else if (amount > blockedAmount) {
                    errors.unblockAmount = t(
                        'finance.errors.unblockExceedsBlocked',
                        'Unblock amount cannot exceed blocked amount'
                    )
                }
            }

            setFormErrors(errors)
            return Object.keys(errors).length === 0
        },
        [
            limitAmount,
            blockAmount,
            unblockAmount,
            currentBalance,
            blockedAmount,
            t,
        ]
    )

    // Submit handler
    const handleSubmit = useCallback(async () => {
        if (!modal.type || !validateForm(modal.type)) return

        setIsSubmitting(true)
        try {
            let endpoint: string
            let payload: Record<string, unknown>

            if (modal.type === 'setLimit') {
                endpoint = API_ENDPOINTS.FINANCIAL_ACCOUNTS.SAVE_LIMIT
                payload = {
                    accounttype: accountType,
                    accountid: accountId,
                    limitamount: parseFloat(limitAmount),
                    currencycode: currencyCode,
                    remarks: remarks || undefined,
                }
            } else if (modal.type === 'block') {
                endpoint = API_ENDPOINTS.FINANCIAL_ACCOUNTS.BLOCK_AMOUNT
                payload = {
                    accounttype: accountType,
                    accountid: accountId,
                    blocklist: [
                        {
                            policyid: policyId || undefined,
                            reference: reference
                                ? { transactiontype: reference }
                                : {},
                            blockamount: parseFloat(blockAmount),
                        },
                    ],
                    param: {},
                }
            } else {
                // unblock
                endpoint = API_ENDPOINTS.FINANCIAL_ACCOUNTS.UNBLOCK_AMOUNT
                payload = {
                    accounttype: accountType,
                    accountid: accountId,
                    unblocklist: [
                        {
                            policyid: policyId || undefined,
                            reference: reference
                                ? { transactiontype: reference }
                                : {},
                            unblockamount: parseFloat(unblockAmount),
                        },
                    ],
                    param: {},
                }
            }

            await apiClient.post(endpoint, payload)

            const successMessages: Record<string, string> = {
                setLimit: t(
                    'finance.limitSetSuccess',
                    'Limit updated successfully'
                ),
                block: t('finance.blockSuccess', 'Amount blocked successfully'),
                unblock: t(
                    'finance.unblockSuccess',
                    'Amount unblocked successfully'
                ),
            }

            showSuccess(successMessages[modal.type])
            closeModal()
            onActionComplete?.()
        } catch (error) {
            logger.error('FinancialAccountActions', 'Action failed:', error)
            feedbackModal.apiError(error, {
                title: t('finance.actionError', 'Operation Failed'),
                message: t(
                    'finance.actionErrorDesc',
                    'The operation could not be completed. Please try again.'
                ),
                onRetry: handleSubmit,
            })
        } finally {
            setIsSubmitting(false)
        }
    }, [
        modal.type,
        validateForm,
        accountType,
        accountId,
        limitAmount,
        blockAmount,
        unblockAmount,
        policyId,
        reference,
        remarks,
        currencyCode,
        closeModal,
        onActionComplete,
        showSuccess,
        showError,
        t,
    ])

    // Render modal content based on type
    const renderModalContent = () => {
        if (!modal.type) return null

        const modalConfigs = {
            setLimit: {
                title: t('finance.setLimit', 'Set Account Limit'),
                subtitle: t(
                    'finance.setLimitDesc',
                    'Define the maximum limit for this account'
                ),
                icon: <Gauge className="w-6 h-6" />,
                gradient: 'from-primary-500 to-primary-700',
                shadowColor: 'shadow-primary-500-30',
            },
            block: {
                title: t('finance.blockAmount', 'Block Amount'),
                subtitle: t(
                    'finance.blockAmountDesc',
                    'Reserve funds against a policy or transaction'
                ),
                icon: <Lock className="w-6 h-6" />,
                gradient: 'from-amber-500 to-orange-600',
                shadowColor: 'shadow-amber-500/30',
            },
            unblock: {
                title: t('finance.unblockAmount', 'Unblock Amount'),
                subtitle: t(
                    'finance.unblockAmountDesc',
                    'Release previously blocked funds'
                ),
                icon: <Unlock className="w-6 h-6" />,
                gradient: 'from-emerald-500 to-teal-600',
                shadowColor: 'shadow-emerald-500/30',
            },
        }

        const config = modalConfigs[modal.type]

        return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200/50 dark:border-slate-700/50 flex flex-col">
                {/* Header - Sticky */}
                <div className="shrink-0 sticky top-0 z-10 bg-white dark:bg-slate-900 p-3 pb-0">
                    <div
                        className={`relative p-6 bg-linear-to-r ${config.gradient} text-white rounded-xl`}
                    >
                        <button
                            onClick={closeModal}
                            className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-4">
                            <div
                                className={`w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg ${config.shadowColor}`}
                            >
                                {config.icon}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold">
                                    {config.title}
                                </h2>
                                <p className="text-sm opacity-90">
                                    {config.subtitle}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Account Info Bar */}
                    <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-10 h-10 rounded-xl bg-linear-to-br ${ACCOUNT_CONFIG[accountType].bgGradient} flex items-center justify-center ${ACCOUNT_CONFIG[accountType].color}`}
                                >
                                    <AccountIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {ACCOUNT_CONFIG[accountType].label}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                        {accountId}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'finance.availableBalance',
                                        'Available Balance'
                                    )}
                                </div>
                                <div className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                    {formatCurrency(currentBalance)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Form Content */}
                <div className="p-6 space-y-5">
                    {/* Set Limit Form */}
                    {modal.type === 'setLimit' && (
                        <>
                            <Input
                                type="number"
                                label={t(
                                    'finance.newLimit',
                                    'New Limit Amount'
                                )}
                                required
                                value={limitAmount}
                                onChange={(e) => setLimitAmount(e.target.value)}
                                placeholder="0.00"
                                leftIcon={<Banknote />}
                                error={formErrors.limitAmount}
                                helperText={
                                    currentLimit > 0
                                        ? t(
                                              'finance.currentLimitHint',
                                              'Current limit: {{amount}}',
                                              {
                                                  amount: formatCurrency(
                                                      currentLimit
                                                  ),
                                              }
                                          )
                                        : undefined
                                }
                                min={0}
                                step={0.01}
                                inputClassName="text-right font-mono text-lg"
                            />
                            <Textarea
                                label={t('finance.remarks', 'Remarks')}
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder={t(
                                    'finance.remarksPlaceholder',
                                    'Optional notes for this limit change...'
                                )}
                                rows={2}
                            />
                        </>
                    )}

                    {/* Block Amount Form */}
                    {modal.type === 'block' && (
                        <>
                            <Input
                                type="number"
                                label={t(
                                    'finance.amountToBlock',
                                    'Amount to Block'
                                )}
                                required
                                value={blockAmount}
                                onChange={(e) => setBlockAmount(e.target.value)}
                                placeholder="0.00"
                                leftIcon={<Lock className="text-amber-500" />}
                                error={formErrors.blockAmount}
                                helperText={t(
                                    'finance.maxBlockHint',
                                    'Maximum: {{amount}}',
                                    { amount: formatCurrency(currentBalance) }
                                )}
                                min={0}
                                step={0.01}
                                max={currentBalance}
                                inputClassName="text-right font-mono text-lg"
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    label={t('finance.policyId', 'Policy ID')}
                                    value={policyId}
                                    onChange={(e) =>
                                        setPolicyId(e.target.value)
                                    }
                                    placeholder={t(
                                        'finance.policyIdPlaceholder',
                                        'e.g., POL-2024-001'
                                    )}
                                />
                                <Select
                                    label={t(
                                        'finance.transactionType',
                                        'Transaction Type'
                                    )}
                                    value={reference}
                                    onChange={(val) =>
                                        setReference(val as string)
                                    }
                                    options={[
                                        {
                                            value: '',
                                            label: t(
                                                'common.select',
                                                'Select...'
                                            ),
                                        },
                                        {
                                            value: 'PREMIUM',
                                            label: t(
                                                'finance.premium',
                                                'Premium'
                                            ),
                                        },
                                        {
                                            value: 'ENDORSEMENT',
                                            label: t(
                                                'finance.endorsement',
                                                'Endorsement'
                                            ),
                                        },
                                        {
                                            value: 'RENEWAL',
                                            label: t(
                                                'finance.renewal',
                                                'Renewal'
                                            ),
                                        },
                                        {
                                            value: 'OTHER',
                                            label: t('finance.other', 'Other'),
                                        },
                                    ]}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                />
                            </div>
                        </>
                    )}

                    {/* Unblock Amount Form */}
                    {modal.type === 'unblock' && (
                        <>
                            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                                        <Lock className="w-4 h-4" />
                                        <span className="text-sm font-medium">
                                            {t(
                                                'finance.currentlyBlocked',
                                                'Currently Blocked'
                                            )}
                                        </span>
                                    </div>
                                    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                        {formatCurrency(blockedAmount)}
                                    </span>
                                </div>
                            </div>

                            <Input
                                type="number"
                                label={t(
                                    'finance.amountToUnblock',
                                    'Amount to Unblock'
                                )}
                                required
                                value={unblockAmount}
                                onChange={(e) =>
                                    setUnblockAmount(e.target.value)
                                }
                                placeholder="0.00"
                                leftIcon={
                                    <Unlock className="text-emerald-500" />
                                }
                                error={formErrors.unblockAmount}
                                helperText={t(
                                    'finance.maxUnblockHint',
                                    'Maximum: {{amount}}',
                                    {
                                        amount: formatCurrency(
                                            availableForUnblock
                                        ),
                                    }
                                )}
                                min={0}
                                step={0.01}
                                max={availableForUnblock}
                                inputClassName="text-right font-mono text-lg"
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    label={t('finance.policyId', 'Policy ID')}
                                    value={policyId}
                                    onChange={(e) =>
                                        setPolicyId(e.target.value)
                                    }
                                    placeholder={t(
                                        'finance.policyIdPlaceholder',
                                        'e.g., POL-2024-001'
                                    )}
                                />
                                <Select
                                    label={t(
                                        'finance.transactionType',
                                        'Transaction Type'
                                    )}
                                    value={reference}
                                    onChange={(val) =>
                                        setReference(val as string)
                                    }
                                    options={[
                                        {
                                            value: '',
                                            label: t(
                                                'common.select',
                                                'Select...'
                                            ),
                                        },
                                        {
                                            value: 'PREMIUM',
                                            label: t(
                                                'finance.premium',
                                                'Premium'
                                            ),
                                        },
                                        {
                                            value: 'ENDORSEMENT',
                                            label: t(
                                                'finance.endorsement',
                                                'Endorsement'
                                            ),
                                        },
                                        {
                                            value: 'RENEWAL',
                                            label: t(
                                                'finance.renewal',
                                                'Renewal'
                                            ),
                                        },
                                        {
                                            value: 'OTHER',
                                            label: t('finance.other', 'Other'),
                                        },
                                    ]}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                />
                            </div>
                        </>
                    )}
                </div>

                {/* Footer - Sticky */}
                <div className="shrink-0 sticky bottom-0 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3">
                    <button
                        onClick={closeModal}
                        disabled={isSubmitting}
                        className="px-5 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-linear-to-r ${config.gradient} hover:shadow-lg ${config.shadowColor}`}
                    >
                        {isSubmitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4" />
                        )}
                        {t('common.confirm', 'Confirm')}
                    </button>
                </div>
            </div>
        )
    }

    // Action buttons content
    const actionButtons = (
        <div
            className={`${compact ? 'flex items-center gap-2 flex-wrap' : 'flex flex-col gap-3'} ${cardTitle ? '' : className}`}
        >
            {/* Add Funds - Controlled by showAddFunds prop, defaults to hide for RCPT */}
            {shouldShowAddFunds && (
                <ActionButton
                    icon={<PlusCircle className="w-5 h-5" />}
                    label={t('finance.addFunds', 'Add Funds')}
                    description={
                        compact
                            ? undefined
                            : t('finance.addFundsShort', 'Deposit money')
                    }
                    onClick={() => setShowAddFundsModal(true)}
                    variant="primary"
                    disabled={disabled}
                    compact={compact}
                />
            )}
            {/* Utilise - For accounts with balance to create receipt */}
            {showUtilise && onUtiliseClick && (
                <ActionButton
                    icon={<FileText className="w-5 h-5" />}
                    label={t('finance.utilise', 'Utilise')}
                    description={
                        compact
                            ? undefined
                            : t('finance.utiliseShort', 'Create receipt')
                    }
                    onClick={onUtiliseClick}
                    variant="success"
                    disabled={disabled}
                    compact={compact}
                />
            )}
            {/* Map Receipt - For receipt accounts with balance */}
            {showMapReceipt && onMapReceiptClick && (
                <ActionButton
                    icon={<GitBranch className="w-5 h-5" />}
                    label={t('receipts.mapReceipt', 'Map Receipt')}
                    description={
                        compact
                            ? undefined
                            : t('receipts.mapReceiptShort', 'Allocate funds')
                    }
                    onClick={onMapReceiptClick}
                    variant="primary"
                    disabled={disabled || currentBalance <= 0}
                    compact={compact}
                />
            )}
            {/* Refund - For accounts with refundable balance */}
            {showRefund && onRefundClick && (
                <ActionButton
                    icon={<Undo2 className="w-5 h-5" />}
                    label={t('finance.refund', 'Refund')}
                    description={
                        compact
                            ? undefined
                            : t('finance.refundShort', 'Return funds')
                    }
                    onClick={onRefundClick}
                    variant="warning"
                    disabled={disabled}
                    compact={compact}
                />
            )}
            {/* Set Limit - Controlled by showSetLimit prop */}
            {showSetLimit && (
                <ActionButton
                    icon={<Gauge className="w-5 h-5" />}
                    label={t('finance.setLimit', 'Set Limit')}
                    description={
                        compact
                            ? undefined
                            : t('finance.setLimitShort', 'Define account limit')
                    }
                    onClick={() =>
                        onSetLimitClick
                            ? onSetLimitClick()
                            : openModal('setLimit')
                    }
                    variant="primary"
                    disabled={disabled}
                    compact={compact}
                />
            )}
            {/* Block - Controlled by showBlock prop */}
            {showBlock && (
                <ActionButton
                    icon={<Lock className="w-5 h-5" />}
                    label={t('finance.block', 'Block')}
                    description={
                        compact
                            ? undefined
                            : t('finance.blockShort', 'Reserve funds')
                    }
                    onClick={() =>
                        onBlockClick ? onBlockClick() : openModal('block')
                    }
                    variant="warning"
                    disabled={disabled || currentBalance <= 0}
                    compact={compact}
                />
            )}
        </div>
    )

    return (
        <>
            {/* Wrap in card if cardTitle provided, otherwise just render buttons */}
            {cardTitle ? (
                <div
                    className={`relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] ${className}`}
                >
                    <div className="absolute -top-16 -right-16 w-32 h-32 bg-linear-to-br from-secondary-400/10 to-transparent rounded-full blur-xl pointer-events-none" />
                    <div className="relative p-5">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-secondary-100 to-secondary-50 dark:from-slate-700 dark:to-slate-800 border border-secondary-200/50 dark:border-slate-600/50">
                                <Settings className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                            </div>
                            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                {cardTitle}
                            </h3>
                        </div>
                        {actionButtons}
                    </div>
                </div>
            ) : (
                actionButtons
            )}

            {/* Modal for Set Limit, Block, Unblock */}
            <ModalOverlay
                isOpen={modal.isOpen}
                onClose={closeModal}
                size="default"
            >
                {renderModalContent()}
            </ModalOverlay>

            {/* Add Funds Modal - Opens SaveReceipt in modal */}
            <SaveReceiptModal
                isOpen={showAddFundsModal}
                onClose={() => setShowAddFundsModal(false)}
                targetAccount={{
                    accountType,
                    accountId,
                    accountLabel: ACCOUNT_CONFIG[accountType]?.label,
                }}
                onSuccess={() => {
                    setShowAddFundsModal(false)
                    onActionComplete?.()
                }}
            />
        </>
    )
}

export default FinancialAccountActions
