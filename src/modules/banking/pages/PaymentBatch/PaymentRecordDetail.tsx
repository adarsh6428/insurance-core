/**
 * Payment Record Detail - Slide Panel
 * View and edit individual payment record details
 * Supports UTR update, transfer date, proof upload, comments
 */
import { clsx } from 'clsx'
import {
    User,
    Building2,
    CreditCard,
    Hash,
    Calendar,
    FileText,
    DollarSign,
    CheckCircle,
    Clock,
    XCircle,
    PauseCircle,
    RotateCcw,
    Save,
    Upload,
    MessageSquare,
    ExternalLink,
    Loader2,
    Copy,
    Check,
} from 'lucide-react'
import React, { useState, useCallback, useEffect } from 'react'

import { StatusBadge } from '@/components/ui/Badge'
import { useFeedback } from '@/components/ui/feedback'
import { Input, Textarea } from '@/components/ui/form-inputs'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import type {
    PaymentRecord,
    PaymentRecordStatus,
    UpdatePaymentRecordPayload,
} from '@/types/paymentBatch.types'
import { logger } from '@/utils/logger'
import {
    getPaymentRecordStatus,
    getSourceLabel,
    updatePaymentRecord,
} from '@modules/banking/services/paymentBatchService'

interface PaymentRecordDetailProps {
    record: PaymentRecord | null
    isOpen: boolean
    onClose: () => void
    onUpdate?: () => void
}

// Status icons
const statusIcons: Record<PaymentRecordStatus, React.ReactNode> = {
    PENDING: <Clock className="w-4 h-4" />,
    SUCCESS: <CheckCircle className="w-4 h-4" />,
    FAILED: <XCircle className="w-4 h-4" />,
    SUSPENDED: <PauseCircle className="w-4 h-4" />,
    REFUNDED: <RotateCcw className="w-4 h-4" />,
    HOLD: <PauseCircle className="w-4 h-4" />,
}

// Info row component
const InfoRow: React.FC<{
    label: string
    value: React.ReactNode
    icon?: React.ReactNode
    copyable?: boolean
}> = ({ label, value, icon, copyable }) => {
    const [copied, setCopied] = useState(false)

    const handleCopy = () => {
        if (typeof value === 'string' && value) {
            navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }

    return (
        <div className="flex items-start gap-3 py-3 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
            {icon && (
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                    {icon}
                </div>
            )}
            <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                    {label}
                </p>
                <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 break-words">
                        {value || '-'}
                    </p>
                    {copyable && value && (
                        <button
                            onClick={handleCopy}
                            className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                            title="Copy"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

// Section header
const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({
    icon,
    title,
}) => (
    <div className="flex items-center gap-2 mb-3 pt-4 first:pt-0">
        <span className="text-primary-500">{icon}</span>
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
            {title}
        </h3>
    </div>
)

// Status badge colors for sections
const statusSectionColors: Record<
    PaymentRecordStatus,
    { bg: string; border: string; text: string }
> = {
    PENDING: {
        bg: 'bg-blue-50 dark:bg-blue-900/20',
        border: 'border-blue-200 dark:border-blue-800',
        text: 'text-blue-700 dark:text-blue-400',
    },
    SUCCESS: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        border: 'border-emerald-200 dark:border-emerald-800',
        text: 'text-emerald-700 dark:text-emerald-400',
    },
    FAILED: {
        bg: 'bg-rose-50 dark:bg-rose-900/20',
        border: 'border-rose-200 dark:border-rose-800',
        text: 'text-rose-700 dark:text-rose-400',
    },
    SUSPENDED: {
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-200 dark:border-amber-800',
        text: 'text-amber-700 dark:text-amber-400',
    },
    REFUNDED: {
        bg: 'bg-slate-50 dark:bg-slate-800/50',
        border: 'border-slate-200 dark:border-slate-700',
        text: 'text-slate-700 dark:text-slate-400',
    },
    HOLD: {
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-200 dark:border-amber-800',
        text: 'text-amber-700 dark:text-amber-400',
    },
}

export const PaymentRecordDetail: React.FC<PaymentRecordDetailProps> = ({
    record,
    isOpen,
    onClose,
    onUpdate,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Form state
    const [utrNumber, setUtrNumber] = useState('')
    const [transferDate, setTransferDate] = useState('')
    const [companyAccount, setCompanyAccount] = useState('')
    const [comments, setComments] = useState('')
    const [saving, setSaving] = useState(false)
    const [isEditing, setIsEditing] = useState(false)

    // Reset form when record changes
    useEffect(() => {
        if (record) {
            setUtrNumber(record.utrNumber || '')
            setTransferDate(record.transferDate || '')
            setCompanyAccount(record.companyTransferAccount || '')
            setComments(record.comments || '')
            setIsEditing(false)
        }
    }, [record])

    // Handle save
    const handleSave = useCallback(async () => {
        if (!record) return

        setSaving(true)
        try {
            const payload: UpdatePaymentRecordPayload = {
                utrNumber: utrNumber || undefined,
                transferDate: transferDate || undefined,
                companyTransferAccount: companyAccount || undefined,
                comments: comments || undefined,
            }

            await updatePaymentRecord(record.id, payload)
            showSuccess(
                t(
                    'paymentBatch.recordUpdated',
                    'Payment record updated successfully'
                )
            )
            setIsEditing(false)
            onUpdate?.()
        } catch (error) {
            logger.error(
                'PaymentRecordDetail',
                'Failed to update record:',
                error
            )
            showError(t('common.updateError', 'Failed to update'))
        } finally {
            setSaving(false)
        }
    }, [
        record,
        utrNumber,
        transferDate,
        companyAccount,
        comments,
        showSuccess,
        showError,
        t,
        onUpdate,
    ])

    // Check if form has changes
    const hasChanges =
        record &&
        (utrNumber !== (record.utrNumber || '') ||
            transferDate !== (record.transferDate || '') ||
            companyAccount !== (record.companyTransferAccount || '') ||
            comments !== (record.comments || ''))

    const statusColors = record
        ? statusSectionColors[record.status]
        : statusSectionColors.PENDING

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                record?.referenceNumber ||
                t('paymentBatch.paymentRecord', 'Payment Record')
            }
            subtitle={
                record
                    ? `${formatCurrency(record.amount)} • ${getSourceLabel(record.source)}`
                    : undefined
            }
            headerIcon={<DollarSign className="w-5 h-5" />}
            size="lg"
            footer={
                isEditing && record ? (
                    <div className="flex items-center justify-end gap-3">
                        <button
                            onClick={() => {
                                setIsEditing(false)
                                // Reset to original values
                                setUtrNumber(record.utrNumber || '')
                                setTransferDate(record.transferDate || '')
                                setCompanyAccount(
                                    record.companyTransferAccount || ''
                                )
                                setComments(record.comments || '')
                            }}
                            className={clsx(
                                'px-4 py-2 rounded-lg text-sm font-medium',
                                'border border-slate-200 dark:border-slate-600',
                                'text-slate-600 dark:text-slate-400',
                                'hover:bg-slate-50 dark:hover:bg-slate-800',
                                'transition-colors'
                            )}
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving || !hasChanges}
                            className={clsx(
                                'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                                'bg-primary-600 text-white',
                                'hover:bg-primary-700',
                                'disabled:opacity-50 disabled:cursor-not-allowed',
                                'transition-colors'
                            )}
                        >
                            {saving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )}
                            {t('common.save', 'Save')}
                        </button>
                    </div>
                ) : (
                    record &&
                    ['PENDING', 'FAILED', 'SUSPENDED'].includes(
                        record.status
                    ) && (
                        <button
                            onClick={() => setIsEditing(true)}
                            className={clsx(
                                'w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium',
                                'bg-primary-600 text-white',
                                'hover:bg-primary-700',
                                'transition-colors'
                            )}
                        >
                            <FileText className="w-4 h-4" />
                            {t(
                                'paymentBatch.actions.updateDetails',
                                'Update Details'
                            )}
                        </button>
                    )
                )
            }
        >
            {record && (
                <div className="p-5 space-y-6">
                    {/* Status Section */}
                    <div
                        className={clsx(
                            'p-4 rounded-xl border',
                            statusColors.bg,
                            statusColors.border
                        )}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div
                                    className={clsx(
                                        'w-10 h-10 rounded-xl flex items-center justify-center',
                                        statusColors.text
                                    )}
                                >
                                    {statusIcons[record.status]}
                                </div>
                                <div>
                                    <StatusBadge
                                        status={getPaymentRecordStatus(
                                            record.status
                                        )}
                                    />
                                    {record.status === 'FAILED' &&
                                        record.retryCount > 0 && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                {t(
                                                    'paymentBatch.retryCount',
                                                    'Retry attempts'
                                                )}
                                                : {record.retryCount}
                                            </p>
                                        )}
                                </div>
                            </div>
                            <div className="text-right">
                                <p
                                    className={clsx(
                                        'text-xl font-bold tabular-nums',
                                        statusColors.text
                                    )}
                                >
                                    {formatCurrency(record.amount)}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {record.currency}
                                </p>
                            </div>
                        </div>

                        {/* Failure/Suspension Reason */}
                        {record.failureReason && (
                            <div className="mt-3 p-3 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/50">
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                    {record.status === 'FAILED'
                                        ? t(
                                              'paymentBatch.failureReason',
                                              'Failure Reason'
                                          )
                                        : t(
                                              'paymentBatch.suspensionReason',
                                              'Suspension Reason'
                                          )}
                                </p>
                                <p className="text-sm text-slate-800 dark:text-slate-200">
                                    {record.failureReason}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Beneficiary Details */}
                    <div>
                        <SectionHeader
                            icon={<User className="w-4 h-4" />}
                            title={t(
                                'paymentBatch.sections.beneficiary',
                                'Beneficiary'
                            )}
                        />
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.beneficiaryName',
                                    'Name'
                                )}
                                value={record.beneficiary.name}
                                icon={<User className="w-4 h-4" />}
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.beneficiaryType',
                                    'Type'
                                )}
                                value={record.beneficiaryType}
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.accountNumber',
                                    'Account Number'
                                )}
                                value={record.beneficiary.accountNumber}
                                icon={<CreditCard className="w-4 h-4" />}
                                copyable
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.bankName',
                                    'Bank Name'
                                )}
                                value={record.beneficiary.bankName}
                                icon={<Building2 className="w-4 h-4" />}
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.ifscCode',
                                    'IFSC Code'
                                )}
                                value={record.beneficiary.ifscCode}
                                icon={<Hash className="w-4 h-4" />}
                                copyable
                            />
                        </div>
                    </div>

                    {/* Payment Details */}
                    <div>
                        <SectionHeader
                            icon={<CreditCard className="w-4 h-4" />}
                            title={t(
                                'paymentBatch.sections.paymentDetails',
                                'Payment Details'
                            )}
                        />
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.referenceNumber',
                                    'Reference Number'
                                )}
                                value={record.referenceNumber}
                                icon={<Hash className="w-4 h-4" />}
                                copyable
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.payoutId',
                                    'Payout ID'
                                )}
                                value={record.payoutId}
                                icon={<FileText className="w-4 h-4" />}
                                copyable
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.source',
                                    'Source'
                                )}
                                value={
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                        {getSourceLabel(record.source)}
                                    </span>
                                }
                            />
                            <InfoRow
                                label={t(
                                    'paymentBatch.fields.paymentDate',
                                    'Payment Date'
                                )}
                                value={
                                    record.paymentDate
                                        ? new Date(
                                              record.paymentDate
                                          ).toLocaleDateString('en-IN', {
                                              day: '2-digit',
                                              month: 'short',
                                              year: 'numeric',
                                          })
                                        : '-'
                                }
                                icon={<Calendar className="w-4 h-4" />}
                            />
                        </div>
                    </div>

                    {/* Transfer Details (Editable) */}
                    <div>
                        <SectionHeader
                            icon={<FileText className="w-4 h-4" />}
                            title={t(
                                'paymentBatch.sections.transferDetails',
                                'Transfer Details'
                            )}
                        />
                        <div className="space-y-4">
                            {isEditing ? (
                                <>
                                    {/* UTR Number */}
                                    <Input
                                        label={t(
                                            'paymentBatch.fields.utrNumber',
                                            'UTR Number'
                                        )}
                                        value={utrNumber}
                                        onChange={(e) =>
                                            setUtrNumber(e.target.value)
                                        }
                                        placeholder={t(
                                            'paymentBatch.placeholders.utrNumber',
                                            'Enter UTR number'
                                        )}
                                    />

                                    {/* Transfer Date */}
                                    <Input
                                        type="date"
                                        label={t(
                                            'paymentBatch.fields.transferDate',
                                            'Transfer Date'
                                        )}
                                        value={transferDate}
                                        onChange={(e) =>
                                            setTransferDate(e.target.value)
                                        }
                                        leftIcon={<Calendar />}
                                    />

                                    {/* Company Transfer Account */}
                                    <Input
                                        label={t(
                                            'paymentBatch.fields.companyAccount',
                                            'Company Transfer Account'
                                        )}
                                        value={companyAccount}
                                        onChange={(e) =>
                                            setCompanyAccount(e.target.value)
                                        }
                                        placeholder={t(
                                            'paymentBatch.placeholders.companyAccount',
                                            'Enter account number'
                                        )}
                                    />

                                    {/* Comments */}
                                    <Textarea
                                        label={t(
                                            'paymentBatch.fields.comments',
                                            'Comments'
                                        )}
                                        value={comments}
                                        onChange={(e) =>
                                            setComments(e.target.value)
                                        }
                                        placeholder={t(
                                            'paymentBatch.placeholders.comments',
                                            'Add comments...'
                                        )}
                                        rows={3}
                                    />

                                    {/* Proof Document Upload */}
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                            {t(
                                                'paymentBatch.fields.proofDocument',
                                                'Proof Document'
                                            )}
                                        </label>
                                        <div
                                            className={clsx(
                                                'flex items-center justify-center p-6 rounded-lg border-2 border-dashed',
                                                'border-slate-200 dark:border-slate-600',
                                                'hover:border-primary-400 dark:hover:border-primary-500',
                                                'transition-colors cursor-pointer'
                                            )}
                                        >
                                            <div className="text-center">
                                                <Upload className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'common.dropOrClick',
                                                        'Drop file here or click to upload'
                                                    )}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                                                    PDF, JPG, PNG up to 5MB
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                                    <InfoRow
                                        label={t(
                                            'paymentBatch.fields.utrNumber',
                                            'UTR Number'
                                        )}
                                        value={record.utrNumber || '-'}
                                        icon={<Hash className="w-4 h-4" />}
                                        copyable={!!record.utrNumber}
                                    />
                                    <InfoRow
                                        label={t(
                                            'paymentBatch.fields.transferDate',
                                            'Transfer Date'
                                        )}
                                        value={
                                            record.transferDate
                                                ? new Date(
                                                      record.transferDate
                                                  ).toLocaleDateString(
                                                      'en-IN',
                                                      {
                                                          day: '2-digit',
                                                          month: 'short',
                                                          year: 'numeric',
                                                      }
                                                  )
                                                : '-'
                                        }
                                        icon={<Calendar className="w-4 h-4" />}
                                    />
                                    <InfoRow
                                        label={t(
                                            'paymentBatch.fields.companyAccount',
                                            'Company Account'
                                        )}
                                        value={
                                            record.companyTransferAccount || '-'
                                        }
                                        icon={<Building2 className="w-4 h-4" />}
                                    />
                                    {record.proofDocument && (
                                        <InfoRow
                                            label={t(
                                                'paymentBatch.fields.proofDocument',
                                                'Proof Document'
                                            )}
                                            value={
                                                <a
                                                    href={record.proofDocument}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:underline"
                                                >
                                                    {t(
                                                        'common.viewDocument',
                                                        'View Document'
                                                    )}
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                </a>
                                            }
                                            icon={
                                                <FileText className="w-4 h-4" />
                                            }
                                        />
                                    )}
                                    {record.comments && (
                                        <InfoRow
                                            label={t(
                                                'paymentBatch.fields.comments',
                                                'Comments'
                                            )}
                                            value={record.comments}
                                            icon={
                                                <MessageSquare className="w-4 h-4" />
                                            }
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Audit Trail */}
                    <div>
                        <SectionHeader
                            icon={<Clock className="w-4 h-4" />}
                            title={t('paymentBatch.sections.audit', 'Audit')}
                        />
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                            <InfoRow
                                label={t('common.createdBy', 'Created By')}
                                value={record.createdBy}
                                icon={<User className="w-4 h-4" />}
                            />
                            <InfoRow
                                label={t('common.createdDate', 'Created Date')}
                                value={new Date(
                                    record.createdDate
                                ).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                                icon={<Calendar className="w-4 h-4" />}
                            />
                            {record.modifiedBy && (
                                <>
                                    <InfoRow
                                        label={t(
                                            'common.modifiedBy',
                                            'Modified By'
                                        )}
                                        value={record.modifiedBy}
                                        icon={<User className="w-4 h-4" />}
                                    />
                                    <InfoRow
                                        label={t(
                                            'common.modifiedDate',
                                            'Modified Date'
                                        )}
                                        value={
                                            record.modifiedDate
                                                ? new Date(
                                                      record.modifiedDate
                                                  ).toLocaleDateString(
                                                      'en-IN',
                                                      {
                                                          day: '2-digit',
                                                          month: 'short',
                                                          year: 'numeric',
                                                          hour: '2-digit',
                                                          minute: '2-digit',
                                                      }
                                                  )
                                                : '-'
                                        }
                                        icon={<Calendar className="w-4 h-4" />}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </SlidePanel>
    )
}

export default PaymentRecordDetail
