/**
 * SaveBankGuarantee Form Hook
 * Uses React Hook Form + Zod for form state, validation, and submission
 */
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'

import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { queryKeys } from '@/lib/queryClient'
import { feedbackModal } from '@/store/feedbackModalStore'
import { useCurrency } from '@/store/uiPreferencesStore'
import type {
    SaveBankGuaranteeRequest,
    CustomerType,
} from '@/types/financialInstruments.types'
import { patchReviewData } from '@/utils/dataTransformUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { saveBankGuarantee } from '@modules/banking/services/financialInstrumentsService'

import { bankGuaranteeSchema, type BankGuaranteeFormData } from './schema'

// Default form values
const getDefaultValues = (defaultCurrency: string): BankGuaranteeFormData => ({
    bankguaranteeno: '',
    customertype: '',
    customerid: '',
    limitamount: '',
    startdate: getTodayApiFormat(),
    enddate: '',
    paymentduedate: '',
    currencycode: defaultCurrency,
    bankname: '',
    bankcode: '',
    branchname: '',
    branchcode: '',
    ifsccode: '',
    customername: '',
    email: '',
    mobile: '',
    rmdetails: [],
})

interface UseSaveBankGuaranteeFormProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    isSaving?: boolean
}

export const useSaveBankGuaranteeForm = (
    props: UseSaveBankGuaranteeFormProps = {}
) => {
    const { mode = 'page', reviewData, onSave: reviewOnSave } = props
    const isReviewMode = mode === 'review'
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const defaultCurrency = useCurrency()

    // React Hook Form with Zod validation
    const form = useForm<BankGuaranteeFormData>({
        resolver: zodResolver(bankGuaranteeSchema),
        defaultValues: getDefaultValues(defaultCurrency),
    })

    // RM Details repeater via useFieldArray
    const {
        fields: rmFields,
        append: appendRM,
        remove: removeRM,
    } = useFieldArray({
        control: form.control,
        name: 'rmdetails',
    })

    // Populate form from reviewData in review mode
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

        const bankDetails = safeParse(reviewData.bankdetails)
        const customerDetails = safeParse(reviewData.customerdetails)
        const accountHolder = safeParse(reviewData.accountholderdetails)

        const rmItems = Array.isArray(reviewData.rmdetails)
            ? (reviewData.rmdetails as Array<Record<string, unknown>>).map(
                  (rm) => ({
                      rmid: String(rm.rmid ?? ''),
                      rmname: String(rm.rmname ?? ''),
                  })
              )
            : []

        form.reset({
            bankguaranteeno: String(reviewData.bankguaranteeno ?? ''),
            customertype: String(
                reviewData.customertype ?? accountHolder.customertype ?? ''
            ),
            customerid: String(
                reviewData.customerid ?? accountHolder.customerid ?? ''
            ),
            limitamount: String(reviewData.limitamount ?? ''),
            startdate:
                String(reviewData.startdate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            enddate: String(reviewData.enddate ?? '').split('T')[0],
            paymentduedate: String(reviewData.paymentduedate ?? '').split(
                'T'
            )[0],
            currencycode: String(reviewData.currencycode ?? defaultCurrency),
            bankname: String(bankDetails.bankname ?? ''),
            bankcode: String(bankDetails.bankcode ?? ''),
            branchname: String(bankDetails.branchname ?? ''),
            branchcode: String(bankDetails.branchcode ?? ''),
            ifsccode: String(bankDetails.ifsccode ?? ''),
            customername: String(
                customerDetails.customername ?? accountHolder.customername ?? ''
            ),
            email: String(customerDetails.email ?? accountHolder.email ?? ''),
            mobile: String(
                customerDetails.mobile ?? accountHolder.mobile ?? ''
            ),
            rmdetails: rmItems,
        })
    }, [isReviewMode, reviewData, form, defaultCurrency])

    // Submit handler — called with validated data from Zod
    const onValid = useCallback(
        async (data: BankGuaranteeFormData) => {
            try {
                const request: SaveBankGuaranteeRequest = {
                    bankguaranteeno: data.bankguaranteeno,
                    customertype: data.customertype as CustomerType,
                    customerid: data.customerid,
                    limitamount: parseFloat(data.limitamount),
                    startdate: data.startdate,
                    enddate: data.enddate,
                    paymentduedate: data.paymentduedate,
                    currencycode: data.currencycode,
                    bankdetails: {
                        bankname: data.bankname,
                        bankcode: data.bankcode || undefined,
                        branchname: data.branchname || undefined,
                        branchcode: data.branchcode || undefined,
                        ifsccode: data.ifsccode || undefined,
                    },
                    customerdetails:
                        data.customername || data.email || data.mobile
                            ? {
                                  customername: data.customername || undefined,
                                  email: data.email || undefined,
                                  mobile: data.mobile || undefined,
                              }
                            : undefined,
                    rmdetails:
                        data.rmdetails.length > 0
                            ? data.rmdetails
                                  .filter((rm) => rm.rmid.trim())
                                  .map((rm) => ({
                                      rmid: rm.rmid,
                                      rmname: rm.rmname,
                                  }))
                            : undefined,
                }

                const response = await saveBankGuarantee(request)
                await queryClient.resetQueries({
                    queryKey: queryKeys.bankGuarantees.all,
                })
                feedbackModal.success({
                    title: t(
                        'bankGuarantees.guaranteeCreated',
                        'Bank Guarantee Created'
                    ),
                    message: t(
                        'bankGuarantees.guaranteeCreatedDesc',
                        'Bank guarantee has been created successfully.'
                    ),
                    entityId: response?.bankguaranteeno,
                    entityLabel: t(
                        'bankGuarantees.guaranteeNumber',
                        'Bank Guarantee Number'
                    ),
                    primaryAction: {
                        label: t(
                            'bankGuarantees.viewGuarantee',
                            'View Bank Guarantee'
                        ),
                        path: '/banking/bank-guarantees',
                        useEntityId: true,
                    },
                    secondaryAction: {
                        label: t('common.backToList', 'Back to List'),
                        path: '/banking/bank-guarantees',
                    },
                })
            } catch (error) {
                logger.error(
                    'useSaveBankGuaranteeForm',
                    'Failed to save bank guarantee:',
                    error
                )
                feedbackModal.apiError(error, {
                    title: t('bankGuarantees.saveFailed', 'Failed to Save'),
                    message: t(
                        'bankGuarantees.saveFailedDesc',
                        'Failed to save bank guarantee.'
                    ),
                    onRetry: () => onValid(data),
                })
            }
        },
        [t, queryClient]
    )

    // Handle form submission (page mode + review mode)
    const handleSubmit = useCallback(async () => {
        if (isReviewMode && reviewOnSave) {
            const formData = form.getValues()
            await reviewOnSave(
                patchReviewData(
                    reviewData!,
                    formData as unknown as Record<string, unknown>,
                    undefined,
                    {
                        bankname: 'bankdetails',
                        bankcode: 'bankdetails',
                        branchname: 'bankdetails',
                        branchcode: 'bankdetails',
                        ifsccode: 'bankdetails',
                        customername: 'customerdetails',
                        email: 'customerdetails',
                        mobile: 'customerdetails',
                    }
                )
            )
            return
        }

        // Trigger Zod validation and submit if valid
        const isValid = await form.trigger()
        if (!isValid) {
            toast.error(
                t(
                    'validation.checkHighlightedFields',
                    'Please check the highlighted fields'
                )
            )
            return
        }
        await form.handleSubmit(onValid)()
    }, [form, isReviewMode, reviewOnSave, reviewData, onValid, t])

    // Parsed amount for display
    const parsedLimit = useMemo(() => {
        const limitamount = form.getValues('limitamount')
        const amount = parseFloat(limitamount)
        return isNaN(amount) ? 0 : amount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.watch('limitamount')])

    // ========== RM Repeater Adapter Functions ==========
    // These adapt useFieldArray to match the RMDetailsRepeater component interface

    const addRMEntry = useCallback(() => {
        appendRM({ rmid: '', rmname: '' })
    }, [appendRM])

    const removeRMEntry = useCallback(
        (id: string) => {
            const idx = rmFields.findIndex((f) => f.id === id)
            if (idx >= 0) removeRM(idx)
        },
        [rmFields, removeRM]
    )

    const updateRMEntry = useCallback(
        (id: string, field: 'rmid' | 'rmname', value: string) => {
            const idx = rmFields.findIndex((f) => f.id === id)
            if (idx >= 0) {
                form.setValue(`rmdetails.${idx}.${field}`, value)
            }
        },
        [rmFields, form]
    )

    return {
        // RHF form instance (for FormProvider in component)
        form,

        // Actions
        handleSubmit,

        // Computed values
        parsedLimit,

        // Navigation
        navigate,
        t,

        // RM repeater management (compatible with RMDetailsRepeater interface)
        rmFields,
        addRMEntry,
        removeRMEntry,
        updateRMEntry,
    }
}
