/**
 * BankDetailsSection - Shared bank details component with IFSC lookup and penny drop verification
 * Used in SavePayout, SaveRefund, and other banking forms
 *
 * Features:
 * - IFSC lookup auto-fills bank name, branch, MICR
 * - Auto-filled fields show "verified" state with lock icon
 * - User can unlock and edit auto-filled fields if needed
 * - Bank name dropdown with options from bankmaster API
 */
import React, { useCallback, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Landmark,
    Building2,
    Hash,
    MapPin,
    Plus,
    Trash2,
    Star,
    Loader2,
    ShieldCheck,
    BadgeCheck,
    CheckCircle2,
    Lock,
    Pencil,
} from 'lucide-react'
import { Select, Input } from '@/components/ui'
import { API_ENDPOINTS } from '@/constants/api'
import { usePennyDrop, useBankNames } from '@/hooks/queries'
import { useIfscAutoFill } from '@/hooks'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import type { KeywordOption } from '@/services/masterKeywordService'

// ===== Types =====
export type PennyDropStatus = 'VRFD' | 'PEND' | 'FAIL' | ''

export interface BankDetailFormItem {
    [key: string]: unknown // Index signature for useArrayField compatibility
    id: string
    accountnumber: string
    ifsccode: string
    micrno: string
    branchname: string
    bankname: string
    isprimary: boolean
    pennydropstatus: PennyDropStatus
    pennydropdate: string
    /** True if verified via API (penny drop button), false if manually entered */
    pennydropverified?: boolean
}

// API format for bank details
export interface BankDetailsApiFormat {
    accountnumber: string
    ifsccode: string
    micrno: string
    branchname: string
    bankname: string
    isprimary: boolean
    pennydropdetails?: {
        status: PennyDropStatus
        dateofexecution: string
    }
}

// Create a new empty bank detail item
export const createEmptyBankDetail = (
    isPrimary = false
): BankDetailFormItem => ({
    id: `bank_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    accountnumber: '',
    ifsccode: '',
    micrno: '',
    branchname: '',
    bankname: '',
    isprimary: isPrimary,
    pennydropstatus: '',
    pennydropdate: '',
})

// Convert form items to API format
export const toApiBankDetails = (
    items: BankDetailFormItem[]
): BankDetailsApiFormat[] => {
    return items.map((item) => {
        const hasPennyDropData = item.pennydropstatus || item.pennydropdate

        return {
            accountnumber: item.accountnumber,
            ifsccode: item.ifsccode,
            micrno: item.micrno,
            branchname: item.branchname,
            bankname: item.bankname,
            isprimary: item.isprimary,
            // Only include pennydropdetails if at least one field has data
            ...(hasPennyDropData && {
                pennydropdetails: {
                    status: item.pennydropstatus,
                    dateofexecution: item.pennydropdate,
                },
            }),
        }
    })
}

// Convert API format to form items
export const fromApiBankDetails = (
    apiItems: BankDetailsApiFormat[]
): BankDetailFormItem[] => {
    return apiItems.map((item, index) => ({
        id: `bank_${Date.now()}_${index}`,
        accountnumber: item.accountnumber,
        ifsccode: item.ifsccode,
        micrno: item.micrno,
        branchname: item.branchname,
        bankname: item.bankname,
        isprimary: item.isprimary,
        pennydropstatus: item.pennydropdetails?.status || '',
        pennydropdate: item.pennydropdetails?.dateofexecution || '',
    }))
}

// ===== Component Props =====
interface BankDetailsSectionProps {
    bankDetails: BankDetailFormItem[]
    onAddBank: () => void
    onRemoveBank: (id: string) => void
    onUpdateBank: (
        id: string,
        field: keyof BankDetailFormItem,
        value: string | boolean
    ) => void
    onSetPrimaryBank: (id: string) => void
    pennyDropStatuses: KeywordOption[]
    /** Field-level validation errors (accountnumber, ifsccode, bank, etc.) */
    errors?: Record<string, string>
    /** Context data needed for bank verification API (payout form fields) */
    verificationContext?: Record<string, unknown>
    /** Whether all required form fields are filled (enables verify button) */
    isFormComplete?: boolean
}

export const BankDetailsSection: React.FC<BankDetailsSectionProps> = ({
    bankDetails,
    onAddBank,
    onRemoveBank,
    onUpdateBank,
    onSetPrimaryBank,
    pennyDropStatuses,
    errors,
    verificationContext,
    isFormComplete,
}) => {
    const { t } = useTranslation()
    const { bankNames, isLoading: bankNamesLoading } = useBankNames()

    // Convert bank names to select options
    const bankNameOptions = bankNames.map((name) => ({
        value: name,
        label: name,
    }))

    return (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            {/* Section Header */}
            <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <Landmark className="w-4 h-4" />
                    {t('banking.bankAccounts', 'Bank Accounts')}
                </h4>
                <button
                    type="button"
                    onClick={onAddBank}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/30 rounded-lg transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t('banking.addBank', 'Add Bank')}
                </button>
            </div>

            {errors?.bankdetails && (
                <p className="mb-4 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {errors.bankdetails}
                </p>
            )}

            <div className="space-y-4">
                {bankDetails.map((bank, index) => (
                    <BankDetailCard
                        key={bank.id}
                        bank={bank}
                        index={index}
                        isOnlyBank={bankDetails.length === 1}
                        onUpdate={onUpdateBank}
                        onRemove={onRemoveBank}
                        onSetPrimary={onSetPrimaryBank}
                        pennyDropStatuses={pennyDropStatuses}
                        bankNameOptions={bankNameOptions}
                        bankNamesLoading={bankNamesLoading}
                        errors={bank.isprimary ? errors : undefined}
                        verificationContext={verificationContext}
                        isFormComplete={isFormComplete}
                    />
                ))}
            </div>
        </div>
    )
}

// ===== Bank Detail Card Component =====
interface BankDetailCardProps {
    bank: BankDetailFormItem
    index: number
    isOnlyBank: boolean
    onUpdate: (
        id: string,
        field: keyof BankDetailFormItem,
        value: string | boolean
    ) => void
    onRemove: (id: string) => void
    onSetPrimary: (id: string) => void
    pennyDropStatuses: KeywordOption[]
    bankNameOptions: { value: string; label: string }[]
    bankNamesLoading: boolean
    errors?: Record<string, string>
    verificationContext?: Record<string, unknown>
    isFormComplete?: boolean
}

const BankDetailCard: React.FC<BankDetailCardProps> = ({
    bank,
    index,
    isOnlyBank,
    onUpdate,
    onRemove,
    onSetPrimary,
    pennyDropStatuses,
    bankNameOptions,
    bankNamesLoading,
    errors,
    verificationContext,
    isFormComplete = false,
}) => {
    const { t } = useTranslation()
    const { verify, isLoading: isLegacyVerifying } = usePennyDrop()
    const [isVerifyingApi, setIsVerifyingApi] = useState(false)

    // Handle auto-fill callback
    const handleAutoFill = useCallback(
        (result: {
            bankname?: string
            branchname?: string
            micrcode?: string
        }) => {
            if (result.bankname) onUpdate(bank.id, 'bankname', result.bankname)
            if (result.branchname)
                onUpdate(bank.id, 'branchname', result.branchname)
            if (result.micrcode) onUpdate(bank.id, 'micrno', result.micrcode)
        },
        [bank.id, onUpdate]
    )

    // Use shared IFSC auto-fill hook
    const { autoFilledFields, isUnlocked, isLookingUp, unlock, isFieldLocked } =
        useIfscAutoFill({
            ifscCode: bank.ifsccode,
            onAutoFill: handleAutoFill,
        })

    const isVerifying = isLegacyVerifying || isVerifyingApi

    const handlePennyDrop = useCallback(async () => {
        if (!bank.accountnumber || !bank.ifsccode) {
            return
        }

        // Use VerifyPayoutBankDetails API when verification context is available
        if (verificationContext) {
            setIsVerifyingApi(true)
            try {
                const payload = {
                    ...verificationContext,
                    instrumentdetails: {
                        ...((verificationContext.instrumentdetails as Record<
                            string,
                            unknown
                        >) || {}),
                        bankdetails: [
                            {
                                accountnumber: bank.accountnumber,
                                ifsccode: bank.ifsccode,
                                isprimary: bank.isprimary,
                            },
                        ],
                    },
                }

                await apiClient.post(
                    API_ENDPOINTS.PAYOUTS?.VERIFY_BANK_DETAILS ||
                        '/pastransaction/api/VerifyPayoutBankDetails',
                    payload
                )

                onUpdate(bank.id, 'pennydropstatus', 'VRFD')
                onUpdate(
                    bank.id,
                    'pennydropdate',
                    new Date().toISOString().split('T')[0]
                )
                onUpdate(bank.id, 'pennydropverified', true)
                toast.success(
                    t(
                        'banking.bankVerified',
                        'Bank account verified successfully'
                    )
                )
            } catch (error) {
                logger.error(
                    'BankDetailCard',
                    'Bank verification failed:',
                    error
                )
                onUpdate(bank.id, 'pennydropstatus', 'FAIL')
            } finally {
                setIsVerifyingApi(false)
            }
            return
        }

        // Fallback to legacy penny drop
        try {
            const result = await verify({
                accountnumber: bank.accountnumber,
                ifsccode: bank.ifsccode,
                bankname: bank.bankname,
                branchname: bank.branchname,
            })

            if (result) {
                onUpdate(bank.id, 'pennydropstatus', result.status)
                onUpdate(bank.id, 'pennydropdate', result.dateofexecution)
                onUpdate(bank.id, 'pennydropverified', true)
            }
        } catch (error) {
            // Error is handled by the verify hook
        }
    }, [
        bank.id,
        bank.accountnumber,
        bank.ifsccode,
        bank.bankname,
        bank.branchname,
        bank.isprimary,
        verify,
        onUpdate,
        verificationContext,
        t,
    ])

    // Only lock fields if verified via API (not manual entry)
    const isApiVerified = bank.pennydropverified === true

    return (
        <div
            className={`relative p-4 rounded-lg border transition-all ${
                bank.isprimary
                    ? 'border-primary-300 dark:border-primary-600 bg-primary-50/30 dark:bg-primary-900/10'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/30'
            }`}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Building2
                        className={`w-4 h-4 ${bank.isprimary ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500 dark:text-slate-400'}`}
                    />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {t('banking.bankAccount', 'Bank Account')} #{index + 1}
                    </span>
                    {bank.isprimary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                            <Star className="w-3 h-3 fill-current" />
                            {t('common.primary', 'Primary')}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {!bank.isprimary && (
                        <button
                            type="button"
                            onClick={() => onSetPrimary(bank.id)}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                        >
                            <Star className="w-3.5 h-3.5" />
                            {t('banking.setAsPrimary', 'Set Primary')}
                        </button>
                    )}
                    {!isOnlyBank && (
                        <button
                            type="button"
                            onClick={() => onRemove(bank.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Auto-filled indicator and Edit button */}
            {autoFilledFields.size > 0 && (
                <div className="flex items-center justify-between mb-3 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                    <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="font-medium">
                            {t(
                                'banking.autoFilledFromIfsc',
                                'Auto-filled from IFSC lookup'
                            )}
                        </span>
                    </div>
                    {!isUnlocked ? (
                        <button
                            type="button"
                            onClick={unlock}
                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded transition-colors"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                            {t('common.edit', 'Edit')}
                        </button>
                    ) : (
                        <span className="text-xs text-emerald-600 dark:text-emerald-500">
                            {t('banking.editingEnabled', 'Editing enabled')}
                        </span>
                    )}
                </div>
            )}

            {/* Bank Fields - IFSC first (triggers auto-fill), then dependent fields, then account number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <Input
                    label={t('banking.ifscCode', 'IFSC Code')}
                    required
                    value={bank.ifsccode}
                    onChange={(e) =>
                        onUpdate(
                            bank.id,
                            'ifsccode',
                            e.target.value.toUpperCase()
                        )
                    }
                    placeholder={t(
                        'banking.ifscCodePlaceholder',
                        'e.g., SBIN0001234'
                    )}
                    leftIcon={<MapPin />}
                    rightIcon={
                        isLookingUp ? (
                            <Loader2 className="animate-spin text-primary-500" />
                        ) : undefined
                    }
                    error={errors?.ifsccode}
                    spellCheck={false}
                    maxLength={11}
                    inputClassName="font-mono uppercase"
                />
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('banking.bankName', 'Bank Name')}
                        </label>
                        {isFieldLocked('bankname') && (
                            <Lock className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                    </div>
                    <Select
                        value={bank.bankname}
                        onChange={(val) =>
                            onUpdate(bank.id, 'bankname', val as string)
                        }
                        options={bankNameOptions}
                        placeholder={
                            bankNamesLoading
                                ? t('common.loading', 'Loading...')
                                : t(
                                      'banking.bankNamePlaceholder',
                                      'Select or type bank name'
                                  )
                        }
                        searchable
                        clearable
                        disabled={isFieldLocked('bankname') || bankNamesLoading}
                        allowFreeText
                    />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('banking.branchName', 'Branch Name')}
                        </label>
                        {isFieldLocked('branchname') && (
                            <Lock className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                    </div>
                    <Input
                        value={bank.branchname}
                        onChange={(e) =>
                            onUpdate(bank.id, 'branchname', e.target.value)
                        }
                        placeholder={t(
                            'banking.branchNamePlaceholder',
                            'Enter branch name'
                        )}
                        leftIcon={<MapPin />}
                        disabled={isFieldLocked('branchname')}
                        rightIcon={
                            isFieldLocked('branchname') ? (
                                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                            ) : undefined
                        }
                    />
                </div>
                <Input
                    label={t('banking.accountNumber', 'Account Number')}
                    required
                    value={bank.accountnumber}
                    onChange={(e) =>
                        onUpdate(bank.id, 'accountnumber', e.target.value)
                    }
                    placeholder={t(
                        'banking.accountNumberPlaceholder',
                        'Bank account number'
                    )}
                    leftIcon={<Hash />}
                    error={errors?.accountnumber}
                    spellCheck={false}
                    inputClassName="font-mono"
                />
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('banking.micrNo', 'MICR Number')}
                        </label>
                        {isFieldLocked('micrno') && (
                            <Lock className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                    </div>
                    <Input
                        value={bank.micrno}
                        onChange={(e) =>
                            onUpdate(bank.id, 'micrno', e.target.value)
                        }
                        placeholder={t(
                            'banking.micrNoPlaceholder',
                            'Enter MICR number'
                        )}
                        maxLength={9}
                        spellCheck={false}
                        inputClassName="font-mono"
                        disabled={isFieldLocked('micrno')}
                        rightIcon={
                            isFieldLocked('micrno') ? (
                                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                            ) : undefined
                        }
                    />
                </div>
            </div>

            {/* Penny Drop Verification */}
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-3">
                    <h5 className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        {t(
                            'banking.pennyDropVerification',
                            'Penny Drop Verification'
                        )}
                    </h5>
                    {isApiVerified ? (
                        <span className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t('banking.verified', 'Verified')}
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={handlePennyDrop}
                            disabled={
                                isVerifying ||
                                !bank.accountnumber ||
                                !bank.ifsccode ||
                                !isFormComplete
                            }
                            title={
                                !isFormComplete
                                    ? t(
                                          'banking.fillAllFieldsFirst',
                                          'Please fill all required form fields before verifying'
                                      )
                                    : undefined
                            }
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed rounded-lg transition-colors"
                        >
                            {isVerifying ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    {t('banking.verifying', 'Verifying...')}
                                </>
                            ) : (
                                <>
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    {t(
                                        'banking.verifyAccount',
                                        'Verify Account'
                                    )}
                                </>
                            )}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <Select
                        label={t('banking.verificationStatus', 'Status')}
                        value={bank.pennydropstatus}
                        onChange={(val) =>
                            onUpdate(bank.id, 'pennydropstatus', val as string)
                        }
                        options={pennyDropStatuses.map((s) => ({
                            value: s.value,
                            label: s.label,
                        }))}
                        placeholder={t('common.select', 'Select...')}
                        clearable={!isApiVerified}
                        disabled={isApiVerified}
                    />
                    <Input
                        type="date"
                        label={t('banking.verificationDate', 'Date')}
                        value={bank.pennydropdate}
                        onChange={(e) =>
                            onUpdate(bank.id, 'pennydropdate', e.target.value)
                        }
                        disabled={isApiVerified}
                        readOnly={isApiVerified}
                    />
                </div>
            </div>
        </div>
    )
}

export default BankDetailsSection
