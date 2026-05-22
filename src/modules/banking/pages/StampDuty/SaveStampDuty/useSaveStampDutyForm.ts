/**
 * SaveStampDuty Form Hook
 * Handles all form state, validation, and submission logic
 * Uses React Hook Form + Zod for validation
 */
import { useCallback, useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useCurrency } from '@/store/uiPreferencesStore'
import { queryKeys } from '@/lib/queryClient'
import { getTodayApiFormat } from '@/constants/date'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { patchReviewData } from '@/utils/dataTransformUtils'
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { feedbackModal } from '@/store/feedbackModalStore'
import { stampDutySchema, type StampDutyFormData } from './schema'

// Initial form data
const getInitialFormData = (
    id: string | undefined,
    defaultCurrency: string
): StampDutyFormData => ({
    stampid: id || '',
    stampamount: '',
    stampdutydate: getTodayApiFormat(),
    validfrom: '',
    validtill: '',
    currencycode: defaultCurrency,
    thresholdamount: '',
    certificatenumber: '',
    defacenumber: '',
    lob: '',
    sublob: '',
    productid: '',
    policyid: '',
    endorsementid: '',
    transactiontypecode: '',
})

interface UseSaveStampDutyFormProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    isSaving?: boolean
}

export const useSaveStampDutyForm = (props: UseSaveStampDutyFormProps = {}) => {
    const {
        mode = 'page',
        reviewData,
        onSave: reviewOnSave,
        isSaving: _reviewIsSaving,
    } = props
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/banking/stamp-duty')
    const { id } = useParams<{ id?: string }>()
    const queryClient = useQueryClient()
    const defaultCurrency = useCurrency()

    const isEditMode = Boolean(id)
    const isReviewMode = mode === 'review'

    // React Hook Form with Zod resolver
    const form = useForm<StampDutyFormData>({
        resolver: zodResolver(stampDutySchema),
        defaultValues: getInitialFormData(id, defaultCurrency),
        mode: 'onSubmit',
    })

    const {
        reset,
        getValues,
        formState: { isSubmitting },
    } = form

    // Populate form from reviewData in review mode
    useEffect(() => {
        if (!isReviewMode || !reviewData) return
        const data = reviewData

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

        const param = safeParse(data.param)

        reset({
            stampid: String(data.stampid ?? ''),
            stampamount: String(data.stampamount ?? ''),
            stampdutydate:
                String(data.stampdutydate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            currencycode: String(data.currencycode ?? defaultCurrency),
            validfrom: String(data.validfrom ?? '').split('T')[0],
            validtill: String(data.validtill ?? '').split('T')[0],
            thresholdamount: String(data.thresholdamount ?? ''),
            certificatenumber: String(param.certificatenumber ?? ''),
            defacenumber: String(param.defacenumber ?? ''),
            lob: String(param.lob ?? ''),
            sublob: String(param.sublob ?? ''),
            productid: String(param.productid ?? ''),
            policyid: String(param.policyid ?? ''),
            endorsementid: String(param.endorsementid ?? ''),
            transactiontypecode: String(
                (data.stampselectioncriteria as Record<string, unknown>)
                    ?.transactiontypecode ?? ''
            ),
        })
    }, [isReviewMode, reviewData, reset, defaultCurrency])

    // UI state
    const [showCertificateDetails, setShowCertificateDetails] = useState(false)
    const [showPolicyReference, setShowPolicyReference] = useState(false)

    // Build and send the API payload (reads on-demand via getValues, no subscriptions)
    const submitPayload = useCallback(async () => {
        const values = getValues()
        const payload: Record<string, unknown> = {
            stampid: values.stampid,
            stampamount: parseFloat(values.stampamount),
            stampdutydate: values.stampdutydate,
            currencycode: values.currencycode,
        }

        if (values.validfrom) {
            payload.validfrom = values.validfrom
        }
        if (values.validtill) {
            payload.validtill = values.validtill
        }
        if (values.thresholdamount) {
            payload.thresholdamount = parseFloat(values.thresholdamount)
        }

        const param: Record<string, string> = {}
        if (values.certificatenumber)
            param.certificatenumber = values.certificatenumber
        if (values.defacenumber) param.defacenumber = values.defacenumber
        if (values.lob) param.lob = values.lob
        if (values.sublob) param.sublob = values.sublob
        if (values.productid) param.productid = values.productid
        if (values.policyid) param.policyid = values.policyid
        if (values.endorsementid) param.endorsementid = values.endorsementid

        if (Object.keys(param).length > 0) {
            payload.param = param
        }

        if (values.transactiontypecode) {
            payload.stampselectioncriteria = {
                transactiontypecode: values.transactiontypecode,
            }
        }

        const endpoint = isEditMode
            ? API_ENDPOINTS.STAMP_DUTY?.UPDATE ||
              '/pastransaction/api/UpdateStampDuty'
            : API_ENDPOINTS.STAMP_DUTY?.SAVE ||
              '/pastransaction/api/SaveStampDuty'

        const response = await apiClient.post(endpoint, payload)
        const data = response.data?.response || response.data
        await queryClient.resetQueries({ queryKey: queryKeys.stampDuty.all })
        feedbackModal.success({
            title: t('stampDuty.stampDutySaved', 'Stamp Duty Saved'),
            message: t(
                'stampDuty.stampDutySavedDesc',
                'Stamp duty record has been saved successfully.'
            ),
            entityId: data?.stampid,
            entityLabel: t('stampDuty.stampId', 'Stamp ID'),
            primaryAction: {
                label: t('stampDuty.viewStampDuty', 'View Stamp Duty'),
                path: '/banking/stamp-duty',
                useEntityId: true,
            },
            secondaryAction: {
                label: t('common.backToList', 'Back to List'),
                path: '/banking/stamp-duty',
            },
        })
    }, [getValues, isEditMode, t, queryClient])

    // Submit handler
    const handleSubmit = useCallback(async () => {
        // Review mode: bypass validation, patch and save
        if (isReviewMode && reviewOnSave) {
            await reviewOnSave(
                patchReviewData(
                    reviewData!,
                    getValues() as unknown as Record<string, unknown>
                )
            )
            return
        }

        // Normal mode: validate via RHF + Zod, then submit
        await form.handleSubmit(
            async () => {
                try {
                    await submitPayload()
                } catch (error) {
                    logger.error(
                        'useSaveStampDutyForm',
                        'Failed to save stamp duty:',
                        error
                    )
                    feedbackModal.apiError(error, {
                        title: t('stampDuty.saveFailed', 'Failed to Save'),
                        message: t(
                            'stampDuty.saveFailedDesc',
                            'Failed to save stamp duty.'
                        ),
                        onRetry: handleSubmit,
                    })
                }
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
        getValues,
        isReviewMode,
        reviewOnSave,
        reviewData,
        submitPayload,
        t,
    ])

    return {
        // Form instance (for FormProvider + useWatch in consumers)
        form,

        // Form state
        isSubmitting,

        // UI state
        showCertificateDetails,
        setShowCertificateDetails,
        showPolicyReference,
        setShowPolicyReference,

        // Computed values
        isEditMode,

        // Actions
        handleSubmit,
        goBack,
        navigate,
        t,
    }
}
