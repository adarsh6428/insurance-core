import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'

import { API_ENDPOINTS } from '@/constants/api'
import {
    getTodayApiFormat,
    formatApiDate,
    isDateBefore,
    isDateAfter,
} from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { decryptFromUrl } from '@/hooks/useSecureUrl'
import { queryKeys } from '@/lib/queryClient'
import {
    useConfigSettings,
    useUpdatableProperties,
} from '@/services/configService'
import { feedbackModal } from '@/store/feedbackModalStore'
import { useCurrency } from '@/store/uiPreferencesStore'
import type { Receipt, ReceiptStatus } from '@/types/financialInstruments.types'
import type { SelectedMappingEntry } from '@/types/receipt.types'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { patchReviewData } from '@/utils/dataTransformUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import {
    getReceiptById,
    updateReceipt,
} from '@modules/banking/services/financialInstrumentsService'
import {
    buildAccountAllocation,
    ACCOUNT_TYPE_TO_PURPOSE,
} from '@modules/banking/services/receiptService'

import type { ReceiptFormData } from './schema'
import type { FormData, FormErrors, ReceiptSource, PayerType } from './types'
import {
    validateSourceFields,
    validateBankDetailsFields,
    validatePaymentGatewayFields,
} from './validation'

export interface UseSaveReceiptFormProps {
    /** Display mode - page (default), modal, or review */
    mode?: 'page' | 'modal' | 'review'
    /** Target account to allocate receipt to (for Add Funds flow) */
    targetAllocation?: {
        accountType: string
        accountId: string
        accountLabel?: string
    }
    /** Source instrument for Utilise flow - prefills instrument type, account number, and payer */
    sourceInstrument?: {
        /** Instrument type: CHDP, BKGT, CRLN */
        instrumentType: 'CHDP' | 'BKGT' | 'CRLN'
        /** Account number (CD/BG/CL account no) */
        accountNo: string
        /** Optional label for display */
        accountLabel?: string
        /** Payer type derived from account holder (lowercase to match form fields) */
        payertype?: string
        /** Payer ID derived from account holder */
        payerid?: string
        /** Payer name derived from account holder */
        payername?: string
        /** Currency code */
        currencycode?: string
        /** Available balance for utilisation */
        balanceAmount?: number
    }
    /** Review data from service request inputstring (review mode) */
    reviewData?: Record<string, unknown>
    /** Save callback for review mode */
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    /** Whether save is in progress (review mode) */
    isSaving?: boolean
    /** Callback after successful save (modal mode) */
    onSuccess?: () => void
    /** Callback to cancel/close (modal mode) */
    onCancel?: () => void
}

// Function to get initial form data with current date (avoids stale date from module cache)
const getInitialFormData = (defaultCurrency: string): FormData => ({
    currencycode: defaultCurrency,
    payertype: '',
    payerid: '',
    payername: '',
    customerid: '',
    customername: '',
    effectivedate: getTodayApiFormat(),
    receivedamount: '',
    source: '',
    branchcode: '',
    intermediaryid: '',
    instrument: '',
    instrumentno: '',
    instrumentdate: '',
    accountnumber: '',
    bankname: '',
    branchname: '',
    ifsccode: '',
    micrno: '',
    pgmethod: '',
    pgmid: '',
    pgtid: '',
    eftmethod: '',
    cashdepositaccountno: '',
    bankguaranteeno: '',
    creditlineaccountno: '',
    denomination: {},
})

export const useSaveReceiptForm = (props: UseSaveReceiptFormProps = {}) => {
    const {
        mode = 'page',
        targetAllocation,
        sourceInstrument,
        reviewData,
        onSave: reviewOnSave,
        isSaving: _reviewIsSaving,
        onSuccess,
        onCancel,
    } = props
    const isModalMode = mode === 'modal'
    const isReviewMode = mode === 'review'
    const queryClient = useQueryClient()

    // Load ReceiptConfig for allowed instruments
    const { data: receiptConfig } = useConfigSettings('ReceiptConfig')

    // Compute allowed instruments for Add Funds flow based on target account's purpose
    const allowedInstrumentsForTarget = useMemo(() => {
        if (!isModalMode) return undefined

        // Utilise flow: lock to source instrument type only
        if (sourceInstrument) {
            return [sourceInstrument.instrumentType]
        }

        if (!targetAllocation) return undefined

        const allowedPurposesConfig = receiptConfig?.getValueAsJson<
            Record<string, string[]>
        >('AllowedPurposesForInstrument')
        if (!allowedPurposesConfig) return undefined

        const purposeCode =
            ACCOUNT_TYPE_TO_PURPOSE[targetAllocation.accountType] ||
            targetAllocation.accountType

        return Object.entries(allowedPurposesConfig)
            .filter(([, purposes]) => purposes?.includes(purposeCode))
            .map(([instrument]) => instrument)
    }, [isModalMode, sourceInstrument, targetAllocation, receiptConfig])

    const { t } = useTranslation()
    const navigate = useNavigate()
    const { id: editParam } = useParams<{ id: string }>()
    const defaultCurrency = useCurrency()

    // Edit mode detection from path param: /banking/receipts/edit/:id
    const [editReceiptId, setEditReceiptId] = useState<string | null>(null)
    const [isEditMode, setIsEditMode] = useState(false)
    const [initialLoading, setInitialLoading] = useState(false)
    const [receiptStatus, setReceiptStatus] = useState<
        ReceiptStatus | undefined
    >(undefined)
    const [receiptInstrument, setReceiptInstrument] = useState<
        string | undefined
    >(undefined)
    const [receiptAddedDate, setReceiptAddedDate] = useState<string | null>(
        null
    )

    // Get updatable properties config for edit mode only
    const {
        isFieldEditable: checkFieldEditable,
        hasEditableFields,
        isLoading: loadingEditableConfig,
    } = useUpdatableProperties(
        'Receipt',
        {
            instrument: receiptInstrument,
            status: receiptStatus,
        },
        { enabled: isEditMode }
    )

    // Field editability check - in create mode all fields are editable, in edit mode use config
    // Payer fields are locked when sourceInstrument is provided (Utilise flow)
    const isFieldEditable = useCallback(
        (fieldKey: string): boolean => {
            if (
                sourceInstrument &&
                (fieldKey === 'payerdetails.payertype' ||
                    fieldKey === 'payerdetails.payerid' ||
                    fieldKey === 'payerdetails.payername')
            ) {
                return false
            }
            if (!isEditMode) return true
            return checkFieldEditable(fieldKey)
        },
        [isEditMode, checkFieldEditable, sourceInstrument]
    )

    // =====================================================================
    // Date Validation Config
    // =====================================================================

    const futureDaysConfig = useMemo(() => {
        return (
            receiptConfig?.getValueAsJson<Record<string, number>>(
                'AllowFutureDatedReceiptDays_SaveReceipt'
            ) || {}
        )
    }, [receiptConfig])

    const backdateDaysConfig = useMemo(() => {
        return (
            receiptConfig?.getValueAsJson<Record<string, number>>(
                'AllowBackdatedReceiptDays_SaveReceipt'
            ) || {}
        )
    }, [receiptConfig])

    const instrumentDateBeforeConfig = useMemo(() => {
        return (
            receiptConfig?.getValueAsJson<
                Record<string, { propertykey: string; days: number }>
            >('MaxInstrumentDateDaysBeforeEffectiveDate') || {}
        )
    }, [receiptConfig])

    const instrumentDateAfterConfig = useMemo(() => {
        return (
            receiptConfig?.getValueAsJson<
                Record<string, { propertykey: string; days: number }>
            >('MaxInstrumentDateDaysAfterEffectiveDate') || {}
        )
    }, [receiptConfig])

    const maxDecimalPlaces = useMemo(() => {
        const value = receiptConfig?.getValue('MaxDecimalPlacesForAmount')
        return value ? parseInt(value, 10) : 2
    }, [receiptConfig])

    // Validation function - needs access to config values
    const createValidate = useCallback(
        (
            effectiveDateRange: {
                min: string
                max: string
                futureDays: number
                backdateDays: number
            },
            instrumentDateRange: {
                min: string
                max: string
                beforeDays: number
                afterDays: number
            } | null,
            maxDecimals: number,
            needsPaperInstrumentFields: boolean,
            needsNeftFields: boolean,
            needsEftpFields: boolean,
            needsGatewayFields: boolean,
            needsCDFields: boolean,
            isMappingMandatory: boolean,
            selectedMappings: SelectedMappingEntry[],
            mappingValidation: { isValid: boolean; error?: string }
        ) =>
            (formData: FormData): FormErrors => {
                const errors: FormErrors = {}

                if (!formData.payerid.trim()) {
                    errors.payerid = t(
                        'validation.required',
                        'This field is required'
                    )
                }
                if (!formData.payername.trim()) {
                    errors.payername = t(
                        'validation.required',
                        'This field is required'
                    )
                }
                if (!formData.receivedamount.trim()) {
                    errors.receivedamount = t(
                        'validation.required',
                        'This field is required'
                    )
                } else if (
                    isNaN(parseFloat(formData.receivedamount)) ||
                    parseFloat(formData.receivedamount) <= 0
                ) {
                    errors.receivedamount = t(
                        'validation.invalidAmount',
                        'Please enter a valid amount'
                    )
                }

                if (!formData.effectivedate) {
                    errors.effectivedate = t(
                        'validation.required',
                        'This field is required'
                    )
                } else {
                    if (
                        isDateBefore(
                            formData.effectivedate,
                            effectiveDateRange.min
                        )
                    ) {
                        const daysBack = effectiveDateRange.backdateDays
                        errors.effectivedate =
                            daysBack > 0
                                ? t(
                                      'validation.dateTooPast',
                                      'Date cannot be more than {{days}} days in the past',
                                      { days: daysBack }
                                  )
                                : t(
                                      'validation.noBackdating',
                                      'Backdating is not allowed for this instrument'
                                  )
                    } else if (
                        isDateAfter(
                            formData.effectivedate,
                            effectiveDateRange.max
                        )
                    ) {
                        const daysFuture = effectiveDateRange.futureDays
                        errors.effectivedate =
                            daysFuture > 0
                                ? t(
                                      'validation.dateTooFuture',
                                      'Date cannot be more than {{days}} days in the future',
                                      { days: daysFuture }
                                  )
                                : t(
                                      'validation.noFutureDating',
                                      'Future dating is not allowed for this instrument'
                                  )
                    }
                }

                // Validate amount decimal places
                if (formData.receivedamount && !errors.receivedamount) {
                    const amount = formData.receivedamount
                    const decimalIndex = amount.indexOf('.')
                    if (decimalIndex !== -1) {
                        const decimals = amount.length - decimalIndex - 1
                        if (decimals > maxDecimals) {
                            errors.receivedamount = t(
                                'validation.maxDecimals',
                                'Maximum {{places}} decimal places allowed',
                                { places: maxDecimals }
                            )
                        }
                    }
                }

                // Source validation (overridable by client)
                Object.assign(
                    errors,
                    validateSourceFields({ formData, errors, t })
                )

                // Bank details validation (overridable by client)
                Object.assign(
                    errors,
                    validateBankDetailsFields({
                        formData,
                        errors,
                        t,
                        needsPaperInstrumentFields,
                        needsEftpFields,
                        instrumentDateRange,
                        isDateBefore,
                        isDateAfter,
                    })
                )

                // Payment gateway validation (overridable by client)
                Object.assign(
                    errors,
                    validatePaymentGatewayFields({
                        formData,
                        errors,
                        t,
                        needsGatewayFields,
                    })
                )

                if (needsNeftFields && !formData.instrumentno.trim()) {
                    errors.instrumentno = t(
                        'validation.required',
                        'UTR number is required'
                    )
                }

                if (needsGatewayFields && !formData.instrumentno.trim()) {
                    errors.instrumentno = t(
                        'validation.required',
                        'Transaction ID is required'
                    )
                } else if (
                    needsGatewayFields &&
                    formData.instrumentno.trim().length > 50
                ) {
                    errors.instrumentno = t(
                        'validation.maxLength',
                        'Transaction ID must not exceed 50 characters',
                        { max: 50 }
                    )
                }

                if (needsCDFields) {
                    if (
                        formData.instrument === 'BKGT' &&
                        !formData.bankguaranteeno.trim()
                    ) {
                        errors.bankguaranteeno = t(
                            'validation.required',
                            'Account number is required'
                        )
                    } else if (
                        formData.instrument === 'CRLN' &&
                        !formData.creditlineaccountno.trim()
                    ) {
                        errors.creditlineaccountno = t(
                            'validation.required',
                            'Account number is required'
                        )
                    } else if (
                        formData.instrument === 'CHDP' &&
                        !formData.cashdepositaccountno.trim()
                    ) {
                        errors.cashdepositaccountno = t(
                            'validation.required',
                            'Account number is required'
                        )
                    }
                }

                // Validate mapping for mandatory instruments
                if (isMappingMandatory && selectedMappings.length === 0) {
                    errors.mapping = t(
                        'receipts.mappingRequired',
                        'Mapping is required for this instrument type'
                    )
                }

                // Check mapping validation from embedded section
                if (!mappingValidation.isValid && mappingValidation.error) {
                    errors.mapping = mappingValidation.error
                }

                return errors
            },
        [t]
    )

    // ============ REACT HOOK FORM ============
    // No zodResolver — validation uses runtime config + overridable registry (see validation.ts)
    const form = useForm<ReceiptFormData>({
        defaultValues: getInitialFormData(defaultCurrency),
        mode: 'onSubmit',
    })

    const [submitting, setSubmitting] = useState(false)

    // Watch all form values for legacy prop-based components
    const formData = form.watch()

    // Derive flat errors map for legacy components
    const errors: FormErrors = useMemo(() => {
        const result: FormErrors = {}
        for (const [key, err] of Object.entries(form.formState.errors)) {
            if (err && typeof err === 'object' && 'message' in err) {
                result[key] = err.message as string
            }
        }
        return result
    }, [form.formState.errors])

    // Convenience aliases matching old useFormHandler API
    const updateFieldBase = useCallback(
        (field: keyof FormData | string, value: unknown) => {
            form.setValue(field as keyof ReceiptFormData, value as never)
        },
        [form]
    )

    const updateFields = useCallback(
        (updates: Partial<FormData>) => {
            for (const [key, value] of Object.entries(updates)) {
                form.setValue(key as keyof ReceiptFormData, value as never)
            }
        },
        [form]
    )

    const resetWith = useCallback(
        (data: FormData) => {
            form.reset(data as unknown as ReceiptFormData)
        },
        [form]
    )

    const setValidationErrors = useCallback(
        (newErrors: FormErrors) => {
            // Clear all existing errors first
            form.clearErrors()
            // Set each error from manual validation
            for (const [key, message] of Object.entries(newErrors)) {
                if (message) {
                    form.setError(key as keyof ReceiptFormData, {
                        type: 'manual',
                        message,
                    })
                }
            }
        },
        [form]
    )

    // =====================================================================
    // Embedded Mapping State (replaces modal flow)
    // =====================================================================

    const [selectedMappings, setSelectedMappings] = useState<
        SelectedMappingEntry[]
    >([])
    // Stable ref for initial mappings from reviewData — survives onAllocationsChange clearing selectedMappings
    const reviewInitialMappingsRef = useRef<SelectedMappingEntry[]>([])
    const reviewInitialPurposeRef = useRef<string | null>(null)
    const [selectedPurpose, setSelectedPurpose] = useState<string | null>(null)
    const [mappingValidation, setMappingValidation] = useState<{
        isValid: boolean
        error?: string
    }>({ isValid: true })

    const handleAllocationsChange = useCallback(
        (entries: SelectedMappingEntry[]) => {
            setSelectedMappings(entries)
        },
        []
    )

    const handlePurposeChange = useCallback((purpose: string | null) => {
        setSelectedPurpose(purpose)
    }, [])

    const handleMappingValidationChange = useCallback(
        (isValid: boolean, error?: string) => {
            setMappingValidation({ isValid, error })
        },
        []
    )

    // Derived states
    const needsCashFields = formData.instrument === 'CASH'
    const needsPaperInstrumentFields = ['CHEQ', 'DD'].includes(
        formData.instrument
    )
    const needsDDFields = formData.instrument === 'DD'
    const needsNeftFields = formData.instrument === 'NEFT'
    const needsEftpFields = formData.instrument === 'EFTP'
    const needsGatewayFields = formData.instrument === 'PYGT'
    const needsCDFields = ['CHDP', 'BKGT', 'CRLN'].includes(formData.instrument)
    // Mapping is mandatory for CHDP/BKGT/CRLN except in Add Funds flow where it's auto-allocated to target account
    const isMappingMandatory =
        ['CHDP', 'BKGT', 'CRLN'].includes(formData.instrument) &&
        !(isModalMode && targetAllocation)

    const allowMultiplePurposes = useMemo(() => {
        const value = receiptConfig?.getValue(
            'AllowMultiplePurposesForNonOrphanReceipt'
        )
        return value?.toLowerCase() === 'true'
    }, [receiptConfig])

    const mappingProgress = useMemo(() => {
        const total = parseFloat(formData.receivedamount) || 0
        const allocated = selectedMappings.reduce(
            (sum, m) => sum + (m.amount || 0),
            0
        )
        const remaining = total - allocated
        return { total, allocated, remaining }
    }, [formData.receivedamount, selectedMappings])

    // Calculate allowed date range for effective date based on instrument
    const effectiveDateRange = useMemo(() => {
        const referenceDate =
            isEditMode && receiptAddedDate
                ? new Date(receiptAddedDate)
                : new Date()
        referenceDate.setHours(0, 0, 0, 0)

        const instrument = formData.instrument
        const futureDays = instrument ? (futureDaysConfig[instrument] ?? 0) : 0
        const backdateDays = instrument
            ? (backdateDaysConfig[instrument] ?? 0)
            : 0

        const minDate = new Date(referenceDate)
        minDate.setDate(minDate.getDate() - backdateDays)

        const maxDate = new Date(referenceDate)
        maxDate.setDate(maxDate.getDate() + futureDays)

        return {
            min: formatApiDate(minDate),
            max: formatApiDate(maxDate),
            futureDays,
            backdateDays,
        }
    }, [
        formData.instrument,
        futureDaysConfig,
        backdateDaysConfig,
        isEditMode,
        receiptAddedDate,
    ])

    const getInstrumentDateRange = useCallback(
        (instrument: string) => {
            const beforeConfig = instrumentDateBeforeConfig[instrument]
            const afterConfig = instrumentDateAfterConfig[instrument]

            if (!beforeConfig && !afterConfig) return null

            const effectiveDate = formData.effectivedate
                ? new Date(formData.effectivedate)
                : new Date()
            effectiveDate.setHours(0, 0, 0, 0)

            const minDate = new Date(effectiveDate)
            if (beforeConfig) {
                minDate.setDate(minDate.getDate() - beforeConfig.days)
            }

            const maxDate = new Date(effectiveDate)
            if (afterConfig) {
                maxDate.setDate(maxDate.getDate() + afterConfig.days)
            }

            return {
                min: formatApiDate(minDate),
                max: formatApiDate(maxDate),
                beforeDays: beforeConfig?.days ?? 0,
                afterDays: afterConfig?.days ?? 0,
            }
        },
        [
            formData.effectivedate,
            instrumentDateBeforeConfig,
            instrumentDateAfterConfig,
        ]
    )

    // Dynamic instrument date range based on current instrument
    const instrumentDateRange = useMemo(() => {
        // Each instrument uses its own config
        if (['CHEQ', 'DD', 'EFTP', 'NEFT'].includes(formData.instrument)) {
            return getInstrumentDateRange(formData.instrument)
        }
        return null
    }, [formData.instrument, getInstrumentDateRange])

    // Wrapper for updateField with instrument change handling
    const updateField = useCallback(
        (field: keyof FormData, value: string) => {
            if (field === 'instrument') {
                // Clear denomination when changing from CASH to another instrument
                if (formData.instrument === 'CASH' && value !== 'CASH') {
                    updateFields({
                        [field]: value,
                        denomination: {},
                        instrumentno: '',
                        instrumentdate: '',
                        bankname: '',
                        branchname: '',
                        accountnumber: '',
                        ifsccode: '',
                        micrno: '',
                        pgmethod: '',
                        pgmid: '',
                        pgtid: '',
                        eftmethod: '',
                        cashdepositaccountno: '',
                        bankguaranteeno: '',
                        creditlineaccountno: '',
                    } as Partial<FormData>)
                    return
                }
                // Clear instrument-specific fields when changing instrument
                if (formData.instrument !== value) {
                    updateFields({
                        [field]: value,
                        instrumentno: '',
                        instrumentdate: '',
                        bankname: '',
                        branchname: '',
                        accountnumber: '',
                        ifsccode: '',
                        micrno: '',
                        pgmethod: '',
                        pgmid: '',
                        pgtid: '',
                        eftmethod: '',
                        cashdepositaccountno: '',
                        bankguaranteeno: '',
                        creditlineaccountno: '',
                    } as Partial<FormData>)
                    return
                }
            }

            // Reset payer details and mappings when payer type changes
            if (field === 'payertype' && value !== formData.payertype) {
                updateFields({
                    payertype: value,
                    payerid: '',
                    payername: '',
                    customerid: '',
                    customername: '',
                } as Partial<FormData>)
                setSelectedMappings([])
                setSelectedPurpose(null)
                return
            }

            updateFieldBase(field, value as FormData[keyof FormData])

            if (field === 'payerid' || field === 'payertype') {
                setSelectedMappings([])
                setSelectedPurpose(null)
            }
        },
        [formData.instrument, formData.payertype, updateFieldBase, updateFields]
    )

    // Validate form with current config values
    const validateForm = useCallback((): boolean => {
        const validate = createValidate(
            effectiveDateRange,
            instrumentDateRange,
            maxDecimalPlaces,
            needsPaperInstrumentFields,
            needsNeftFields,
            needsEftpFields,
            needsGatewayFields,
            needsCDFields,
            isMappingMandatory,
            selectedMappings,
            mappingValidation
        )
        const newErrors = validate(formData as unknown as FormData)

        // Set all errors (handles debug logging centrally)
        setValidationErrors(newErrors)

        return Object.keys(newErrors).length === 0
    }, [
        createValidate,
        effectiveDateRange,
        instrumentDateRange,
        maxDecimalPlaces,
        needsPaperInstrumentFields,
        needsNeftFields,
        needsEftpFields,
        needsGatewayFields,
        needsCDFields,
        isMappingMandatory,
        selectedMappings,
        mappingValidation,
        formData,
        setValidationErrors,
    ])

    // Helper function to populate form from receipt
    const populateFormFromReceipt = useCallback(
        (receipt: Receipt) => {
            setReceiptStatus(receipt.receiptstatus)
            setReceiptInstrument(receipt.instrument)
            if (receipt.auditdetails?.addeddate) {
                setReceiptAddedDate(
                    receipt.auditdetails.addeddate.split('T')[0]
                )
            }

            resetWith({
                currencycode: receipt.currencycode ?? '',
                payertype: receipt.payerdetails?.payertype || '',
                payerid: receipt.payerdetails?.payerid || '',
                payername: receipt.payerdetails?.payername || '',
                customerid: receipt.customerdetails?.customerid || '',
                customername: receipt.customerdetails?.customername || '',
                effectivedate:
                    receipt.effectivedate?.split('T')[0] || getTodayApiFormat(),
                receivedamount: String(receipt.receivedamount || ''),
                source: (receipt.sourcedetails?.source ?? '') as ReceiptSource,
                branchcode: receipt.sourcedetails?.branchcode || '',
                intermediaryid: receipt.sourcedetails?.intermediaryid || '',
                instrument: receipt.instrument || '',
                instrumentno: receipt.instrumentdetails?.instrumentno || '',
                // Read instrument date from chequedetails, demanddraftdetails, or eftdetails based on instrument type
                instrumentdate:
                    receipt.instrumentdetails?.chequedetails?.chequedate?.split(
                        'T'
                    )[0] ||
                    receipt.instrumentdetails?.demanddraftdetails?.demanddraftdate?.split(
                        'T'
                    )[0] ||
                    receipt.instrumentdetails?.eftdetails?.transferdate?.split(
                        'T'
                    )[0] ||
                    '',
                accountnumber:
                    receipt.instrumentdetails?.chequedetails?.bankdetails
                        ?.accountnumber ||
                    receipt.instrumentdetails?.demanddraftdetails?.bankdetails
                        ?.accountnumber ||
                    '',
                bankname:
                    receipt.instrumentdetails?.chequedetails?.bankdetails
                        ?.bankname ||
                    receipt.instrumentdetails?.demanddraftdetails?.bankdetails
                        ?.bankname ||
                    receipt.instrumentdetails?.eftdetails?.bankdetails
                        ?.bankname ||
                    '',
                branchname:
                    receipt.instrumentdetails?.chequedetails?.bankdetails
                        ?.branchname ||
                    receipt.instrumentdetails?.demanddraftdetails?.bankdetails
                        ?.branchname ||
                    '',
                ifsccode:
                    receipt.instrumentdetails?.chequedetails?.bankdetails
                        ?.ifsccode ||
                    receipt.instrumentdetails?.demanddraftdetails?.bankdetails
                        ?.ifsccode ||
                    '',
                micrno:
                    receipt.instrumentdetails?.chequedetails?.bankdetails
                        ?.micrno ||
                    receipt.instrumentdetails?.demanddraftdetails?.bankdetails
                        ?.micrno ||
                    '',
                pgmethod:
                    receipt.instrumentdetails?.paymentgatewaydetails
                        ?.pygtmethod ||
                    receipt.instrumentdetails?.paymentgatewaydetails?.method ||
                    '',
                pgmid:
                    receipt.instrumentdetails?.paymentgatewaydetails?.mid || '',
                pgtid:
                    receipt.instrumentdetails?.paymentgatewaydetails?.tid || '',
                eftmethod:
                    receipt.instrumentdetails?.eftdetails?.eftmethod || '',
                cashdepositaccountno:
                    receipt.instrumentdetails?.cashdepositdetails
                        ?.cashdepositaccountno || '',
                bankguaranteeno:
                    receipt.instrumentdetails?.bankguaranteedetails
                        ?.bankguaranteeno || '',
                creditlineaccountno:
                    receipt.instrumentdetails?.creditlinedetails
                        ?.creditlineaccountno || '',
                denomination: (receipt.instrumentdetails?.cashdetails
                    ?.denomination || {}) as Record<string, number>,
            })
        },
        [resetWith]
    )

    // Populate form from reviewData in review mode
    // inputstring payload has nested structure: payerdetails, sourcedetails, instrumentdetails
    // Note: nested fields may be JSON strings or already-parsed objects
    useEffect(() => {
        if (!isReviewMode || !reviewData) return

        // Safe parse: handles both JSON strings and already-parsed objects
        const safeParse = (val: unknown): Record<string, unknown> => {
            if (!val) return {}
            if (typeof val === 'string') {
                try {
                    return JSON.parse(val)
                } catch {
                    return {}
                }
            }
            if (typeof val === 'object') return val as Record<string, unknown>
            return {}
        }

        const payer = safeParse(reviewData.payerdetails)
        const customer = safeParse(reviewData.customerdetails)
        const source = safeParse(reviewData.sourcedetails)
        const instrDetails = safeParse(reviewData.instrumentdetails)
        const instrument = String(
            reviewData.instrument ?? ''
        ) as FormData['instrument']

        // Extract bank/instrument details from nested instrument sub-objects
        const chequeDetails = safeParse(instrDetails.chequedetails)
        const ddDetails = safeParse(instrDetails.demanddraftdetails)
        const eftDetails = safeParse(instrDetails.eftdetails)
        const pgDetails = safeParse(instrDetails.paymentgatewaydetails)
        const cashDetails = safeParse(instrDetails.cashdetails)
        const bgDetails = safeParse(instrDetails.bankguaranteedetails)
        const clDetails = safeParse(instrDetails.creditlinedetails)
        const cdDetails = safeParse(instrDetails.cashdepositdetails)

        // Bank details can be inside cheque, DD, or EFT
        const bankDetails = safeParse(
            chequeDetails.bankdetails ??
                ddDetails.bankdetails ??
                eftDetails.bankdetails
        )

        // Instrument date from cheque/DD/EFT
        const instrDate = String(
            chequeDetails.chequedate ??
                ddDetails.demanddraftdate ??
                eftDetails.transferdate ??
                ''
        )

        // CD account number from BG/CL/CD sub-objects
        const cdAccountNo = String(
            bgDetails.bankguaranteeno ??
                clDetails.creditlineaccountno ??
                cdDetails.cashdepositaccountno ??
                ''
        )

        resetWith({
            ...getInitialFormData(defaultCurrency),
            currencycode: String(reviewData.currencycode ?? defaultCurrency),
            payertype: String(payer.payertype ?? '') as FormData['payertype'],
            payerid: String(payer.payerid ?? ''),
            payername: String(payer.payername ?? ''),
            customerid: String(customer.customerid ?? ''),
            customername: String(customer.customername ?? ''),
            effectivedate:
                String(reviewData.effectivedate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            receivedamount: String(reviewData.receivedamount ?? ''),
            source: String(source.source ?? '') as ReceiptSource,
            branchcode: String(source.branchcode ?? ''),
            intermediaryid: String(source.intermediaryid ?? ''),
            instrument,
            instrumentno: String(instrDetails.instrumentno ?? ''),
            instrumentdate: instrDate.split('T')[0],
            accountnumber: String(bankDetails.accountnumber ?? ''),
            bankname: String(bankDetails.bankname ?? ''),
            branchname: String(bankDetails.branchname ?? ''),
            ifsccode: String(bankDetails.ifsccode ?? ''),
            micrno: String(bankDetails.micrno ?? ''),
            pgmethod: String(pgDetails.pygtmethod ?? pgDetails.method ?? ''),
            pgmid: String(pgDetails.mid ?? ''),
            pgtid: String(pgDetails.tid ?? ''),
            cashdepositaccountno: cdAccountNo,
            denomination:
                (cashDetails.denomination as Record<string, number>) || {},
        })

        // Parse receipts (mapping allocations) from reviewData and load into selectedMappings
        // receipts may be a JSON string (from backend inputstring) or an already-parsed array
        const rawReceipts = reviewData.receipts
        let receiptsArr: Array<Record<string, unknown>> = []
        if (Array.isArray(rawReceipts)) {
            receiptsArr = rawReceipts as Array<Record<string, unknown>>
        } else if (typeof rawReceipts === 'string' && rawReceipts.trim()) {
            try {
                const parsed = JSON.parse(rawReceipts)
                if (Array.isArray(parsed)) receiptsArr = parsed
            } catch {
                /* ignore */
            }
        }

        if (receiptsArr.length > 0) {
            const mappings: SelectedMappingEntry[] = receiptsArr.map((r) => {
                // referenceid may be a JSON string or an object
                let refId: string | Record<string, string> = {}
                if (r.referenceid) {
                    if (typeof r.referenceid === 'string') {
                        try {
                            refId = JSON.parse(r.referenceid)
                        } catch {
                            refId = r.referenceid as string
                        }
                    } else {
                        refId = r.referenceid as Record<string, string>
                    }
                }
                return {
                    referenceid: refId,
                    amount:
                        typeof r.amount === 'number'
                            ? r.amount
                            : parseFloat(String(r.amount ?? '0')) || 0,
                    purpose: String(r.purpose ?? ''),
                    premiumtype: r.premiumtype
                        ? String(r.premiumtype)
                        : undefined,
                    currencycode: r.currencycode
                        ? String(r.currencycode)
                        : undefined,
                    customerdetails: r.customerdetails
                        ? (r.customerdetails as { customerid?: string })
                        : undefined,
                }
            })
            setSelectedMappings(mappings)
            // Store in stable ref so ReceiptMappingSection can use it as initialMappings
            // (onAllocationsChange may clear selectedMappings before dueReferences loads)
            reviewInitialMappingsRef.current = mappings

            // Set selected purpose from first mapping entry
            const firstPurpose = mappings[0]?.purpose
            if (firstPurpose) {
                setSelectedPurpose(firstPurpose)
                reviewInitialPurposeRef.current = firstPurpose
            }
        }
    }, [isReviewMode, reviewData, resetWith, defaultCurrency])

    // Decrypt edit param and load existing receipt (skip in modal/review mode - always creates new)
    useEffect(() => {
        const loadExistingReceipt = async () => {
            if (!editParam || isModalMode || isReviewMode) return

            setInitialLoading(true)
            try {
                const decrypted = await decryptFromUrl(editParam)
                if (!decrypted) {
                    toast.error(
                        t('common.invalidLink', 'Invalid or expired link')
                    )
                    navigate('/banking/receipts')
                    return
                }

                const receiptId = String(decrypted)
                setEditReceiptId(receiptId)
                setIsEditMode(true)

                const receipt = await getReceiptById(receiptId, {
                    RECEIPTDETAILS: {},
                    INSTRUMENTDETAILS: {},
                    PAYERDETAILS: {},
                    CUSTOMERDETAILS: {},
                    SOURCEDETAILS: {},
                    RECEIPTMAPPING: {},
                    AUDITDETAILS: {},
                })

                if (!receipt) {
                    toast.error(t('common.notFound', 'Receipt not found'))
                    navigate('/banking/receipts')
                    return
                }

                populateFormFromReceipt(receipt)

                if (
                    receipt.receiptmappings &&
                    receipt.receiptmappings.length > 0
                ) {
                    const mappings = receipt.receiptmappings.map((m) => ({
                        referenceid:
                            typeof m.referenceid === 'string'
                                ? JSON.parse(m.referenceid)
                                : m.referenceid,
                        amount: m.allotedamount,
                        purpose: m.purpose,
                        currencycode: m.currencycode,
                    }))
                    setSelectedMappings(mappings)
                }
            } catch (error) {
                logger.error(
                    'useSaveReceiptForm',
                    'Failed to load receipt for editing:',
                    error
                )
                toast.error(t('common.loadError', 'Failed to load receipt'))
                navigate('/banking/receipts')
            } finally {
                setInitialLoading(false)
            }
        }

        loadExistingReceipt()
    }, [editParam, navigate, t, isModalMode, populateFormFromReceipt])

    // Prefill form when sourceInstrument is provided (Utilise flow from CD/BG/CL)
    // Only apply once - parent may pass inline object that creates new reference on every render
    const sourceInstrumentApplied = useRef(false)
    useEffect(() => {
        if (!sourceInstrument || sourceInstrumentApplied.current) return
        sourceInstrumentApplied.current = true

        updateFields({
            instrument: sourceInstrument.instrumentType,
            cashdepositaccountno:
                sourceInstrument.instrumentType === 'CHDP'
                    ? sourceInstrument.accountNo
                    : '',
            bankguaranteeno:
                sourceInstrument.instrumentType === 'BKGT'
                    ? sourceInstrument.accountNo
                    : '',
            creditlineaccountno:
                sourceInstrument.instrumentType === 'CRLN'
                    ? sourceInstrument.accountNo
                    : '',
            payertype: (sourceInstrument.payertype ||
                formData.payertype) as FormData['payertype'],
            payerid: sourceInstrument.payerid || formData.payerid,
            payername: sourceInstrument.payername || formData.payername,
            currencycode:
                sourceInstrument.currencycode || formData.currencycode,
        })
    }, [sourceInstrument])

    // Update denomination count
    const updateDenomination = useCallback(
        (denomination: string, count: number) => {
            updateFields({
                denomination: {
                    ...formData.denomination,
                    [denomination]: count,
                },
            } as Partial<FormData>)
        },
        [formData.denomination, updateFields]
    )

    // Remove denomination entirely
    const removeDenomination = useCallback(
        (denomination: string) => {
            const { [denomination]: _, ...rest } = formData.denomination
            updateFields({ denomination: rest } as Partial<FormData>)
        },
        [formData.denomination, updateFields]
    )

    // Calculate denomination total
    const denominationTotal = useMemo(() => {
        return Object.entries(formData.denomination).reduce(
            (total, [denom, count]) => total + parseFloat(denom) * count,
            0
        )
    }, [formData.denomination])

    // API receipt entry type
    type ApiReceiptEntry = {
        referenceid: Record<string, string>
        amount: number
        purpose: string
        premiumtype?: string
        customerdetails?: { customerid: string }
    }

    // Build receipts array for API
    const buildReceiptsArray = useCallback(
        (
            selectedAllocations: SelectedMappingEntry[] = []
        ): ApiReceiptEntry[] => {
            const receipts: ApiReceiptEntry[] = []

            if (isModalMode && targetAllocation) {
                const allocation = buildAccountAllocation(
                    targetAllocation.accountType,
                    targetAllocation.accountId,
                    parseFloat(formData.receivedamount) || 0
                )
                receipts.push(allocation)
            }

            selectedAllocations.forEach((alloc) => {
                const referenceid: Record<string, string> =
                    typeof alloc.referenceid === 'string'
                        ? { referenceid: alloc.referenceid }
                        : alloc.referenceid

                receipts.push({
                    referenceid,
                    amount: alloc.amount,
                    purpose: alloc.purpose,
                    premiumtype: 'BASE',
                    customerdetails: alloc.customerdetails?.customerid
                        ? { customerid: alloc.customerdetails.customerid }
                        : undefined,
                })
            })

            return receipts
        },
        [isModalMode, targetAllocation, formData.receivedamount]
    )

    // Execute actual save
    const executeSave = useCallback(async () => {
        setSubmitting(true)

        try {
            const sourcedetails: {
                source: ReceiptSource
                branchcode: string
                intermediaryid: string
            } = {
                source: formData.source as ReceiptSource,
                branchcode: formData.branchcode,
                intermediaryid: formData.intermediaryid,
            }

            const instrumentdetails: Record<string, unknown> = {}

            if (formData.instrumentno) {
                instrumentdetails.instrumentno = formData.instrumentno
            }

            if (needsPaperInstrumentFields) {
                const bankdetails = {
                    accountnumber: formData.accountnumber || undefined,
                    bankname: formData.bankname,
                    branchname: formData.branchname || undefined,
                    ifsccode: formData.ifsccode || undefined,
                    micrno: formData.micrno || undefined,
                }
                // Use correct key and date field based on instrument type
                if (formData.instrument === 'DD') {
                    instrumentdetails.demanddraftdetails = {
                        ...(formData.instrumentdate
                            ? { demanddraftdate: formData.instrumentdate }
                            : {}),
                        bankdetails,
                    }
                } else {
                    instrumentdetails.chequedetails = {
                        ...(formData.instrumentdate
                            ? { chequedate: formData.instrumentdate }
                            : {}),
                        bankdetails,
                    }
                }
            }

            if (needsGatewayFields) {
                instrumentdetails.paymentgatewaydetails = {
                    pygtmethod: formData.pgmethod || undefined,
                    mid: formData.pgmid || undefined,
                    tid: formData.pgtid || undefined,
                }
            }

            if (needsEftpFields) {
                instrumentdetails.eftdetails = {
                    eftmethod: formData.eftmethod || undefined,
                    ...(formData.instrumentdate
                        ? { transferdate: formData.instrumentdate }
                        : {}),
                    bankdetails: {
                        bankname: formData.bankname,
                    },
                }
            }

            if (formData.instrument === 'CASH') {
                const hasNonZeroDenomination = Object.values(
                    formData.denomination
                ).some((count) => count > 0)
                instrumentdetails.cashdetails = {
                    ...(hasNonZeroDenomination && {
                        denomination: formData.denomination,
                    }),
                }
            }

            if (needsCDFields) {
                if (formData.instrument === 'BKGT') {
                    instrumentdetails.bankguaranteedetails = {
                        bankguaranteeno: formData.bankguaranteeno,
                    }
                } else if (formData.instrument === 'CRLN') {
                    instrumentdetails.creditlinedetails = {
                        creditlineaccountno: formData.creditlineaccountno,
                    }
                } else {
                    instrumentdetails.cashdepositdetails = {
                        cashdepositaccountno: formData.cashdepositaccountno,
                    }
                }
            }

            const payload = {
                companycode: getSelectedConfig().companycode,
                effectivedate: formData.effectivedate,
                receivedamount: parseFloat(formData.receivedamount),
                instrument: formData.instrument as FormData['instrument'],
                currencycode: formData.currencycode,
                customerdetails: formData.customerid
                    ? {
                          customerid: formData.customerid,
                          customername: formData.customername,
                      }
                    : {},
                payerdetails: {
                    payerid: formData.payerid,
                    payername: formData.payername,
                    payertype: formData.payertype as unknown as PayerType,
                },
                instrumentdetails:
                    Object.keys(instrumentdetails).length > 0
                        ? instrumentdetails
                        : undefined,
                sourcedetails,
                receipts: buildReceiptsArray(selectedMappings),
                param: {},
            }

            let data
            if (isEditMode && editReceiptId) {
                data = await updateReceipt(editReceiptId, payload)
                await queryClient.resetQueries({
                    queryKey: queryKeys.receipts.all,
                })
                feedbackModal.success({
                    title: t('receipts.receiptUpdated', 'Receipt Updated'),
                    message: t(
                        'receipts.receiptUpdatedDesc',
                        'Receipt has been updated successfully.'
                    ),
                    entityId: data?.receiptid || editReceiptId,
                    entityLabel: t('receipts.receiptId', 'Receipt ID'),
                    primaryAction: {
                        label: t('receipts.viewReceipt', 'View Receipt'),
                        path: '/banking/receipts',
                        useEntityId: true,
                    },
                    secondaryAction: isModalMode
                        ? { label: t('common.close', 'Close'), path: '' }
                        : {
                              label: t('common.backToList', 'Back to List'),
                              path: '/banking/receipts',
                          },
                    ...(isModalMode && { onClose: () => onSuccess?.() }),
                })
            } else {
                const response = await apiClient.post(
                    API_ENDPOINTS.RECEIPTS.SAVE,
                    payload,
                    {
                        suppressToast: true,
                    }
                )
                data = response.data?.response || response.data
                await queryClient.resetQueries({
                    queryKey: queryKeys.receipts.all,
                })
                feedbackModal.success({
                    title: t('receipts.receiptCreated', 'Receipt Created'),
                    message: t(
                        'receipts.receiptCreatedDesc',
                        'Receipt has been created successfully.'
                    ),
                    entityId: data?.receiptid,
                    entityLabel: t('receipts.receiptId', 'Receipt ID'),
                    primaryAction: {
                        label: t('receipts.viewReceipt', 'View Receipt'),
                        path: '/banking/receipts',
                        useEntityId: true,
                    },
                    secondaryAction: isModalMode
                        ? { label: t('common.close', 'Close'), path: '' }
                        : {
                              label: t('common.backToList', 'Back to List'),
                              path: '/banking/receipts',
                          },
                    ...(isModalMode && { onClose: () => onSuccess?.() }),
                })
            }
        } catch (err: unknown) {
            logger.error('useSaveReceiptForm', 'Failed to save receipt:', err)
            feedbackModal.apiError(err, {
                title: t('receipts.saveFailed', 'Failed to Save Receipt'),
                message: t(
                    'receipts.saveFailedDesc',
                    'An error occurred while saving the receipt.'
                ),
                onRetry: () => executeSave(),
            })
        } finally {
            setSubmitting(false)
        }
    }, [
        formData,
        t,
        needsPaperInstrumentFields,
        needsEftpFields,
        needsGatewayFields,
        needsCDFields,
        isEditMode,
        editReceiptId,
        isModalMode,
        onSuccess,
        buildReceiptsArray,
        selectedMappings,
        setSubmitting,
        queryClient,
    ])

    // Handle form submit
    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault()

            // In review mode, call the review onSave callback with current form data
            if (isReviewMode && reviewOnSave) {
                const patched = patchReviewData(
                    reviewData!,
                    formData as unknown as Record<string, unknown>,
                    undefined, // keyMap
                    {
                        // sourcedetails container: branchcode, intermediaryid don't share "source" prefix
                        branchcode: 'sourcedetails',
                        intermediaryid: 'sourcedetails',
                        // payerdetails container: payerid/payername/payertype match prefix, but be explicit
                        payerid: 'payerdetails',
                        payername: 'payerdetails',
                        payertype: 'payerdetails',
                        // customerdetails container
                        customerid: 'customerdetails',
                        customername: 'customerdetails',
                    }
                )

                // Fix renamed fields that patchReviewData can't resolve by key name alone:
                // instrumentdate → chequedate/demanddraftdate/transferdate (instrument-specific)
                // pgmethod → pygtmethod, pgmid → mid, pgtid → tid (payment gateway)
                // cashdepositaccountno → bankguaranteeno/creditlineaccountno (instrument-specific)
                // Recursively find and patch a key in a nested object.
                // Also handles JSON-string values (parses, patches, re-stringifies).
                const patchNested = (
                    obj: unknown,
                    key: string,
                    value: unknown
                ): boolean => {
                    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                        const o = obj as Record<string, unknown>
                        if (key in o) {
                            o[key] = value
                            return true
                        }
                        for (const k of Object.keys(o)) {
                            const v = o[k]
                            // If the value is a JSON string representing an object, parse → patch → re-stringify
                            if (typeof v === 'string') {
                                try {
                                    const parsed = JSON.parse(v)
                                    if (
                                        parsed &&
                                        typeof parsed === 'object' &&
                                        !Array.isArray(parsed)
                                    ) {
                                        if (patchNested(parsed, key, value)) {
                                            o[k] = JSON.stringify(parsed)
                                            return true
                                        }
                                    }
                                } catch {
                                    /* not JSON, skip */
                                }
                            } else if (patchNested(v, key, value)) {
                                return true
                            }
                        }
                    }
                    return false
                }

                // Patch instrument date into the correct nested field
                if (formData.instrumentdate) {
                    const instrument = formData.instrument
                    if (instrument === 'DD')
                        patchNested(
                            patched,
                            'demanddraftdate',
                            formData.instrumentdate
                        )
                    else if (instrument === 'EFTP')
                        patchNested(
                            patched,
                            'transferdate',
                            formData.instrumentdate
                        )
                    else
                        patchNested(
                            patched,
                            'chequedate',
                            formData.instrumentdate
                        )
                }

                // Patch payment gateway fields (try both pygtmethod and method keys since backend uses either)
                if (
                    !patchNested(patched, 'pygtmethod', formData.pgmethod || '')
                ) {
                    patchNested(patched, 'method', formData.pgmethod || '')
                }
                patchNested(patched, 'mid', formData.pgmid || '')
                patchNested(patched, 'tid', formData.pgtid || '')

                // Patch CD/BG/CL account number into instrument-specific field
                if (formData.cashdepositaccountno) {
                    const instrument = formData.instrument
                    if (instrument === 'BKGT')
                        patchNested(
                            patched,
                            'bankguaranteeno',
                            formData.cashdepositaccountno
                        )
                    else if (instrument === 'CRLN')
                        patchNested(
                            patched,
                            'creditlineaccountno',
                            formData.cashdepositaccountno
                        )
                }

                // Include selectedMappings as receipts if modified
                if (selectedMappings.length > 0) {
                    patched.receipts = buildReceiptsArray(selectedMappings)
                }

                await reviewOnSave(patched)
                return
            }

            if (!validateForm()) {
                toast.error(
                    t(
                        'validation.checkHighlightedFields',
                        'Please check the highlighted fields'
                    )
                )
                return
            }

            if (isModalMode && targetAllocation) {
                executeSave()
                return
            }

            executeSave()
        },
        [
            validateForm,
            executeSave,
            isModalMode,
            targetAllocation,
            t,
            isReviewMode,
            reviewOnSave,
            formData,
            reviewData,
            selectedMappings,
            buildReceiptsArray,
        ]
    )

    return {
        // RHF form instance — use with FormProvider
        form,
        formData,
        errors,
        submitting,
        // Embedded mapping state (replaces modal flow)
        selectedMappings,
        selectedPurpose,
        // Stable refs for review mode initial mappings (not cleared by onAllocationsChange)
        reviewInitialMappingsRef,
        reviewInitialPurposeRef,
        isMappingMandatory,
        allowMultiplePurposes,
        mappingProgress,
        handleAllocationsChange,
        handlePurposeChange,
        handleMappingValidationChange,
        // Derived states
        needsCashFields,
        needsPaperInstrumentFields,
        needsDDFields,
        needsNeftFields,
        needsEftpFields,
        needsGatewayFields,
        needsCDFields,
        denominationTotal,
        // Handlers
        updateField,
        updateDenomination,
        removeDenomination,
        handleSubmit,
        executeSave,
        navigate,
        t,
        // Edit mode
        isEditMode,
        initialLoading,
        editReceiptId,
        receiptStatus,
        receiptInstrument,
        // Field editability (for edit mode)
        isFieldEditable,
        hasEditableFields,
        loadingEditableConfig,
        // Modal mode
        isModalMode,
        onCancel,
        // Allowed instruments for Add Funds flow
        allowedInstrumentsForTarget,
        // Date validation ranges
        effectiveDateRange,
        instrumentDateRange,
        maxDecimalPlaces,
    }
}
