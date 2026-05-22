/**
 * SaveCreditLine Form Hook
 * Uses React Hook Form + Zod for form state, validation, and submission
 */
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'

import { getTodayApiFormat, formatApiDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { queryKeys } from '@/lib/queryClient'
import { feedbackModal } from '@/store/feedbackModalStore'
import { useCurrency } from '@/store/uiPreferencesStore'
import type { SaveCreditLineRequest } from '@/types/financialInstruments.types'
import { patchReviewData } from '@/utils/dataTransformUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { saveCreditLine } from '@modules/banking/services/financialInstrumentsService'

import { PARTY_TYPES } from './constants'
import { creditLineSchema, type CreditLineFormData } from './schema'
import type { PartyType } from './types'

// Calculate default expiry date (1 year from today)
const getDefaultExpiryDate = (): string => {
    const date = new Date()
    date.setFullYear(date.getFullYear() + 1)
    return formatApiDate(date)
}

// Default form values
const getDefaultValues = (defaultCurrency: string): CreditLineFormData => ({
    partyid: '',
    partyname: '',
    partytype: '',
    contactnumber: '',
    email: '',
    sanctionedlimit: '',
    effectivedate: getTodayApiFormat(),
    expirydate: getDefaultExpiryDate(),
    currencycode: defaultCurrency,
    interestrate: '',
    paymentterms: '',
    collateraldetails: '',
    remarks: '',
    rmdetails: [],
})

interface UseSaveCreditLineFormProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    isSaving?: boolean
}

export const useSaveCreditLineForm = (
    props: UseSaveCreditLineFormProps = {}
) => {
    const { mode = 'page', reviewData, onSave: reviewOnSave } = props
    const isReviewMode = mode === 'review'
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const defaultCurrency = useCurrency()

    // React Hook Form with Zod validation
    const form = useForm<CreditLineFormData>({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        resolver: zodResolver(creditLineSchema) as any,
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

        const customerDetails = safeParse(reviewData.customerdetails)
        const collateralDetails = safeParse(reviewData.collateraldetails)

        const rmItems = Array.isArray(reviewData.rmdetails)
            ? (reviewData.rmdetails as Array<Record<string, unknown>>).map(
                  (rm) => ({
                      rmid: String(rm.rmid ?? ''),
                      rmname: String(rm.rmname ?? ''),
                  })
              )
            : []

        form.reset({
            partytype: String(reviewData.customertype ?? ''),
            partyid: String(reviewData.customerid ?? ''),
            partyname: String(customerDetails.customername ?? ''),
            sanctionedlimit: String(reviewData.limitamount ?? ''),
            effectivedate:
                String(reviewData.startdate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            expirydate: String(reviewData.enddate ?? '').split('T')[0],
            currencycode: String(reviewData.currencycode ?? defaultCurrency),
            collateraldetails: String(
                collateralDetails.collateraldescription ?? ''
            ),
            interestrate: String(reviewData.interestrate ?? ''),
            paymentterms: String(reviewData.paymentterms ?? ''),
            contactnumber: String(reviewData.contactnumber ?? ''),
            email: String(reviewData.email ?? customerDetails.email ?? ''),
            remarks: String(reviewData.remarks ?? ''),
            rmdetails: rmItems,
        })
    }, [isReviewMode, reviewData, form, defaultCurrency])

    // Submit handler — called with validated data from Zod
    const onValid = useCallback(
        async (data: CreditLineFormData) => {
            try {
                const request: SaveCreditLineRequest = {
                    customertype: data.partytype === 'CUST' ? 'INDI' : 'CORP',
                    customerid: data.partyid,
                    limitamount: parseFloat(data.sanctionedlimit),
                    currencycode: data.currencycode,
                    startdate: data.effectivedate,
                    enddate: data.expirydate,
                    paymentduedate: data.expirydate,
                    customerdetails: {
                        customername: data.partyname || undefined,
                    },
                    collateraldetails: data.collateraldetails
                        ? {
                              collateraldescription: data.collateraldetails,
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

                const response = await saveCreditLine(request)
                await queryClient.resetQueries({
                    queryKey: queryKeys.creditLines.all,
                })
                feedbackModal.success({
                    title: t(
                        'creditLines.creditLineCreated',
                        'Credit Line Created'
                    ),
                    message: t(
                        'creditLines.creditLineCreatedDesc',
                        'Credit line has been created successfully.'
                    ),
                    entityId: response?.creditlineaccountno,
                    entityLabel: t(
                        'creditLines.accountNumber',
                        'Account Number'
                    ),
                    primaryAction: {
                        label: t(
                            'creditLines.viewCreditLine',
                            'View Credit Line'
                        ),
                        path: '/banking/credit-lines',
                        useEntityId: true,
                    },
                    secondaryAction: {
                        label: t('common.backToList', 'Back to List'),
                        path: '/banking/credit-lines',
                    },
                })
            } catch (error) {
                logger.error(
                    'useSaveCreditLineForm',
                    'Failed to save credit line:',
                    error
                )
                feedbackModal.apiError(error, {
                    title: t('creditLines.saveFailed', 'Failed to Save'),
                    message: t(
                        'creditLines.saveFailedDesc',
                        'Failed to save credit line.'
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
            const patched = patchReviewData(
                reviewData!,
                formData as unknown as Record<string, unknown>,
                {
                    partytype: 'customertype',
                    partyid: 'customerid',
                    partyname: 'customername',
                    sanctionedlimit: 'limitamount',
                    effectivedate: 'startdate',
                    expirydate: 'enddate',
                    collateraldetails: 'collateraldescription',
                },
                {
                    partyname: 'customerdetails',
                    email: 'customerdetails',
                }
            )

            // Apply customertype value transformation
            if (patched.customertype !== undefined) {
                patched.customertype =
                    formData.partytype === 'CUST' ? 'INDI' : 'CORP'
            }

            // Sync paymentduedate with expirydate
            if (patched.paymentduedate !== undefined) {
                patched.paymentduedate = formData.expirydate
            }

            await reviewOnSave(patched)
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
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await form.handleSubmit(onValid as any)()
    }, [form, isReviewMode, reviewOnSave, reviewData, onValid, t])

    // Parsed amount for display
    const parsedLimit = useMemo(() => {
        const sanctionedlimit = form.getValues('sanctionedlimit')
        const amount = parseFloat(sanctionedlimit)
        return isNaN(amount) ? 0 : amount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.watch('sanctionedlimit')])

    // Get party type label
    const getPartyTypeLabel = useCallback((type: PartyType | '') => {
        if (!type) return '-'
        return PARTY_TYPES.find((pt) => pt.value === type)?.label || type
    }, [])

    // ========== RM Repeater Adapter Functions ==========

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
        getPartyTypeLabel,

        // Navigation
        navigate,
        t,

        // RM repeater management
        rmFields,
        addRMEntry,
        removeRMEntry,
        updateRMEntry,
    }
}
