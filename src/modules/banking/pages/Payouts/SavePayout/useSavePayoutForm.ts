import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { API_ENDPOINTS } from '@/constants/api'
import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { queryKeys } from '@/lib/queryClient'
import { feedbackModal } from '@/store/feedbackModalStore'
import { useCurrency } from '@/store/uiPreferencesStore'
import { apiClient } from '@/utils/apiClient'
import { patchReviewData } from '@/utils/dataTransformUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import type { PayoutFormData } from './schema'
import type { BankDetailFormItem } from './types'

// Helper to generate unique ID
const generateId = () =>
    `bank_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

// Build bank details payload (shared between page mode and review mode)
const buildBankDetailsPayload = (bankdetails: BankDetailFormItem[]) =>
    bankdetails.map((bank) => ({
        accountnumber: bank.accountnumber,
        ifsccode: bank.ifsccode,
        micrno: bank.micrno || '',
        branchname: bank.branchname,
        bankname: bank.bankname,
        isprimary: bank.isprimary,
        pennydropdetails: {
            status: bank.pennydropstatus ?? '',
            dateofexecution: bank.pennydropdate || '',
        },
    }))

// Build instrumentdetails object (shared between page mode and review mode)
const buildInstrumentDetails = (
    paymentmethod: string,
    eftsubmethod: string,
    bankdetails: BankDetailFormItem[],
    paymentcashdepositaccountno: string
): Record<string, unknown> => {
    const isEftBankMethod =
        paymentmethod === 'EFTP' &&
        (eftsubmethod === 'NEFT' || eftsubmethod === 'RTGS')
    const includeBankDetails =
        paymentmethod === 'NEFT' || paymentmethod === 'RTGS' || isEftBankMethod

    const details: Record<string, unknown> = {}
    if (paymentmethod === 'EFTP' && eftsubmethod) {
        details.method = eftsubmethod
    }
    if (includeBankDetails) {
        details.bankdetails = buildBankDetailsPayload(bankdetails)
    }
    if (paymentmethod === 'CHDP') {
        details.cashdepositdetails = {
            cashdepositaccountno: paymentcashdepositaccountno,
        }
    }
    return details
}

// Create empty bank detail
const createEmptyBankDetail = (isPrimary = false): BankDetailFormItem => ({
    id: generateId(),
    accountnumber: '',
    ifsccode: '',
    micrno: '',
    branchname: '',
    bankname: '',
    isprimary: isPrimary,
    pennydropstatus: '',
    pennydropdate: '',
})

const getDefaultValues = (defaultCurrency: string): PayoutFormData => ({
    payoutsource: '',
    effectivedate: getTodayApiFormat(),
    currencycode: defaultCurrency,
    payoutamount: '',
    suspenseaccounttype: '',
    refundsourcetype: '',
    receiptid: '',
    policyid: '',
    proposalid: '',
    endorsementid: '',
    claimid: '',
    intermediaryid: '',
    reinsurercode: '',
    treatyid: '',
    accounttype: '',
    cashdepositaccountno: '',
    bankguaranteeaccountno: '',
    creditlineaccountno: '',
    claimpaymenttype: '',
    ispartialclaim: false,
    isreopenedclaim: false,
    commissionpaymenttype: '',
    source: '',
    branchcode: '',
    payeetype: '',
    payeeid: '',
    payeename: '',
    paymentmethod: '',
    eftsubmethod: '',
    paymentcashdepositaccountno: '',
    bankdetails: [createEmptyBankDetail(true)],
    amountsplit: {},
})

// Build reference ID from form values (used during submit)
const buildReferenceId = (formData: PayoutFormData): Record<string, string> => {
    let referenceid: Record<string, string> = {}

    switch (formData.payoutsource) {
        case 'SUSP':
            referenceid = {
                suspenseaccounttype: formData.suspenseaccounttype,
            }
            if (formData.suspenseaccounttype === 'RECEIPT')
                referenceid.receiptid = formData.receiptid
            if (formData.suspenseaccounttype === 'POLICY')
                referenceid.policyid = formData.policyid
            if (formData.suspenseaccounttype === 'PROPOSAL')
                referenceid.proposalid = formData.proposalid
            break
        case 'CANC':
        case 'NGEN':
            referenceid = { policyid: formData.policyid }
            if (formData.endorsementid)
                referenceid.endorsementid = formData.endorsementid
            break
        case 'CLAI':
            referenceid = {
                policyid: formData.policyid,
                claimid: formData.claimid,
                claimpaymenttype: formData.claimpaymenttype,
                ispartialclaim: String(formData.ispartialclaim),
                isreopenedclaim: String(formData.isreopenedclaim),
            }
            break
        case 'COMM':
            referenceid = {
                commissionpaymenttype: formData.commissionpaymenttype,
            }
            if (formData.policyid) referenceid.policyid = formData.policyid
            break
        case 'REIN':
            referenceid = { reinsurercode: formData.reinsurercode }
            if (formData.treatyid) referenceid.treatyid = formData.treatyid
            break
        case 'ACLO':
            referenceid = {
                accounttype: formData.accounttype,
                cashdepositaccountno: formData.cashdepositaccountno,
            }
            break
        case 'RFND':
            referenceid = { refundsource: formData.refundsourcetype }
            if (formData.refundsourcetype === 'RCPT')
                referenceid.receiptid = formData.receiptid
            if (
                formData.refundsourcetype === 'ACD' ||
                formData.refundsourcetype === 'CCD' ||
                formData.refundsourcetype === 'FCD'
            ) {
                referenceid.cashdepositaccountno = formData.cashdepositaccountno
            }
            if (formData.refundsourcetype === 'BG')
                referenceid.bankguaranteeaccountno =
                    formData.bankguaranteeaccountno
            if (formData.refundsourcetype === 'CL')
                referenceid.creditlineaccountno = formData.creditlineaccountno
            break
    }

    return referenceid
}

interface UseSavePayoutFormProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    isSaving?: boolean
}

export const useSavePayoutForm = (props: UseSavePayoutFormProps = {}) => {
    const {
        mode = 'page',
        reviewData,
        onSave: reviewOnSave,
        isSaving: _reviewIsSaving,
    } = props
    const isReviewMode = mode === 'review'
    const { t } = useTranslation()
    const goBack = useGoBack('/banking/payouts')
    const queryClient = useQueryClient()
    const defaultCurrency = useCurrency()

    const [showAmountBreakdown, setShowAmountBreakdown] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // ============ REACT HOOK FORM ============
    // No zodResolver — validation uses t() for i18n, done manually via validateForm()
    const form = useForm<PayoutFormData>({
        defaultValues: getDefaultValues(defaultCurrency),
        mode: 'onSubmit',
    })

    // ============ MANUAL VALIDATION (i18n-aware) ============
    const validateForm = useCallback((): boolean => {
        form.clearErrors()
        const formData = form.getValues()
        let hasErrors = false

        const setErr = (field: keyof PayoutFormData, msg: string) => {
            form.setError(field, { type: 'manual', message: msg })
            hasErrors = true
        }

        if (!formData.payoutsource)
            setErr(
                'payoutsource',
                t(
                    'payouts.errors.payoutSourceRequired',
                    'Payout source is required'
                )
            )
        if (!formData.effectivedate)
            setErr(
                'effectivedate',
                t(
                    'payouts.errors.effectiveDateRequired',
                    'Effective date is required'
                )
            )
        if (!formData.payoutamount || parseFloat(formData.payoutamount) <= 0)
            setErr(
                'payoutamount',
                t(
                    'payouts.errors.amountRequired',
                    'Valid payout amount is required'
                )
            )
        if (!formData.payeetype)
            setErr(
                'payeetype',
                t('payouts.errors.payeeTypeRequired', 'Payee type is required')
            )
        if (!formData.payeeid)
            setErr(
                'payeeid',
                t('payouts.errors.payeeIdRequired', 'Payee ID is required')
            )
        if (!formData.payeename)
            setErr(
                'payeename',
                t('payouts.errors.payeeNameRequired', 'Payee name is required')
            )
        if (!formData.paymentmethod)
            setErr(
                'paymentmethod',
                t(
                    'payouts.errors.paymentMethodRequired',
                    'Payment method is required'
                )
            )

        // EFT sub-method
        if (formData.paymentmethod === 'EFTP' && !formData.eftsubmethod)
            setErr(
                'eftsubmethod',
                t(
                    'payouts.errors.eftMethodRequired',
                    'EFT transfer method is required'
                )
            )

        // Cash deposit account for CHDP
        if (
            formData.paymentmethod === 'CHDP' &&
            !formData.paymentcashdepositaccountno
        )
            setErr(
                'paymentcashdepositaccountno',
                t(
                    'payouts.errors.cashDepositAccountRequired',
                    'Cash deposit account number is required'
                )
            )

        // Bank details for NEFT/RTGS
        const eftRequiresBankDetails =
            formData.paymentmethod === 'EFTP' &&
            (formData.eftsubmethod === 'NEFT' ||
                formData.eftsubmethod === 'RTGS')
        if (
            formData.paymentmethod === 'NEFT' ||
            formData.paymentmethod === 'RTGS' ||
            eftRequiresBankDetails
        ) {
            if (formData.bankdetails.length === 0) {
                setErr(
                    'bankdetails',
                    t(
                        'payouts.errors.bankRequired',
                        'At least one bank account is required'
                    )
                )
            } else {
                const primaryBank = formData.bankdetails.find(
                    (b) => b.isprimary
                )
                if (!primaryBank)
                    setErr(
                        'bankdetails',
                        t(
                            'payouts.errors.primaryBankRequired',
                            'Please select a primary bank account'
                        )
                    )
                else if (!primaryBank.accountnumber)
                    setErr(
                        'bankdetails',
                        t(
                            'payouts.errors.accountRequired',
                            'Account number is required for primary bank'
                        )
                    )
                else if (!primaryBank.ifsccode)
                    setErr(
                        'bankdetails',
                        t(
                            'payouts.errors.ifscRequired',
                            'IFSC code is required for primary bank'
                        )
                    )
            }
        }

        // Source details
        if (!formData.source)
            setErr(
                'source',
                t('payouts.errors.sourceRequired', 'Source is required')
            )
        if (formData.source && !formData.branchcode)
            setErr(
                'branchcode',
                t(
                    'payouts.errors.branchCodeRequired',
                    'Branch code is required'
                )
            )
        if (formData.source === 'IM' && !formData.intermediaryid)
            setErr(
                'intermediaryid',
                t(
                    'payouts.errors.intermediaryIdRequired',
                    'Intermediary ID is required'
                )
            )

        // Reference validation by payout source
        if (formData.payoutsource === 'SUSP') {
            if (!formData.suspenseaccounttype)
                setErr(
                    'suspenseaccounttype',
                    t(
                        'payouts.errors.suspenseTypeRequired',
                        'Suspense type is required'
                    )
                )
            if (
                formData.suspenseaccounttype === 'RECEIPT' &&
                !formData.receiptid
            )
                setErr(
                    'receiptid',
                    t(
                        'payouts.errors.receiptIdRequired',
                        'Receipt ID is required'
                    )
                )
            if (formData.suspenseaccounttype === 'POLICY' && !formData.policyid)
                setErr(
                    'policyid',
                    t(
                        'payouts.errors.policyIdRequired',
                        'Policy ID is required'
                    )
                )
            if (
                formData.suspenseaccounttype === 'PROPOSAL' &&
                !formData.proposalid
            )
                setErr(
                    'proposalid',
                    t(
                        'payouts.errors.proposalIdRequired',
                        'Proposal ID is required'
                    )
                )
        }
        if (
            (formData.payoutsource === 'CANC' ||
                formData.payoutsource === 'NGEN') &&
            !formData.policyid
        )
            setErr(
                'policyid',
                t('payouts.errors.policyIdRequired', 'Policy ID is required')
            )
        if (formData.payoutsource === 'CLAI') {
            if (!formData.policyid)
                setErr(
                    'policyid',
                    t(
                        'payouts.errors.policyIdRequired',
                        'Policy ID is required'
                    )
                )
            if (!formData.claimid)
                setErr(
                    'claimid',
                    t('payouts.errors.claimIdRequired', 'Claim ID is required')
                )
            if (!formData.claimpaymenttype)
                setErr(
                    'claimpaymenttype',
                    t(
                        'payouts.errors.claimPaymentTypeRequired',
                        'Claim payment type is required'
                    )
                )
        }
        if (formData.payoutsource === 'COMM' && !formData.commissionpaymenttype)
            setErr(
                'commissionpaymenttype',
                t(
                    'payouts.errors.commissionPaymentTypeRequired',
                    'Commission payment type is required'
                )
            )
        if (formData.payoutsource === 'REIN' && !formData.reinsurercode)
            setErr(
                'reinsurercode',
                t(
                    'payouts.errors.reinsurerRequired',
                    'Reinsurer code is required'
                )
            )
        if (formData.payoutsource === 'ACLO') {
            if (!formData.accounttype)
                setErr(
                    'accounttype',
                    t(
                        'payouts.errors.accountTypeRequired',
                        'Account type is required'
                    )
                )
            if (!formData.cashdepositaccountno)
                setErr(
                    'cashdepositaccountno',
                    t(
                        'payouts.errors.cdAccountRequired',
                        'CD account number is required'
                    )
                )
        }
        if (formData.payoutsource === 'RFND') {
            if (!formData.refundsourcetype)
                setErr(
                    'refundsourcetype',
                    t(
                        'payouts.errors.refundSourceRequired',
                        'Refund source type is required'
                    )
                )
            if (formData.refundsourcetype === 'RCPT' && !formData.receiptid)
                setErr(
                    'receiptid',
                    t(
                        'payouts.errors.receiptIdRequired',
                        'Receipt ID is required'
                    )
                )
            if (
                (formData.refundsourcetype === 'ACD' ||
                    formData.refundsourcetype === 'CCD' ||
                    formData.refundsourcetype === 'FCD') &&
                !formData.cashdepositaccountno
            )
                setErr(
                    'cashdepositaccountno',
                    t(
                        'payouts.errors.cdAccountRequired',
                        'CD account number is required'
                    )
                )
            if (
                formData.refundsourcetype === 'BG' &&
                !formData.bankguaranteeaccountno
            )
                setErr(
                    'bankguaranteeaccountno',
                    t(
                        'payouts.errors.bgAccountRequired',
                        'BG account number is required'
                    )
                )
            if (
                formData.refundsourcetype === 'CL' &&
                !formData.creditlineaccountno
            )
                setErr(
                    'creditlineaccountno',
                    t(
                        'payouts.errors.clAccountRequired',
                        'CL account number is required'
                    )
                )
        }

        return !hasErrors
    }, [form, t])

    // ============ REVIEW MODE — populate form from API data ============
    useEffect(() => {
        if (!isReviewMode || !reviewData) return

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

        const payee = safeParse(reviewData.payeedetails)
        const refIds = safeParse(reviewData.referenceid) as Record<
            string,
            string
        >

        // Build full form data for reset
        const reviewFormData: Partial<PayoutFormData> = {
            payoutsource: String(reviewData.payoutsource ?? ''),
            payoutamount: String(reviewData.payoutamount ?? ''),
            effectivedate:
                String(reviewData.effectivedate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            currencycode: String(reviewData.currencycode ?? defaultCurrency),
            payeeid: String(payee.payeeid ?? ''),
            payeetype: String(payee.payeetype ?? ''),
            payeename: String(payee.payeename ?? ''),
            paymentmethod: String(reviewData.instrument ?? ''),
        }

        const instrumentDetails = safeParse(reviewData.instrumentdetails)
        reviewFormData.eftsubmethod = String(instrumentDetails.method ?? '')

        // Map referenceid back to the correct form fields
        // Note: the payload uses 'refundsource' key but the form field is 'refundsourcetype'
        const refKeyToFormField: Record<string, keyof PayoutFormData> = {
            refundsource: 'refundsourcetype',
        }
        const booleanRefFields = new Set(['ispartialclaim', 'isreopenedclaim'])
        for (const [key, value] of Object.entries(refIds)) {
            const formField = refKeyToFormField[key] ?? key
            if (booleanRefFields.has(formField)) {
                ;(reviewFormData as Record<string, unknown>)[formField] =
                    value === 'true'
            } else {
                ;(reviewFormData as Record<string, unknown>)[formField] =
                    String(value)
            }
        }

        // Restore bank details from instrumentdetails
        const bankDetailsSource = instrumentDetails.bankdetails
        if (Array.isArray(bankDetailsSource) && bankDetailsSource.length > 0) {
            reviewFormData.bankdetails = (
                bankDetailsSource as Record<string, unknown>[]
            ).map((bank) => {
                const pennyDrop = (bank.pennydropdetails ?? {}) as Record<
                    string,
                    string
                >
                return {
                    id: generateId(),
                    accountnumber: String(bank.accountnumber ?? ''),
                    ifsccode: String(bank.ifsccode ?? ''),
                    micrno: String(bank.micrno ?? ''),
                    branchname: String(bank.branchname ?? ''),
                    bankname: String(bank.bankname ?? ''),
                    isprimary: Boolean(bank.isprimary),
                    pennydropstatus: String(
                        pennyDrop.status ?? ''
                    ) as BankDetailFormItem['pennydropstatus'],
                    pennydropdate: String(pennyDrop.dateofexecution ?? ''),
                }
            })
        }

        // Restore amount split if present
        if (
            reviewData.amountsplit &&
            typeof reviewData.amountsplit === 'object'
        ) {
            const splits = reviewData.amountsplit as Record<string, number>
            const amountSplitData: Record<string, string> = {}
            for (const [key, value] of Object.entries(splits)) {
                amountSplitData[key] = String(value)
            }
            reviewFormData.amountsplit = amountSplitData
            setShowAmountBreakdown(true)
        }

        // Reset form with all review data at once (single re-render)
        form.reset({
            ...getDefaultValues(defaultCurrency),
            ...reviewFormData,
        })
    }, [isReviewMode, reviewData, defaultCurrency, form])

    // ============ BANK DETAIL MANAGEMENT ============
    // Managed via form.setValue — keeps bank details in sync with RHF state

    const addBankDetail = useCallback(() => {
        const current = form.getValues('bankdetails')
        const isPrimary = current.length === 0
        form.setValue('bankdetails', [
            ...current,
            createEmptyBankDetail(isPrimary),
        ])
    }, [form])

    const removeBankDetail = useCallback(
        (id: string) => {
            const current = form.getValues('bankdetails')
            const filtered = current.filter((b) => b.id !== id)
            // If removed item was primary and others remain, make first one primary
            if (filtered.length > 0 && !filtered.some((b) => b.isprimary)) {
                filtered[0].isprimary = true
            }
            form.setValue('bankdetails', filtered)
        },
        [form]
    )

    const updateBankDetail = useCallback(
        (
            id: string,
            field: keyof BankDetailFormItem,
            value: string | boolean
        ) => {
            const current = form.getValues('bankdetails')
            const updated = current.map((b) =>
                b.id === id ? { ...b, [field]: value } : b
            )
            form.setValue('bankdetails', updated)
            // Clear bank-related validation errors
            form.clearErrors('bankdetails')
        },
        [form]
    )

    const setPrimaryBank = useCallback(
        (id: string) => {
            const current = form.getValues('bankdetails')
            const updated = current.map((b) => ({
                ...b,
                isprimary: b.id === id,
            }))
            form.setValue('bankdetails', updated)
        },
        [form]
    )

    // ============ AMOUNT SPLIT MANAGEMENT ============

    const updateSplitField = useCallback(
        (key: string, value: string) => {
            const current = form.getValues('amountsplit')
            form.setValue('amountsplit', { ...current, [key]: value })
        },
        [form]
    )

    const removeSplitField = useCallback(
        (key: string) => {
            const current = form.getValues('amountsplit')
            const { [key]: _, ...rest } = current
            form.setValue('amountsplit', rest)
        },
        [form]
    )

    // ============ SUBMIT HANDLER ============

    const handleSubmit = useCallback(async () => {
        const formData = form.getValues()

        if (isReviewMode && reviewOnSave) {
            const patched = patchReviewData(
                reviewData!,
                formData as unknown as Record<string, unknown>,
                undefined, // keyMap
                {
                    payeeid: 'payeedetails',
                    payeetype: 'payeedetails',
                    payeename: 'payeedetails',
                }
            )

            // Fix refundsourcetype → refundsource rename inside referenceid
            if (formData.payoutsource === 'RFND') {
                const refIdRaw = patched.referenceid
                const refId = (
                    typeof refIdRaw === 'string'
                        ? JSON.parse(refIdRaw)
                        : refIdRaw
                ) as Record<string, unknown> | undefined
                if (refId) {
                    refId.refundsource = formData.refundsourcetype
                    patched.referenceid =
                        typeof refIdRaw === 'string'
                            ? JSON.stringify(refId)
                            : refId
                }
            }

            // Build instrument and instrumentdetails
            patched.instrument = formData.paymentmethod
            patched.instrumentdetails = buildInstrumentDetails(
                formData.paymentmethod,
                formData.eftsubmethod,
                formData.bankdetails,
                formData.paymentcashdepositaccountno
            )

            await reviewOnSave(patched)
            return
        }

        // Manual validation with i18n
        if (!validateForm()) {
            toast.error(
                t(
                    'validation.checkHighlightedFields',
                    'Please check the highlighted fields'
                )
            )
            return
        }

        setIsSubmitting(true)
        try {
            const referenceid = buildReferenceId(formData)

            // Build source details
            const sourcedetails: Record<string, string> = {
                source: formData.source,
            }
            if (formData.source === 'IM' && formData.intermediaryid) {
                sourcedetails.intermediaryid = formData.intermediaryid
            }

            // Build instrumentdetails
            const instrumentdetails = buildInstrumentDetails(
                formData.paymentmethod,
                formData.eftsubmethod,
                formData.bankdetails,
                formData.paymentcashdepositaccountno
            )

            // Build payload
            const payload: Record<string, unknown> = {
                payoutsource: formData.payoutsource,
                referenceid,
                sourcedetails,
                payoutamount: parseFloat(formData.payoutamount),
                effectivedate: formData.effectivedate,
                currencycode: formData.currencycode,
                instrument: formData.paymentmethod,
                payeedetails: {
                    payeeid: formData.payeeid,
                    payeetype: formData.payeetype,
                    payeename: formData.payeename,
                },
                instrumentdetails,
                paymentdetails: {},
                param: {},
            }

            // Add amount split if provided
            if (
                showAmountBreakdown &&
                Object.keys(formData.amountsplit).length > 0
            ) {
                const splitEntries: Record<string, number> = {}
                for (const [key, val] of Object.entries(formData.amountsplit)) {
                    const amount = parseFloat(val) || 0
                    if (amount > 0) {
                        splitEntries[key] = amount
                    }
                }
                if (Object.keys(splitEntries).length > 0) {
                    payload.amountsplit = splitEntries
                }
            }

            const response = await apiClient.post(
                API_ENDPOINTS.PAYOUTS?.SAVE || '/pastransaction/api/SavePayout',
                payload
            )
            const data = response.data?.response || response.data
            await queryClient.resetQueries({ queryKey: queryKeys.payouts.all })
            feedbackModal.success({
                title: t('payouts.payoutCreated', 'Payout Created'),
                message: t(
                    'payouts.payoutCreatedDesc',
                    'Payout has been created successfully.'
                ),
                entityId: data?.payoutid,
                entityLabel: t('payouts.payoutId', 'Payout ID'),
                primaryAction: {
                    label: t('payouts.viewPayout', 'View Payout'),
                    path: '/banking/payouts',
                    useEntityId: true,
                    context: { mode: 'view' },
                },
                secondaryAction: {
                    label: t('common.backToList', 'Back to List'),
                    path: '/banking/payouts',
                },
            })
        } catch (error) {
            logger.error('useSavePayoutForm', 'Failed to save payout:', error)
            feedbackModal.apiError(error, {
                title: t('payouts.saveFailed', 'Failed to Save'),
                message: t('payouts.saveFailedDesc', 'Failed to save payout.'),
                onRetry: handleSubmit,
            })
        } finally {
            setIsSubmitting(false)
        }
    }, [
        form,
        validateForm,
        showAmountBreakdown,
        t,
        queryClient,
        isReviewMode,
        reviewOnSave,
        reviewData,
    ])

    const handleCancel = useCallback(() => {
        goBack()
    }, [goBack])

    const toggleAmountBreakdown = useCallback(() => {
        setShowAmountBreakdown((prev) => !prev)
    }, [])

    // Passive validity check (used by bank verification feature)
    // Validates current form data without setting error state — returns errors object
    const checkValidity = useCallback(
        (formData: PayoutFormData): Record<string, string> => {
            const errors: Record<string, string> = {}
            const addErr = (field: string, msg: string) => {
                errors[field] = msg
            }

            if (!formData.payoutsource)
                addErr(
                    'payoutsource',
                    t(
                        'payouts.errors.payoutSourceRequired',
                        'Payout source is required'
                    )
                )
            if (!formData.effectivedate)
                addErr(
                    'effectivedate',
                    t(
                        'payouts.errors.effectiveDateRequired',
                        'Effective date is required'
                    )
                )
            if (
                !formData.payoutamount ||
                parseFloat(formData.payoutamount) <= 0
            )
                addErr(
                    'payoutamount',
                    t(
                        'payouts.errors.amountRequired',
                        'Valid payout amount is required'
                    )
                )
            if (!formData.payeetype)
                addErr(
                    'payeetype',
                    t(
                        'payouts.errors.payeeTypeRequired',
                        'Payee type is required'
                    )
                )
            if (!formData.payeeid)
                addErr(
                    'payeeid',
                    t('payouts.errors.payeeIdRequired', 'Payee ID is required')
                )
            if (!formData.payeename)
                addErr(
                    'payeename',
                    t(
                        'payouts.errors.payeeNameRequired',
                        'Payee name is required'
                    )
                )
            if (!formData.paymentmethod)
                addErr(
                    'paymentmethod',
                    t(
                        'payouts.errors.paymentMethodRequired',
                        'Payment method is required'
                    )
                )
            if (!formData.source)
                addErr(
                    'source',
                    t('payouts.errors.sourceRequired', 'Source is required')
                )

            return errors
        },
        [t]
    )

    // ============ COMPUTED VALUES ============

    const amountsplit = form.watch('amountsplit')
    const splitTotal = useMemo(() => {
        return Object.values(amountsplit).reduce(
            (sum, val) => sum + (parseFloat(val) || 0),
            0
        )
    }, [amountsplit])

    return {
        /** RHF form instance — use with FormProvider */
        form,
        isSubmitting,
        showAmountBreakdown,
        splitTotal,
        // Amount split handlers (for AmountBreakdownSection — shared component)
        updateSplitField,
        removeSplitField,
        // Bank detail handlers (for PaymentMethodSection — shared component)
        addBankDetail,
        removeBankDetail,
        updateBankDetail,
        setPrimaryBank,
        // Form actions
        handleSubmit,
        handleCancel,
        toggleAmountBreakdown,
        /** Validate function for passive checks (does NOT set error state) */
        checkValidity,
    }
}
