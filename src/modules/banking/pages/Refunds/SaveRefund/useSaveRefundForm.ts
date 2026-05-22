/**
 * SaveRefund Form Hook
 * Handles all form state, validation, and submission logic
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useCurrency } from '@/store/uiPreferencesStore'
import { useSecureParamWithContext } from '@/hooks/useSecureUrl'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { queryKeys } from '@/lib/queryClient'
import { getTodayApiFormat } from '@/constants/date'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { patchReviewData } from '@/utils/dataTransformUtils'
import { feedbackModal } from '@/store/feedbackModalStore'
import {
    createEmptyBankDetail,
    toApiBankDetails,
} from '@/modules/banking/components'
import { PAYMENT_METHODS, REFUND_SOURCES } from './constants'
import {
    refundSchema,
    REFUND_DEFAULT_VALUES,
    type RefundFormData,
} from './schemas/refund.schema'
import type { BankDetailFormItem, RefundSource } from './types'

interface UseSaveRefundFormProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    isSaving?: boolean
}

export const useSaveRefundForm = (props: UseSaveRefundFormProps = {}) => {
    const { mode = 'page', reviewData, onSave: reviewOnSave } = props
    const isReviewMode = mode === 'review'
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/banking/refunds')
    const queryClient = useQueryClient()
    const defaultCurrency = useCurrency()

    // Decrypt encrypted URL params (from detail page navigation)
    const {
        id: decryptedId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')

    // Track which fields should be disabled (prefilled from URL and locked)
    const [disabledFields, setDisabledFields] = useState<
        Set<keyof RefundFormData>
    >(new Set())

    // Track if payee was auto-populated from source details
    const [isPayeeAutoPopulated, setIsPayeeAutoPopulated] = useState(false)

    // maxRefundAmount is a runtime constraint from API, not a form field
    const [maxRefundAmount, setMaxRefundAmount] = useState<number | undefined>(
        undefined
    )

    // Track review mode submission separately (doesn't go through form.handleSubmit)
    const [isReviewSubmitting, setIsReviewSubmitting] = useState(false)

    // Get return path from decrypted context
    const returnTo = (context?.returnTo as string) || null

    // ============ FORM ============
    const form = useForm<RefundFormData>({
        resolver: zodResolver(refundSchema),
        defaultValues: {
            ...REFUND_DEFAULT_VALUES,
            effectivedate: getTodayApiFormat(),
            currencycode: defaultCurrency,
            bankdetails: [createEmptyBankDetail(true)],
        },
    })

    // Bank details array management
    const {
        fields: bankDetailFields,
        append,
        remove: removeByIndex,
        update: updateByIndex,
    } = useFieldArray({
        control: form.control,
        name: 'bankdetails',
        keyName: 'rhfId',
    })

    // Combined isSubmitting (page mode via RHF, review mode via local state)
    const isSubmitting = form.formState.isSubmitting || isReviewSubmitting

    // ============ REVIEW MODE POPULATION ============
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
        const refId = safeParse(reviewData.referenceid) as Record<
            string,
            string
        >

        const fields: Partial<RefundFormData> = {
            refundsource: String(reviewData.refundsource ?? '') as RefundSource,
            effectivedate:
                String(reviewData.effectivedate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            currencycode: String(reviewData.currencycode ?? defaultCurrency),
            refundamount: String(reviewData.refundamount ?? ''),
            receiptid: String(refId.receiptid ?? ''),
            cashdepositaccountno: String(refId.cashdepositaccountno ?? ''),
            creditlineaccountno: String(refId.creditlineaccountno ?? ''),
            bankguaranteeaccountno: String(refId.bankguaranteeaccountno ?? ''),
            payeetype: String(payee.payeetype ?? ''),
            payeeid: String(payee.payeeid ?? ''),
            payeename: String(payee.payeename ?? ''),
            paymentmethod: String(payee.paymentmethod ?? ''),
        }

        // Restore bank details if present in payeedetails
        if (Array.isArray(payee.bankdetails) && payee.bankdetails.length > 0) {
            fields.bankdetails = (
                payee.bankdetails as Array<Record<string, unknown>>
            ).map((bank, idx) => {
                const pennyDrop = (bank.pennydropdetails ?? {}) as Record<
                    string,
                    string
                >
                return {
                    id: `bank_${Date.now()}_${idx}`,
                    accountnumber: String(bank.accountnumber ?? ''),
                    ifsccode: String(bank.ifsccode ?? ''),
                    micrno: String(bank.micrno ?? ''),
                    branchname: String(bank.branchname ?? ''),
                    bankname: String(bank.bankname ?? ''),
                    isprimary: Boolean(bank.isprimary),
                    pennydropstatus: String(pennyDrop.status ?? ''),
                    pennydropdate: String(pennyDrop.dateofexecution ?? ''),
                } as BankDetailFormItem
            })
        }

        form.reset({ ...REFUND_DEFAULT_VALUES, ...fields })
    }, [isReviewMode, reviewData, form, defaultCurrency])

    // ============ URL PARAM PREFILL ============
    useEffect(() => {
        if (isReviewMode || isDecrypting || !decryptedId) return

        const source = context?.source as string
        const amount = context?.amount as string
        const currency = context?.currency as string
        const id = String(decryptedId)

        if (!source || !id) return

        const prefillData: Partial<RefundFormData> = {
            refundsource: source as RefundSource,
            currencycode: currency ?? '',
        }

        const locked = new Set<keyof RefundFormData>([
            'refundsource',
            'currencycode',
        ])

        if (amount) {
            prefillData.refundamount = amount
        }

        const refFieldMap: Record<string, keyof RefundFormData> = {
            RCPT: 'receiptid',
            CD: 'cashdepositaccountno',
            BG: 'bankguaranteeaccountno',
            CL: 'creditlineaccountno',
        }

        const refField = refFieldMap[source]
        if (refField) {
            ;(prefillData as Record<string, string>)[refField as string] = id
            locked.add(refField)
        }

        form.reset({ ...form.getValues(), ...prefillData })
        setDisabledFields(locked)
    }, [decryptedId, context, isDecrypting, isReviewMode]) // eslint-disable-line react-hooks/exhaustive-deps

    // ============ COMPUTED VALUES ============
    const refundsource = form.watch('refundsource')

    const selectedSource = useMemo(
        () => REFUND_SOURCES.find((s) => s.value === refundsource),
        [refundsource]
    )

    // ============ BANK DETAIL HANDLERS ============
    const addBankDetail = useCallback(() => {
        append(createEmptyBankDetail(false) as BankDetailFormItem)
    }, [append])

    const removeBankDetail = useCallback(
        (id: string) => {
            const index = bankDetailFields.findIndex((f) => f.id === id)
            if (index !== -1) removeByIndex(index)
        },
        [bankDetailFields, removeByIndex]
    )

    const updateBankDetail = useCallback(
        (
            id: string,
            field: keyof BankDetailFormItem,
            value: string | boolean
        ) => {
            const index = bankDetailFields.findIndex((f) => f.id === id)
            if (index !== -1) {
                const current = { ...bankDetailFields[index] }
                ;(current as Record<string, unknown>)[field as string] = value
                updateByIndex(index, current as BankDetailFormItem)
            }
        },
        [bankDetailFields, updateByIndex]
    )

    const setPrimaryBankDetail = useCallback(
        (id: string) => {
            bankDetailFields.forEach((f, index) => {
                if (f.isprimary) {
                    updateByIndex(index, { ...f, isprimary: false })
                }
            })
            const idx = bankDetailFields.findIndex((f) => f.id === id)
            if (idx !== -1) {
                updateByIndex(idx, {
                    ...bankDetailFields[idx],
                    isprimary: true,
                })
            }
        },
        [bankDetailFields, updateByIndex]
    )

    // ============ DISABLED FIELD HELPERS ============
    const isFieldDisabled = useCallback(
        (field: keyof RefundFormData) => disabledFields.has(field),
        [disabledFields]
    )

    // ============ AUTO-POPULATE HELPERS ============
    const applySourceDetails = useCallback(
        (details: {
            payeetype: string
            payeeid: string
            payeename: string
            maxRefundAmount: number
            currencycode: string
        }) => {
            form.setValue('payeetype', details.payeetype)
            form.setValue('payeeid', details.payeeid)
            form.setValue('payeename', details.payeename)
            setMaxRefundAmount(details.maxRefundAmount)
            setDisabledFields((prev) => {
                const next = new Set(prev)
                next.add('payeetype')
                next.add('payeeid')
                next.add('payeename')
                return next
            })
            setIsPayeeAutoPopulated(true)
        },
        [form]
    )

    const clearAutoPopulatedPayee = useCallback(() => {
        setDisabledFields((prev) => {
            const next = new Set(prev)
            next.delete('payeetype')
            next.delete('payeeid')
            next.delete('payeename')
            return next
        })
        setIsPayeeAutoPopulated(false)
    }, [])

    const getPaymentMethodLabel = useCallback(() => {
        const pm = form.getValues('paymentmethod')
        return PAYMENT_METHODS.find((m) => m.value === pm)?.label || '—'
    }, [form])

    // ============ SUBMIT ============
    const handleSubmit = useCallback(async () => {
        // Review mode: skip Zod validation, patch and save directly
        if (isReviewMode && reviewOnSave) {
            setIsReviewSubmitting(true)
            try {
                const formData = form.getValues()

                const patched = patchReviewData(
                    reviewData!,
                    formData as unknown as Record<string, unknown>,
                    undefined,
                    {
                        payeeid: 'payeedetails',
                        payeetype: 'payeedetails',
                        payeename: 'payeedetails',
                        paymentmethod: 'instrumentdetails',
                        bankdetails: 'instrumentdetails',
                    }
                )

                // Fix instrumentdetails: rename paymentmethod → method, re-nest pennydrop
                const instrRaw = patched.instrumentdetails
                if (instrRaw && typeof instrRaw === 'object') {
                    const instr = instrRaw as Record<string, unknown>
                    if ('paymentmethod' in instr) {
                        instr.method = instr.paymentmethod
                        delete instr.paymentmethod
                    }
                    if (Array.isArray(instr.bankdetails)) {
                        instr.bankdetails = (
                            instr.bankdetails as Record<string, unknown>[]
                        ).map((bank) => {
                            const {
                                id,
                                pennydropstatus,
                                pennydropdate,
                                ...rest
                            } = bank as Record<string, unknown>
                            return {
                                ...rest,
                                ...(pennydropstatus || pennydropdate
                                    ? {
                                          pennydropdetails: {
                                              status: pennydropstatus ?? '',
                                              dateofexecution:
                                                  pennydropdate ?? '',
                                          },
                                      }
                                    : {}),
                            }
                        })
                    }
                }

                await reviewOnSave(patched)
            } finally {
                setIsReviewSubmitting(false)
            }
            return
        }

        // Page mode: validate via Zod then submit
        await form.handleSubmit(
            async (data) => {
                // Dynamic check: max refund amount
                if (
                    maxRefundAmount != null &&
                    parseFloat(data.refundamount) > maxRefundAmount
                ) {
                    form.setError('refundamount', {
                        message: t(
                            'refunds.errors.exceedsMaxAmount',
                            'Amount exceeds maximum refundable amount'
                        ),
                    })
                    return
                }

                // Build reference ID based on refund source
                let referenceid: Record<string, string> = {}
                const suspenseAccountTypeMap: Record<string, string> = {
                    RCPT: 'RECEIPT',
                    CD: 'CASHDEPOSIT',
                    BG: 'BANKGUARANTEE',
                    CL: 'CREDITLINE',
                }

                switch (data.refundsource) {
                    case 'RCPT':
                        referenceid = {
                            receiptid: data.receiptid,
                            suspenseaccounttype: suspenseAccountTypeMap['RCPT'],
                        }
                        break
                    case 'CD':
                        referenceid = {
                            cashdepositaccountno: data.cashdepositaccountno,
                        }
                        if (data.cdreceiptid) {
                            referenceid.receiptid = data.cdreceiptid
                        }
                        break
                    case 'BG':
                        referenceid = {
                            bankguaranteeaccountno: data.bankguaranteeaccountno,
                            suspenseaccounttype: suspenseAccountTypeMap['BG'],
                        }
                        break
                    case 'CL':
                        referenceid = {
                            creditlineaccountno: data.creditlineaccountno,
                            suspenseaccounttype: suspenseAccountTypeMap['CL'],
                        }
                        break
                }

                const payload: Record<string, unknown> = {
                    refundsource: data.refundsource,
                    referenceid,
                    refundamount: parseFloat(data.refundamount),
                    effectivedate: data.effectivedate,
                    currencycode: data.currencycode,
                    payeedetails: {
                        payeetype: data.payeetype,
                        payeeid: data.payeeid,
                        payeename: data.payeename,
                    },
                    instrumentdetails: {
                        method: data.paymentmethod,
                        ...(data.paymentmethod === 'NEFT' ||
                        data.paymentmethod === 'RTGS'
                            ? {
                                  bankdetails: toApiBankDetails(
                                      data.bankdetails
                                  ),
                              }
                            : {}),
                    },
                }

                const response = await apiClient.post(
                    API_ENDPOINTS.REFUNDS?.SAVE ||
                        '/pastransaction/api/SaveRefund',
                    payload
                )
                const responseData = response.data?.response || response.data
                await queryClient.resetQueries({
                    queryKey: queryKeys.payouts.all,
                })
                feedbackModal.success({
                    title: t('refunds.refundCreated', 'Refund Created'),
                    message: t(
                        'refunds.refundCreatedDesc',
                        'Refund has been created successfully.'
                    ),
                    entityId: responseData?.payoutid,
                    entityLabel: t('payouts.payoutId', 'Payout ID'),
                    primaryAction: {
                        label: t('payouts.viewPayout', 'View Payout'),
                        path: '/banking/payouts',
                        useEntityId: true,
                    },
                    secondaryAction: {
                        label: returnTo
                            ? t('common.back', 'Back')
                            : t('common.backToList', 'Back to List'),
                        path: returnTo || '/banking/payouts',
                    },
                })
            },
            () => {
                toast.error(
                    t(
                        'validation.checkHighlightedFields',
                        'Please check the highlighted fields'
                    )
                )
            }
        )()
    }, [
        form,
        isReviewMode,
        reviewOnSave,
        reviewData,
        maxRefundAmount,
        t,
        queryClient,
        returnTo,
    ])

    return {
        form,
        // State
        isDecrypting,
        isSubmitting,
        isPayeeAutoPopulated,
        maxRefundAmount,
        // Computed
        selectedSource,
        // Bank details (from useFieldArray)
        bankDetailFields: bankDetailFields as unknown as BankDetailFormItem[],
        addBankDetail,
        removeBankDetail,
        updateBankDetail,
        setPrimaryBankDetail,
        // Helpers
        isFieldDisabled,
        applySourceDetails,
        clearAutoPopulatedPayee,
        getPaymentMethodLabel,
        // Actions
        handleSubmit,
        // Navigation
        goBack,
        navigate,
        t,
    }
}
