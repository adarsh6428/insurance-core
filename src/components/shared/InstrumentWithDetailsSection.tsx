/**
 * InstrumentWithDetailsSection - Combined instrument selection with inline detail fields
 * Uses inline expansion pattern: selected instrument expands to show relevant fields
 */
import React, { useMemo, useEffect, useRef, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CreditCard,
    CheckCircle2,
    AlertCircle,
    Edit3,
    Banknote,
    FileCheck,
    FileText,
    ArrowRightLeft,
    Wallet,
    Shield,
    TrendingUp,
    Calendar,
    Hash,
    Landmark,
    Plus,
    Trash2,
    X,
} from 'lucide-react'
import { TrackedFormSection, Select, Input } from '@/components/ui'
import { formatCurrency, getCurrencySymbol } from '@/constants/currency'
import {
    useMasterKeywordOptions,
    useIfscLookup,
    useFinancialAccountOptions,
} from '@/hooks/queries'
// Overridable: Client can create same file path to override
import { ReceiptBankDetailsFields } from '@/components/shared/ReceiptBankDetailsFields'
import { useConfigSettings } from '@/services/configService'
import type { KeywordOption } from '@/services/masterKeywordService'
import type {
    PaymentInstrument,
    PayerType,
} from '@/types/financialInstruments.types'

// Form data interface for instrument fields
export interface InstrumentFormData {
    instrument: PaymentInstrument
    instrumentno: string
    /** Unified instrument date field - maps to chequedate/demanddraftdate/transferdate in API */
    instrumentdate: string
    accountnumber: string
    bankname: string
    branchname: string
    ifsccode: string
    micrno: string
    pgmethod: string
    pgmid: string
    pgtid: string
    eftmethod: string
    cashdepositaccountno: string
    bankguaranteeno: string
    creditlineaccountno: string
    denomination: Record<string, number>
    receivedamount?: string
}

export interface InstrumentFormErrors {
    [key: string]: string
}

// Icon mapping for instrument values (matching PaymentInstrument type)
const INSTRUMENT_ICONS: Record<string, React.ElementType> = {
    CASH: Banknote,
    CHEQ: FileCheck,
    DD: FileText,
    NEFT: ArrowRightLeft,
    EFTP: ArrowRightLeft,
    PYGT: CreditCard,
    CHDP: Wallet,
    BKGT: Shield,
    CRLN: TrendingUp,
}

// Subtle color mapping for icons (matching PaymentInstrument type)
const INSTRUMENT_COLORS: Record<
    string,
    { icon: string; bg: string; border: string }
> = {
    CASH: {
        icon: 'text-green-600 dark:text-green-400',
        bg: 'bg-green-50 dark:bg-green-900/20',
        border: 'border-green-200 dark:border-green-800',
    },
    CHEQ: {
        icon: 'text-blue-600 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-900/20',
        border: 'border-blue-200 dark:border-blue-800',
    },
    DD: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-purple-900/20',
        border: 'border-purple-200 dark:border-purple-800',
    },
    NEFT: {
        icon: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-teal-900/20',
        border: 'border-teal-200 dark:border-teal-800',
    },
    EFTP: {
        icon: 'text-sky-600 dark:text-sky-400',
        bg: 'bg-sky-50 dark:bg-sky-900/20',
        border: 'border-sky-200 dark:border-sky-800',
    },
    PYGT: {
        icon: 'text-pink-600 dark:text-pink-400',
        bg: 'bg-pink-50 dark:bg-pink-900/20',
        border: 'border-pink-200 dark:border-pink-800',
    },
    CHDP: {
        icon: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-200 dark:border-amber-800',
    },
    BKGT: {
        icon: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-900/20',
        border: 'border-rose-200 dark:border-rose-800',
    },
    CRLN: {
        icon: 'text-violet-600 dark:text-violet-400',
        bg: 'bg-violet-50 dark:bg-violet-900/20',
        border: 'border-violet-200 dark:border-violet-800',
    },
}

// Instrument descriptions (matching PaymentInstrument type)
const INSTRUMENT_DESCRIPTIONS: Record<string, string> = {
    CASH: 'Cash payment',
    CHEQ: 'Cheque payment',
    DD: 'Demand draft',
    NEFT: 'NEFT transfer',
    EFTP: 'Electronic transfer',
    PYGT: 'Payment gateway',
    CHDP: 'Cash deposit',
    BKGT: 'Bank guarantee',
    CRLN: 'Credit line',
}

// Cash Denomination sub-component with dropdown + add pattern
interface CashDenominationFieldsProps {
    denominations: number[]
    formData: InstrumentFormData
    denominationTotal: number
    onDenominationChange?: (denom: string, count: number) => void
    onRemoveDenomination?: (denom: string) => void
    t: (key: string, defaultValue: string) => string
}

const CashDenominationFields: React.FC<CashDenominationFieldsProps> = ({
    denominations,
    formData,
    denominationTotal,
    onDenominationChange,
    onRemoveDenomination,
    t,
}) => {
    const [selectedDenoms, setSelectedDenoms] = useState<number[]>([])

    // Get denominations that have been added (exist in the object)
    const addedDenoms = useMemo(() => {
        return Object.keys(formData.denomination)
    }, [formData.denomination])

    // Get currency symbol
    const currencySymbol = getCurrencySymbol()

    // Filter available denominations (not yet added) and convert to Select options
    const availableOptions = useMemo(() => {
        const sortedDenoms = [...denominations].sort((a, b) => b - a)
        return sortedDenoms
            .filter((d) => !addedDenoms.includes(String(d)))
            .map((d) => ({
                value: d,
                label: d < 1 ? `${d * 100}p` : `${currencySymbol}${d}`,
            }))
    }, [denominations, addedDenoms, currencySymbol])

    // Format denomination label
    const formatDenom = (denom: number | string) => {
        const num = typeof denom === 'string' ? parseFloat(denom) : denom
        return num < 1 ? `${num * 100}p` : `${currencySymbol}${num}`
    }

    // Add selected denominations
    const handleAdd = () => {
        if (selectedDenoms.length > 0 && onDenominationChange) {
            selectedDenoms.forEach((denom) => {
                onDenominationChange(String(denom), 1)
            })
            setSelectedDenoms([])
        }
    }

    // Remove a denomination
    const handleRemove = (denomKey: string) => {
        if (onRemoveDenomination) {
            onRemoveDenomination(denomKey)
        }
    }

    // Sort added denominations by value (descending)
    const sortedAddedDenoms = useMemo(() => {
        return [...addedDenoms].sort((a, b) => parseFloat(b) - parseFloat(a))
    }, [addedDenoms])

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                    {t('receipts.cashDenomination', 'Cash Denomination')}
                </h4>
                {sortedAddedDenoms.length > 0 && (
                    <div className="text-sm">
                        <span className="text-slate-500 dark:text-slate-400">
                            {t('receipts.denominationTotal', 'Total')}:{' '}
                        </span>
                        <span
                            className={`font-semibold ${denominationTotal === parseFloat(formData.receivedamount || '0') ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}`}
                        >
                            {formatCurrency(denominationTotal)}
                        </span>
                    </div>
                )}
            </div>

            {/* Add new denomination */}
            <div className="flex items-end gap-2">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t(
                            'receipts.selectDenomination',
                            'Select Denominations'
                        )}
                    </label>
                    <Select
                        value={selectedDenoms}
                        onChange={(value) =>
                            setSelectedDenoms(value as number[])
                        }
                        options={availableOptions}
                        placeholder={t(
                            'receipts.selectDenomPlaceholder',
                            'Select denominations to add...'
                        )}
                        size="md"
                        multiSelect
                        disabled={availableOptions.length === 0}
                    />
                </div>
                <button
                    type="button"
                    onClick={handleAdd}
                    disabled={selectedDenoms.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white rounded-lg transition-colors disabled:cursor-not-allowed"
                >
                    <Plus className="w-4 h-4" />
                    {t('common.add', 'Add')}
                </button>
            </div>

            {/* Added denominations */}
            {sortedAddedDenoms.length > 0 && (
                <div className="space-y-2">
                    {sortedAddedDenoms.map((denomKey) => (
                        <div
                            key={denomKey}
                            className="flex items-center gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 border-l-4 border-l-emerald-500"
                        >
                            <div className="w-16 px-2 py-1 rounded bg-emerald-100 dark:bg-emerald-800/40 text-sm font-semibold text-emerald-700 dark:text-emerald-300 text-center">
                                {formatDenom(denomKey)}
                            </div>
                            <div className="flex-1 flex items-center gap-2">
                                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                                    ×
                                </span>
                                <Input
                                    type="number"
                                    min={1}
                                    value={
                                        formData.denomination[denomKey] || ''
                                    }
                                    onChange={(e) =>
                                        onDenominationChange?.(
                                            denomKey,
                                            parseInt(e.target.value) || 0
                                        )
                                    }
                                    placeholder="0"
                                    size="sm"
                                    wrapperClassName="w-20! shrink-0"
                                    inputClassName="text-center border-emerald-300 dark:border-emerald-700 focus:border-emerald-500 focus:ring-emerald-500/30"
                                />
                                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                                    =
                                </span>
                                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300 min-w-[80px]">
                                    {formatCurrency(
                                        parseFloat(denomKey) *
                                            (formData.denomination[denomKey] ||
                                                0)
                                    )}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleRemove(denomKey)}
                                className="p-2 text-emerald-400 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                                title={t('common.remove', 'Remove')}
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Empty state */}
            {sortedAddedDenoms.length === 0 && (
                <div className="text-center py-6 text-slate-500 dark:text-slate-400">
                    <Banknote className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                        {t(
                            'receipts.noDenominationsAdded',
                            'No denominations added yet'
                        )}
                    </p>
                    <p className="text-xs mt-1">
                        {t(
                            'receipts.selectDenomToAdd',
                            'Select a denomination above to add'
                        )}
                    </p>
                </div>
            )}

            {/* Mismatch warning */}
            {denominationTotal > 0 &&
                denominationTotal !==
                    parseFloat(formData.receivedamount || '0') && (
                    <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {t(
                            'receipts.denominationMismatch',
                            'Denomination total does not match received amount'
                        )}
                    </p>
                )}
        </div>
    )
}

/** Date range with min/max for date inputs */
interface DateRange {
    min: string
    max: string
    beforeDays?: number
    afterDays?: number
}

interface InstrumentWithDetailsSectionProps {
    formData: InstrumentFormData
    onFieldChange: (field: keyof InstrumentFormData, value: string) => void
    onInstrumentChange: (instrument: PaymentInstrument) => void
    onDenominationChange?: (denom: string, count: number) => void
    onRemoveDenomination?: (denom: string) => void
    instruments: KeywordOption[]
    /** Filter which instruments to show. If not provided, shows all except ORPH */
    allowedInstruments?: string[]
    /** Hide certain instruments */
    excludedInstruments?: string[]
    denominations?: number[]
    denominationTotal?: number
    isLoading?: boolean
    errors: InstrumentFormErrors
    isFieldEditable?: (field: string) => boolean
    /** Custom title for the section */
    title?: string
    /** Custom subtitle for the section */
    subtitle?: string
    /** Theme color for FormSection */
    theme?: 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'primary'
    /** Date range for instrument date (dynamically computed based on selected instrument) */
    instrumentDateRange?: DateRange | null
    /** Payer ID for fetching account options (required for CD/BG/CL instruments) */
    payerId?: string
    /** Payer type to determine account type (AGNT, CUST, REIN, OTHR) */
    payerType?: PayerType | ''
    /** Account ID to exclude from the dropdown (e.g., target account in Add Funds flow) */
    excludeAccountId?: string
    /** Hide instrument date fields (cheque date, DD date, transfer date) */
    hideInstrumentDate?: boolean
}

export const InstrumentWithDetailsSection: React.FC<
    InstrumentWithDetailsSectionProps
> = ({
    formData,
    onFieldChange,
    onInstrumentChange,
    onDenominationChange,
    onRemoveDenomination,
    instruments,
    allowedInstruments,
    excludedInstruments = ['ORPH'],
    denominations = [],
    denominationTotal = 0,
    isLoading,
    errors,
    isFieldEditable = () => true,
    title,
    subtitle,
    theme = 'violet',
    instrumentDateRange,
    payerId,
    payerType,
    excludeAccountId,
    hideInstrumentDate = false,
}) => {
    const { t } = useTranslation()
    const selectedInstrument = formData.instrument

    // Load MID, TID, and payment method from master keywords
    const { getOptions } = useMasterKeywordOptions([
        'MERCHANTID',
        'TERMINALID',
        'PYGTMETHOD',
        'EFTMETHOD',
    ])
    const midOptions = getOptions('MERCHANTID')
    const pgMethodOptions = getOptions('PYGTMETHOD')
    const allTidOptions = getOptions('TERMINALID')
    const eftMethodOptions = getOptions('EFTMETHOD')

    // Get instrument groupings from ReceiptConfig
    const { data: receiptConfig } = useConfigSettings('ReceiptConfig')
    const accountInstruments =
        receiptConfig?.getValueAsJson<string[]>('AccountInstruments') || []

    // Filter TID options based on selected MID
    const tidOptions = formData.pgmid
        ? allTidOptions.filter(
              (tid) => tid.metadata?.MERCHANTID === formData.pgmid
          )
        : allTidOptions

    // Filter instruments based on allowed/excluded lists
    const visibleInstruments = instruments.filter((inst) => {
        if (excludedInstruments.includes(inst.value)) return false
        if (allowedInstruments && !allowedInstruments.includes(inst.value))
            return false
        return true
    })

    // Group instruments into Payment and Account categories
    const { paymentInstruments, accountInstrumentOptions } = useMemo(() => {
        const payment: KeywordOption[] = []
        const account: KeywordOption[] = []

        visibleInstruments.forEach((inst) => {
            if (accountInstruments.includes(inst.value)) {
                account.push(inst)
            } else {
                payment.push(inst)
            }
        })

        return {
            paymentInstruments: payment,
            accountInstrumentOptions: account,
        }
    }, [visibleInstruments, accountInstruments])

    // Show grouped view when nothing selected and both groups have items
    const showGroupedView =
        !selectedInstrument &&
        paymentInstruments.length > 0 &&
        accountInstrumentOptions.length > 0

    // Determine which detail fields to show (matching PaymentInstrument type values)
    const needsCashFields = selectedInstrument === 'CASH'
    const needsChequeFields =
        selectedInstrument === 'CHEQ' || selectedInstrument === 'DD'
    const needsNeftFields = selectedInstrument === 'NEFT'
    const needsEftpFields = selectedInstrument === 'EFTP'
    const needsGatewayFields = selectedInstrument === 'PYGT'
    const needsCDFields =
        selectedInstrument === 'CHDP' ||
        selectedInstrument === 'BKGT' ||
        selectedInstrument === 'CRLN'

    // Fetch account options for CD/BG/CL dropdown
    const { options: accountOptions, isLoading: isLoadingAccounts } =
        useFinancialAccountOptions({
            payerId,
            payerType,
            instrument: selectedInstrument,
            enabled: needsCDFields && !!payerId,
        })

    // IFSC lookup for cheque/DD bank details
    const { lookup: lookupIfsc, isLoading: isLookingUpIfsc } = useIfscLookup()
    const ifscDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Track fields that were auto-filled from IFSC lookup
    const [autoFilledFields, setAutoFilledFields] = useState<string[]>([])

    // Debounced IFSC lookup - triggers 500ms after user stops typing
    useEffect(() => {
        if (ifscDebounceRef.current) {
            clearTimeout(ifscDebounceRef.current)
        }

        if (needsChequeFields && formData.ifsccode?.length === 11) {
            ifscDebounceRef.current = setTimeout(async () => {
                const result = await lookupIfsc(formData.ifsccode)
                if (result) {
                    const filled: string[] = []
                    if (result.bankname) {
                        onFieldChange('bankname', result.bankname)
                        filled.push('bankname')
                    }
                    if (result.branchname) {
                        onFieldChange('branchname', result.branchname)
                        filled.push('branchname')
                    }
                    if (result.micrcode) {
                        onFieldChange('micrno', result.micrcode)
                        filled.push('micrno')
                    }
                    setAutoFilledFields(filled)
                }
            }, 500)
        } else if (formData.ifsccode?.length !== 11) {
            // Clear auto-filled tracking when IFSC is incomplete
            setAutoFilledFields([])
        }

        return () => {
            if (ifscDebounceRef.current) {
                clearTimeout(ifscDebounceRef.current)
            }
        }
    }, [formData.ifsccode, needsChequeFields, lookupIfsc, onFieldChange])

    // Dynamic labels based on instrument type
    const getCDFieldLabel = () => {
        if (selectedInstrument === 'BKGT')
            return t('receipts.bankGuaranteeNo', 'Bank Guarantee Number')
        if (selectedInstrument === 'CRLN')
            return t('receipts.creditLineAccountNo', 'Credit Line Account No')
        return t('receipts.accountNo', 'Account Number')
    }

    const getCDFieldName = ():
        | 'cashdepositaccountno'
        | 'bankguaranteeno'
        | 'creditlineaccountno' => {
        if (selectedInstrument === 'BKGT') return 'bankguaranteeno'
        if (selectedInstrument === 'CRLN') return 'creditlineaccountno'
        return 'cashdepositaccountno'
    }

    // Render detail fields based on instrument type
    const renderDetailFields = () => {
        if (!selectedInstrument) return null

        // Check if this instrument needs any detail fields
        const hasDetails =
            needsCashFields ||
            needsChequeFields ||
            needsNeftFields ||
            needsEftpFields ||
            needsGatewayFields ||
            needsCDFields
        if (!hasDetails) return null

        return (
            <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60 animate-fade-in">
                <div className="flex items-center gap-2 mb-3">
                    <Edit3 className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t('receipts.enterDetails', 'Enter Payment Details')}
                    </span>
                </div>

                {/* Cash Denomination Fields */}
                {needsCashFields && (
                    <CashDenominationFields
                        denominations={denominations}
                        formData={formData}
                        denominationTotal={denominationTotal}
                        onDenominationChange={onDenominationChange}
                        onRemoveDenomination={onRemoveDenomination}
                        t={t}
                    />
                )}

                {/* Cheque/DD Fields */}
                {needsChequeFields && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                name="instrumentno"
                                label={
                                    selectedInstrument === 'DD'
                                        ? t(
                                              'receipts.ddNumber',
                                              'Demand Draft Number'
                                          )
                                        : t(
                                              'receipts.chequeNumber',
                                              'Cheque Number'
                                          )
                                }
                                required={isFieldEditable(
                                    'instrumentdetails.instrumentno'
                                )}
                                value={formData.instrumentno}
                                onChange={(e) =>
                                    isFieldEditable(
                                        'instrumentdetails.instrumentno'
                                    ) &&
                                    onFieldChange(
                                        'instrumentno',
                                        e.target.value
                                    )
                                }
                                placeholder={t(
                                    'receipts.instrumentNoPlaceholder',
                                    'Enter number'
                                )}
                                leftIcon={<Hash />}
                                error={errors.instrumentno}
                                locked={
                                    !isFieldEditable(
                                        'instrumentdetails.instrumentno'
                                    )
                                }
                            />

                            {!hideInstrumentDate && (
                                <Input
                                    name="instrumentdate"
                                    label={
                                        selectedInstrument === 'DD'
                                            ? t(
                                                  'receipts.ddDate',
                                                  'Demand Draft Date'
                                              )
                                            : t(
                                                  'receipts.chequeDate',
                                                  'Cheque Date'
                                              )
                                    }
                                    required={isFieldEditable(
                                        'instrumentdetails.instrumentdate'
                                    )}
                                    type="date"
                                    value={formData.instrumentdate}
                                    onChange={(e) =>
                                        isFieldEditable(
                                            'instrumentdetails.instrumentdate'
                                        ) &&
                                        onFieldChange(
                                            'instrumentdate',
                                            e.target.value
                                        )
                                    }
                                    min={instrumentDateRange?.min}
                                    max={instrumentDateRange?.max}
                                    leftIcon={<Calendar />}
                                    error={errors.instrumentdate}
                                    locked={
                                        !isFieldEditable(
                                            'instrumentdetails.instrumentdate'
                                        )
                                    }
                                />
                            )}
                        </div>

                        {/* Bank Details - overridable via file or registry */}
                        <ReceiptBankDetailsFields
                            formData={formData}
                            onFieldChange={(field, value) =>
                                onFieldChange(
                                    field as keyof InstrumentFormData,
                                    value
                                )
                            }
                            errors={errors}
                            isFieldEditable={isFieldEditable}
                            isLookingUpIfsc={isLookingUpIfsc}
                            autoFilledFields={autoFilledFields}
                            t={t}
                        />
                    </div>
                )}

                {/* NEFT/RTGS/IMPS Fields */}
                {needsNeftFields && (
                    <Input
                        name="instrumentno"
                        label={t('receipts.utrNumber', 'UTR Number')}
                        required={isFieldEditable(
                            'instrumentdetails.instrumentno'
                        )}
                        value={formData.instrumentno}
                        onChange={(e) =>
                            isFieldEditable('instrumentdetails.instrumentno') &&
                            onFieldChange('instrumentno', e.target.value)
                        }
                        placeholder={t(
                            'receipts.utrPlaceholder',
                            'Enter UTR number'
                        )}
                        error={errors.instrumentno}
                        locked={
                            !isFieldEditable('instrumentdetails.instrumentno')
                        }
                    />
                )}

                {/* EFTP Fields */}
                {needsEftpFields && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                name="instrumentno"
                                label={t(
                                    'receipts.referenceNumber',
                                    'Reference Number'
                                )}
                                required={isFieldEditable(
                                    'instrumentdetails.instrumentno'
                                )}
                                value={formData.instrumentno}
                                onChange={(e) =>
                                    isFieldEditable(
                                        'instrumentdetails.instrumentno'
                                    ) &&
                                    onFieldChange(
                                        'instrumentno',
                                        e.target.value
                                    )
                                }
                                placeholder={t(
                                    'receipts.referenceNumberPlaceholder',
                                    'Enter reference number'
                                )}
                                leftIcon={<Hash />}
                                error={errors.instrumentno}
                                locked={
                                    !isFieldEditable(
                                        'instrumentdetails.instrumentno'
                                    )
                                }
                            />

                            {!hideInstrumentDate && (
                                <Input
                                    name="instrumentdate"
                                    label={t(
                                        'receipts.transferDate',
                                        'Transfer Date'
                                    )}
                                    required={isFieldEditable(
                                        'instrumentdetails.instrumentdate'
                                    )}
                                    type="date"
                                    value={formData.instrumentdate}
                                    onChange={(e) =>
                                        isFieldEditable(
                                            'instrumentdetails.instrumentdate'
                                        ) &&
                                        onFieldChange(
                                            'instrumentdate',
                                            e.target.value
                                        )
                                    }
                                    min={instrumentDateRange?.min}
                                    max={instrumentDateRange?.max}
                                    leftIcon={<Calendar />}
                                    error={errors.instrumentdate}
                                    locked={
                                        !isFieldEditable(
                                            'instrumentdetails.instrumentdate'
                                        )
                                    }
                                />
                            )}

                            <Select
                                name="eftmethod"
                                label={t('receipts.eftMethod', 'EFT Method')}
                                required={isFieldEditable(
                                    'instrumentdetails.eftmethod'
                                )}
                                value={formData.eftmethod}
                                onChange={(value) =>
                                    isFieldEditable(
                                        'instrumentdetails.eftmethod'
                                    ) &&
                                    onFieldChange('eftmethod', value as string)
                                }
                                options={eftMethodOptions}
                                placeholder={t(
                                    'common.selectOption',
                                    'Select method'
                                )}
                                size="md"
                                clearable
                                error={errors.eftmethod}
                                locked={
                                    !isFieldEditable(
                                        'instrumentdetails.eftmethod'
                                    )
                                }
                            />
                        </div>

                        {/* Bank Details - overridable via file or registry (no account number for EFT) */}
                        <ReceiptBankDetailsFields
                            formData={formData}
                            onFieldChange={(field, value) =>
                                onFieldChange(
                                    field as keyof InstrumentFormData,
                                    value
                                )
                            }
                            errors={errors}
                            isFieldEditable={isFieldEditable}
                            isLookingUpIfsc={isLookingUpIfsc}
                            hideAccountNumber
                            autoFilledFields={autoFilledFields}
                            t={t}
                        />
                    </div>
                )}

                {/* Payment Gateway Fields */}
                {needsGatewayFields && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                            name="instrumentno"
                            label={t(
                                'receipts.transactionId',
                                'Transaction ID'
                            )}
                            required={isFieldEditable(
                                'instrumentdetails.instrumentno'
                            )}
                            value={formData.instrumentno}
                            onChange={(e) =>
                                isFieldEditable(
                                    'instrumentdetails.instrumentno'
                                ) &&
                                onFieldChange('instrumentno', e.target.value)
                            }
                            maxLength={50}
                            placeholder={t(
                                'receipts.transactionIdPlaceholder',
                                'Enter transaction ID'
                            )}
                            leftIcon={<Hash />}
                            error={errors.instrumentno}
                            locked={
                                !isFieldEditable(
                                    'instrumentdetails.instrumentno'
                                )
                            }
                        />

                        <Select
                            name="pgmethod"
                            label={t('receipts.pgMethod', 'Payment Method')}
                            required={isFieldEditable(
                                'instrumentdetails.pgmethod'
                            )}
                            value={formData.pgmethod}
                            onChange={(value) =>
                                isFieldEditable('instrumentdetails.pgmethod') &&
                                onFieldChange('pgmethod', value as string)
                            }
                            options={pgMethodOptions}
                            placeholder={t(
                                'common.selectOption',
                                'Select method'
                            )}
                            size="md"
                            clearable
                            error={errors.pgmethod}
                            locked={
                                !isFieldEditable('instrumentdetails.pgmethod')
                            }
                        />

                        <Select
                            name="pgmid"
                            label={t('receipts.pgMid', 'Merchant ID (MID)')}
                            required={isFieldEditable(
                                'instrumentdetails.pgmid'
                            )}
                            value={formData.pgmid}
                            onChange={(value) => {
                                if (
                                    isFieldEditable('instrumentdetails.pgmid')
                                ) {
                                    onFieldChange('pgmid', value as string)
                                    // Clear TID when MID changes
                                    if (formData.pgtid) {
                                        onFieldChange('pgtid', '')
                                    }
                                }
                            }}
                            options={midOptions}
                            placeholder={t('common.select', 'Select...')}
                            size="md"
                            clearable
                            searchable
                            error={errors.pgmid}
                            locked={!isFieldEditable('instrumentdetails.pgmid')}
                        />

                        <Select
                            name="pgtid"
                            label={t('receipts.pgTid', 'Terminal ID (TID)')}
                            value={formData.pgtid}
                            onChange={(value) =>
                                isFieldEditable('instrumentdetails.pgtid') &&
                                onFieldChange('pgtid', value as string)
                            }
                            options={tidOptions}
                            placeholder={
                                formData.pgmid
                                    ? t('common.select', 'Select...')
                                    : t(
                                          'receipts.selectMidFirst',
                                          'Select MID first'
                                      )
                            }
                            size="md"
                            clearable
                            searchable
                            locked={!isFieldEditable('instrumentdetails.pgtid')}
                            disabled={!formData.pgmid}
                        />
                    </div>
                )}

                {/* CD/BG/CL Account Field */}
                {needsCDFields && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Select
                            name={getCDFieldName()}
                            label={getCDFieldLabel()}
                            required={isFieldEditable(
                                'instrumentdetails.accountno'
                            )}
                            value={formData[getCDFieldName()]}
                            onChange={(value) =>
                                isFieldEditable(
                                    'instrumentdetails.accountno'
                                ) &&
                                onFieldChange(getCDFieldName(), value as string)
                            }
                            options={accountOptions
                                .filter(
                                    (opt) =>
                                        !excludeAccountId ||
                                        opt.value !== excludeAccountId
                                )
                                .map((opt) => ({
                                    value: opt.value,
                                    label: opt.label,
                                }))}
                            placeholder={
                                isLoadingAccounts
                                    ? t('common.loading', 'Loading...')
                                    : accountOptions.length > 0
                                      ? t(
                                            'receipts.selectAccount',
                                            'Select account'
                                        )
                                      : t(
                                            'receipts.enterAccountNumber',
                                            'Enter account number'
                                        )
                            }
                            helperText={
                                !payerId
                                    ? t(
                                          'receipts.selectPayerFirstHint',
                                          'Select a payer first to view available accounts'
                                      )
                                    : payerId &&
                                        !isLoadingAccounts &&
                                        accountOptions.length === 0
                                      ? t(
                                            'receipts.noAccountsFound',
                                            'No active accounts found. You can type account number manually.'
                                        )
                                      : undefined
                            }
                            size="md"
                            clearable
                            searchable
                            allowFreeText={accountOptions.length === 0}
                            locked={
                                !isFieldEditable('instrumentdetails.accountno')
                            }
                            disabled={!payerId || isLoadingAccounts}
                            error={errors[getCDFieldName()]}
                        />
                    </div>
                )}
            </div>
        )
    }

    return (
        <TrackedFormSection
            sectionId="instrument-details"
            icon={<CreditCard />}
            title={
                title || t('receipts.paymentInstrument', 'Payment Instrument')
            }
            subtitle={
                subtitle ||
                t(
                    'receipts.paymentInstrumentDesc',
                    'Select method and enter payment details'
                )
            }
            theme={theme}
        >
            {isLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-20 bg-slate-100 dark:bg-slate-700 rounded-lg"
                        />
                    ))}
                </div>
            ) : (
                <>
                    {/* Selected Instrument - Shown at top when selected */}
                    {selectedInstrument &&
                        (() => {
                            const selectedData = visibleInstruments.find(
                                (s) => s.value === selectedInstrument
                            )
                            if (!selectedData) return null
                            const Icon =
                                INSTRUMENT_ICONS[selectedInstrument] ||
                                CreditCard
                            const colors =
                                INSTRUMENT_COLORS[selectedInstrument] ||
                                INSTRUMENT_COLORS.CASH
                            const description =
                                INSTRUMENT_DESCRIPTIONS[selectedInstrument] ||
                                selectedData.metadata?.description ||
                                ''
                            return (
                                <div
                                    className={`relative p-3 rounded-lg border-2 ${colors.bg} ${colors.border} mb-3 animate-fade-in`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-800 flex items-center justify-center shadow-xs">
                                            <Icon
                                                className={`w-5 h-5 ${colors.icon}`}
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                {selectedData.label}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                {description}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <CheckCircle2 className="w-5 h-5 text-primary-500" />
                                            {isFieldEditable('instrument') && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onInstrumentChange(
                                                            '' as PaymentInstrument
                                                        )
                                                    }
                                                    className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                                                    title="Clear selection"
                                                >
                                                    <X className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })()}

                    {/* Instrument Options - Grouped or flat based on content */}
                    <div data-field-name="instrument" data-required="true">
                        {showGroupedView ? (
                            // Grouped view: Payment Instruments + Account Instruments
                            <div className="space-y-4">
                                {/* Payment Instruments Group */}
                                {paymentInstruments.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 px-1">
                                            <CreditCard className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                                {t(
                                                    'receipts.paymentInstruments',
                                                    'Payment Instruments'
                                                )}
                                            </span>
                                            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {paymentInstruments.map(
                                                (instrument) => {
                                                    const Icon =
                                                        INSTRUMENT_ICONS[
                                                            instrument.value
                                                        ] || CreditCard
                                                    const colors =
                                                        INSTRUMENT_COLORS[
                                                            instrument.value
                                                        ] ||
                                                        INSTRUMENT_COLORS.CASH
                                                    const canEdit =
                                                        isFieldEditable(
                                                            'instrument'
                                                        )
                                                    return (
                                                        <button
                                                            key={
                                                                instrument.value
                                                            }
                                                            type="button"
                                                            onClick={() =>
                                                                canEdit &&
                                                                onInstrumentChange(
                                                                    instrument.value as PaymentInstrument
                                                                )
                                                            }
                                                            disabled={!canEdit}
                                                            className={`relative rounded-lg border p-3 transition-all duration-200 text-left group border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${!canEdit ? 'opacity-60 cursor-not-allowed' : ''}`}
                                                        >
                                                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mb-2">
                                                                <Icon
                                                                    className={`w-4 h-4 ${colors.icon}`}
                                                                />
                                                            </div>
                                                            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                                                {
                                                                    instrument.label
                                                                }
                                                            </div>
                                                        </button>
                                                    )
                                                }
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Account Instruments Group */}
                                {accountInstrumentOptions.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 px-1">
                                            <Landmark className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                                {t(
                                                    'receipts.accountInstruments',
                                                    'Account Instruments'
                                                )}
                                            </span>
                                            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {accountInstrumentOptions.map(
                                                (instrument) => {
                                                    const Icon =
                                                        INSTRUMENT_ICONS[
                                                            instrument.value
                                                        ] || CreditCard
                                                    const colors =
                                                        INSTRUMENT_COLORS[
                                                            instrument.value
                                                        ] ||
                                                        INSTRUMENT_COLORS.CASH
                                                    const canEdit =
                                                        isFieldEditable(
                                                            'instrument'
                                                        )
                                                    return (
                                                        <button
                                                            key={
                                                                instrument.value
                                                            }
                                                            type="button"
                                                            onClick={() =>
                                                                canEdit &&
                                                                onInstrumentChange(
                                                                    instrument.value as PaymentInstrument
                                                                )
                                                            }
                                                            disabled={!canEdit}
                                                            className={`relative rounded-lg border p-3 transition-all duration-200 text-left group border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${!canEdit ? 'opacity-60 cursor-not-allowed' : ''}`}
                                                        >
                                                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mb-2">
                                                                <Icon
                                                                    className={`w-4 h-4 ${colors.icon}`}
                                                                />
                                                            </div>
                                                            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                                                {
                                                                    instrument.label
                                                                }
                                                            </div>
                                                        </button>
                                                    )
                                                }
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Flat view: chips when selected, or single group when only one category
                            <div
                                className={`flex flex-wrap gap-2 ${selectedInstrument ? '' : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}
                            >
                                {visibleInstruments.map((instrument) => {
                                    const Icon =
                                        INSTRUMENT_ICONS[instrument.value] ||
                                        CreditCard
                                    const colors =
                                        INSTRUMENT_COLORS[instrument.value] ||
                                        INSTRUMENT_COLORS.CASH
                                    const description =
                                        INSTRUMENT_DESCRIPTIONS[
                                            instrument.value
                                        ] ||
                                        instrument.metadata?.description ||
                                        ''
                                    const isSelected =
                                        selectedInstrument === instrument.value
                                    const canEdit =
                                        isFieldEditable('instrument')

                                    // Skip the selected one in the grid (it's shown above)
                                    if (isSelected) return null

                                    return (
                                        <button
                                            key={instrument.value}
                                            type="button"
                                            onClick={() =>
                                                canEdit &&
                                                onInstrumentChange(
                                                    instrument.value as PaymentInstrument
                                                )
                                            }
                                            disabled={!canEdit}
                                            className={`relative rounded-lg border transition-all duration-200 text-left group ${
                                                selectedInstrument
                                                    ? 'flex items-center gap-2 px-3 py-2 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                    : 'p-3 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                            } ${!canEdit ? 'opacity-60 cursor-not-allowed' : ''}`}
                                        >
                                            {selectedInstrument ? (
                                                // Compact chip style when something is selected
                                                <>
                                                    <Icon
                                                        className={`w-4 h-4 ${colors.icon}`}
                                                    />
                                                    <span className="text-sm text-slate-600 dark:text-slate-300">
                                                        {instrument.label}
                                                    </span>
                                                </>
                                            ) : (
                                                // Full card style when nothing selected
                                                <>
                                                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mb-2">
                                                        <Icon
                                                            className={`w-4 h-4 ${colors.icon}`}
                                                        />
                                                    </div>
                                                    <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                                        {instrument.label}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {description}
                                                    </div>
                                                </>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>

                    {errors.instrument && (
                        <p className="mt-3 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4" />
                            {errors.instrument}
                        </p>
                    )}

                    {/* Inline Detail Fields */}
                    {renderDetailFields()}
                </>
            )}
        </TrackedFormSection>
    )
}

export default InstrumentWithDetailsSection
