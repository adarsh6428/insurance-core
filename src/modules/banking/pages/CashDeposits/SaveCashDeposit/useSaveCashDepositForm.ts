/**
 * SaveCashDeposit Form Hook
 * Handles all form state, validation, and submission logic
 */
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { decryptFromUrl } from '@/hooks/useSecureUrl'
import { queryKeys } from '@/lib/queryClient'
import { useUpdatableProperties } from '@/services/configService'
import { feedbackModal } from '@/store/feedbackModalStore'
import { useCurrency } from '@/store/uiPreferencesStore'
import type {
    SaveCashDepositRequest,
    CashDeposit,
    AccountType as ServiceAccountType,
    InstrumentStatus,
    FinancialAccountLimit,
} from '@/types/financialInstruments.types'
import { patchReviewData } from '@/utils/dataTransformUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import {
    saveCashDeposit,
    getCashDepositById,
    updateCashDeposit,
} from '@modules/banking/services/financialInstrumentsService'
import {
    createLimit,
    updateLimit,
    deleteLimit,
} from '@modules/banking/services/limitService'

import { ACCOUNT_TYPES } from './constants'
import type { CashDepositFormData } from './schema'
import type { FormData, FormErrors, AccountType, RMDetail } from './types'

type SubmitMode = 'with-limit' | 'without-limit'

// Initial form data
const getInitialFormData = (defaultCurrency: string): FormData => ({
    accounttype: '' as AccountType,
    agentid: '',
    agentname: '',
    customerid: '',
    customername: '',
    customertype: '',
    financierid: '',
    financiername: '',
    pan: '',
    effectivedate: getTodayApiFormat(),
    enddate: '',
    currencycode: defaultCurrency,
    limitamount: '',
    thresholdamount: '',
    intermediaryid: '',
    intermediaryname: '',
    rmdetails: [],
})

interface UseSaveCashDepositFormProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    isSaving?: boolean
}

export const useSaveCashDepositForm = (
    props: UseSaveCashDepositFormProps = {}
) => {
    const {
        mode = 'page',
        reviewData,
        onSave: reviewOnSave,
        isSaving: _reviewIsSaving,
    } = props
    const isReviewMode = mode === 'review'
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const defaultCurrency = useCurrency()
    const queryClient = useQueryClient()

    // Edit mode detection from URL params
    const editParam = searchParams.get('edit')
    const editAccountTypeParam = searchParams.get('type') as AccountType | null
    const [editAccountNo, setEditAccountNo] = useState<string | null>(null)
    const [editAccountType, setEditAccountType] =
        useState<ServiceAccountType | null>(null)
    const [isEditMode, setIsEditMode] = useState(false)
    const [initialLoading, setInitialLoading] = useState(false)
    // Store deposit status for edit mode (determines which fields are editable)
    const [depositStatus, setDepositStatus] = useState<
        InstrumentStatus | undefined
    >(undefined)

    // State for limit modal flow (legacy - kept for backward compatibility)
    const [showLimitModal, setShowLimitModal] = useState(false)
    // State for inline limit section (create mode)
    const [limitSectionCollapsed, setLimitSectionCollapsed] = useState(false)
    // State for existing limits (when editing)
    const [existingLimits, setExistingLimits] = useState<any[]>([])
    // Pending limits to be saved with the main form (accumulate locally before submit)
    const [pendingLimits, setPendingLimits] = useState<FinancialAccountLimit[]>(
        []
    )
    // Ref to always access the latest pendingLimits in callbacks (avoids stale closure)
    const pendingLimitsRef = useRef<FinancialAccountLimit[]>(pendingLimits)
    pendingLimitsRef.current = pendingLimits

    // Ref-based lock to prevent duplicate API calls on rapid double-click (avoids stale closure on isSubmitting state)
    const isSubmittingRef = useRef(false)

    // Get updatable properties config for edit mode only
    const {
        isFieldEditable: checkFieldEditable,
        hasEditableFields,
        isLoading: loadingEditableConfig,
    } = useUpdatableProperties(
        'CashDeposit',
        {
            status: depositStatus,
        },
        { enabled: isEditMode }
    )

    // Field editability check - in create mode all fields are editable, in edit mode use config
    const isFieldEditable = useCallback(
        (fieldKey: string): boolean => {
            if (!isEditMode) return true // All fields editable in create mode
            return checkFieldEditable(fieldKey)
        },
        [isEditMode, checkFieldEditable]
    )

    // ============ REACT HOOK FORM ============
    // No zodResolver — validation uses t() for i18n, done manually via validateForm()
    const form = useForm<CashDepositFormData>({
        defaultValues: getInitialFormData(defaultCurrency),
        mode: 'onSubmit',
    })

    const [isSubmitting, setIsSubmitting] = useState(false)

    // ============ MANUAL VALIDATION (i18n-aware) ============
    const validateForm = useCallback((): boolean => {
        form.clearErrors()
        const data = form.getValues()
        let hasErrors = false

        const setErr = (field: keyof CashDepositFormData, msg: string) => {
            form.setError(field, { type: 'manual', message: msg })
            hasErrors = true
        }

        const required = t('validation.required', 'This field is required')

        if (data.accounttype === 'ACD') {
            if (!data.agentid.trim()) setErr('agentid', required)
            if (!data.agentname.trim()) setErr('agentname', required)
        } else if (data.accounttype === 'CCD') {
            if (!data.customerid.trim()) setErr('customerid', required)
            if (!data.customername.trim()) setErr('customername', required)
            if (!data.intermediaryid.trim()) setErr('intermediaryid', required)
            if (!data.intermediaryname.trim())
                setErr('intermediaryname', required)
        } else if (data.accounttype === 'FCD') {
            if (!data.financierid.trim()) setErr('financierid', required)
            if (!data.financiername.trim()) setErr('financiername', required)
            if (!data.intermediaryid.trim()) setErr('intermediaryid', required)
            if (!data.intermediaryname.trim())
                setErr('intermediaryname', required)
        }

        if (!data.effectivedate) setErr('effectivedate', required)

        if (data.limitamount && parseFloat(data.limitamount) < 0)
            setErr(
                'limitamount',
                t('validation.positiveAmount', 'Please enter a valid amount')
            )

        return !hasErrors
    }, [form, t])

    // Convenience aliases for form operations used throughout this hook
    const updateField = useCallback(
        (field: keyof CashDepositFormData | string, value: unknown) => {
            form.setValue(field as keyof CashDepositFormData, value as never)
        },
        [form]
    )

    const updateFields = useCallback(
        (updates: Partial<CashDepositFormData> | Partial<FormData>) => {
            for (const [key, value] of Object.entries(updates)) {
                form.setValue(key as keyof CashDepositFormData, value as never)
            }
        },
        [form]
    )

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

    // Helper function to populate form from cash deposit
    const populateFormFromDeposit = useCallback(
        (deposit: CashDeposit) => {
            const holderDetails = deposit.accountholderdetails || {}

            // Store the deposit status for editable field config
            setDepositStatus(deposit.status)

            updateFields({
                accounttype: deposit.accounttype as AccountType,
                agentid: holderDetails.agentid || '',
                agentname: holderDetails.agentname || '',
                customerid: holderDetails.customerid || '',
                customername: holderDetails.customername || '',
                customertype: holderDetails.customertype ?? '',
                financierid: holderDetails.financierid || '',
                financiername: holderDetails.financiername || '',
                pan:
                    deposit.accounttype === 'ACD'
                        ? holderDetails.agentpan || ''
                        : deposit.accounttype === 'CCD'
                          ? holderDetails.customerpan || ''
                          : deposit.accounttype === 'FCD'
                            ? holderDetails.financierpan || ''
                            : '',
                effectivedate:
                    deposit.startdate?.split('T')[0] || getTodayApiFormat(),
                enddate: deposit.enddate?.split('T')[0] || '',
                currencycode: deposit.currencycode ?? '',
                limitamount: deposit.limitamount
                    ? String(deposit.limitamount)
                    : '',
                thresholdamount: deposit.thresholdamount
                    ? String(deposit.thresholdamount)
                    : '',
                intermediaryid:
                    deposit.intermediarydetails?.intermediaryid || '',
                intermediaryname:
                    deposit.intermediarydetails?.intermediaryname || '',
                rmdetails: Array.isArray(deposit.rmdetails)
                    ? deposit.rmdetails.map(
                          (
                              rm: { rmid: string; rmname: string },
                              idx: number
                          ) => ({
                              id: `rm_${Date.now()}_${idx}`,
                              rmid: rm.rmid || '',
                              rmname: rm.rmname || '',
                          })
                      )
                    : deposit.rmdetails?.rmid
                      ? [
                            {
                                id: `rm_${Date.now()}`,
                                rmid: deposit.rmdetails.rmid,
                                rmname: deposit.rmdetails.rmname || '',
                            },
                        ]
                      : [],
            })

            // Store existing limits for display/editing
            if (deposit.limits && deposit.limits.length > 0) {
                setExistingLimits(deposit.limits)
            }
        },
        [updateFields]
    )

    // Populate form from reviewData in review mode
    // Note: nested fields (accountholderdetails, intermediarydetails) may be JSON strings or objects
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

        // Safe parse array: handles both JSON strings and already-parsed arrays
        const safeParseArray = (
            val: unknown
        ): Array<Record<string, unknown>> => {
            if (!val) return []
            if (Array.isArray(val)) return val as Array<Record<string, unknown>>
            if (typeof val === 'string') {
                try {
                    const parsed = JSON.parse(val)
                    if (Array.isArray(parsed)) return parsed
                } catch {
                    /* ignore */
                }
            }
            return []
        }

        const holder = safeParse(reviewData.accountholderdetails)
        const intermediary = safeParse(reviewData.intermediarydetails)
        const rmArr = safeParseArray(reviewData.rmdetails)

        const reviewAccountType = String(reviewData.accounttype ?? '')
        const reviewPan =
            reviewAccountType === 'ACD'
                ? String(holder.agentpan ?? '')
                : reviewAccountType === 'CCD'
                  ? String(holder.customerpan ?? '')
                  : reviewAccountType === 'FCD'
                    ? String(holder.financierpan ?? '')
                    : ''

        updateFields({
            accounttype: reviewAccountType as AccountType,
            agentid: String(holder.agentid ?? ''),
            agentname: String(holder.agentname ?? ''),
            customerid: String(holder.customerid ?? ''),
            customername: String(holder.customername ?? ''),
            customertype: String(
                holder.customertype ?? ''
            ) as FormData['customertype'],
            financierid: String(holder.financierid ?? ''),
            financiername: String(holder.financiername ?? ''),
            pan: reviewPan,
            effectivedate:
                String(reviewData.effectivedate ?? '').split('T')[0] ||
                getTodayApiFormat(),
            enddate: String(reviewData.enddate ?? '').split('T')[0],
            currencycode: String(reviewData.currencycode ?? ''),
            limitamount: String(reviewData.limitamount ?? ''),
            thresholdamount: String(reviewData.thresholdamount ?? ''),
            intermediaryid: String(intermediary.intermediaryid ?? ''),
            intermediaryname: String(intermediary.intermediaryname ?? ''),
            rmdetails:
                rmArr.length > 0
                    ? rmArr.map((rm, idx) => ({
                          id: `rm_${Date.now()}_${idx}`,
                          rmid: String(rm.rmid ?? ''),
                          rmname: String(rm.rmname ?? ''),
                      }))
                    : [],
        })

        // Load existing limits from reviewData into pendingLimits so they appear in the Limit Configuration section
        // financialaccountlimit may be a JSON string (from backend inputstring) or an already-parsed array
        let limitArr: Array<Record<string, unknown>> | null = null
        const rawLimits = reviewData.financialaccountlimit
        if (Array.isArray(rawLimits)) {
            limitArr = rawLimits as Array<Record<string, unknown>>
        } else if (typeof rawLimits === 'string' && rawLimits.trim()) {
            try {
                const parsed = JSON.parse(rawLimits)
                if (Array.isArray(parsed)) limitArr = parsed
            } catch {
                /* ignore */
            }
        }

        if (limitArr && limitArr.length > 0) {
            const limits = limitArr.map(
                (l) =>
                    ({
                        accounttype: String(
                            l.accounttype ?? reviewData.accounttype ?? ''
                        ),
                        limitamount:
                            typeof l.limitamount === 'number'
                                ? l.limitamount
                                : parseFloat(String(l.limitamount ?? '0')) || 0,
                        limitutilisationtype: String(
                            l.limitutilisationtype ?? ''
                        ),
                        currencycode: String(
                            l.currencycode ?? reviewData.currencycode ?? ''
                        ),
                        startdate: String(l.startdate ?? '').split('T')[0],
                        enddate: l.enddate
                            ? String(l.enddate).split('T')[0]
                            : undefined,
                        lob: l.lob ? String(l.lob) : undefined,
                        sublob: l.sublob ? String(l.sublob) : undefined,
                        productid: l.productid
                            ? Number(l.productid)
                            : undefined,
                        policyid: l.policyid ? String(l.policyid) : undefined,
                        reference:
                            l.reference &&
                            typeof l.reference === 'object' &&
                            Object.keys(l.reference as Record<string, unknown>)
                                .length > 0
                                ? (l.reference as FinancialAccountLimit['reference'])
                                : undefined,
                    }) as FinancialAccountLimit
            )
            setPendingLimits(limits)
        }
    }, [isReviewMode, reviewData, updateFields])

    // Decrypt edit param and load existing cash deposit
    useEffect(() => {
        const loadExistingDeposit = async () => {
            if (!editParam || !editAccountTypeParam || isReviewMode) return

            setInitialLoading(true)
            try {
                // Decrypt the account number from URL
                const decrypted = await decryptFromUrl(editParam)
                if (!decrypted) {
                    toast.error(
                        t('common.invalidLink', 'Invalid or expired link')
                    )
                    navigate('/banking/cash-deposits')
                    return
                }

                const accountNo = String(decrypted)
                setEditAccountNo(accountNo)
                setEditAccountType(editAccountTypeParam as ServiceAccountType)
                setIsEditMode(true)

                // Fetch the cash deposit data with limits
                const deposit = await getCashDepositById(
                    accountNo,
                    editAccountTypeParam as ServiceAccountType,
                    {
                        ACCOUNTDETAILS: {},
                        ACCOUNTHOLDERDETAILS: {},
                        INTERMEDIARYDETAILS: {},
                        RMDETAILS: {},
                        LIMIT: { LIMITDETAILS: {} },
                    }
                )

                if (!deposit) {
                    toast.error(t('common.notFound', 'Account not found'))
                    navigate('/banking/cash-deposits')
                    return
                }

                // Populate form with existing data
                populateFormFromDeposit(deposit)
            } catch (error) {
                logger.error(
                    'useSaveCashDepositForm',
                    'Failed to load cash deposit for editing:',
                    error
                )
                toast.error(t('common.loadError', 'Failed to load account'))
                navigate('/banking/cash-deposits')
            } finally {
                setInitialLoading(false)
            }
        }

        loadExistingDeposit()
    }, [editParam, editAccountTypeParam, navigate, t, populateFormFromDeposit])

    // Handle account type change
    const handleAccountTypeChange = useCallback(
        (type: AccountType) => {
            updateFields({ accounttype: type, pan: '' } as Partial<FormData>)
            form.clearErrors()
        },
        [updateFields, form]
    )

    // Build the save request from form data
    const buildSaveRequest = useCallback(
        (
            _limit?: FinancialAccountLimit,
            allPendingLimits?: FinancialAccountLimit[]
        ): SaveCashDepositRequest => {
            // Build account holder details based on account type
            const accountholderdetails: SaveCashDepositRequest['accountholderdetails'] =
                {}

            // Add type-specific details
            if (formData.accounttype === 'ACD') {
                accountholderdetails.agentid = formData.agentid
                accountholderdetails.agentname = formData.agentname
                if (formData.pan) accountholderdetails.agentpan = formData.pan
            } else if (formData.accounttype === 'CCD') {
                accountholderdetails.customerid = formData.customerid
                accountholderdetails.customername = formData.customername
                if (formData.customertype) {
                    accountholderdetails.customertype =
                        formData.customertype as Exclude<
                            FormData['customertype'],
                            ''
                        >
                }
                if (formData.pan)
                    accountholderdetails.customerpan = formData.pan
            } else if (formData.accounttype === 'FCD') {
                accountholderdetails.financierid = formData.financierid
                accountholderdetails.financiername = formData.financiername
                if (formData.pan)
                    accountholderdetails.financierpan = formData.pan
            }

            // Build intermediary details (required for CCD/FCD)
            const intermediarydetails =
                (formData.accounttype === 'CCD' ||
                    formData.accounttype === 'FCD') &&
                formData.intermediaryid
                    ? {
                          intermediaryid: formData.intermediaryid,
                          intermediaryname: formData.intermediaryname,
                      }
                    : undefined

            return {
                accounttype: formData.accounttype as AccountType,
                effectivedate: formData.effectivedate,
                enddate: formData.enddate || undefined,
                currencycode: formData.currencycode,
                limitamount: formData.limitamount
                    ? parseFloat(formData.limitamount)
                    : undefined,
                thresholdamount: formData.thresholdamount
                    ? parseFloat(formData.thresholdamount)
                    : undefined,
                accountholderdetails,
                intermediarydetails,
                rmdetails:
                    formData.rmdetails.length > 0
                        ? formData.rmdetails
                              .filter((rm) => rm.rmid.trim())
                              .map((rm) => ({
                                  rmid: rm.rmid,
                                  rmname: rm.rmname,
                              }))
                        : undefined,
                // financialaccountlimit is now a flat array of limit objects
                // Filter out limitamount/currencycode for ALIM type (backend rejects them)
                financialaccountlimit:
                    allPendingLimits && allPendingLimits.length > 0
                        ? allPendingLimits.map((limit) => {
                              const isALIM =
                                  limit.limitutilisationtype?.toUpperCase() ===
                                  'ALIM'
                              if (isALIM) {
                                  const { limitamount, currencycode, ...rest } =
                                      limit
                                  return rest as FinancialAccountLimit
                              }
                              return limit
                          })
                        : undefined,
            }
        },
        [formData]
    )

    // Internal save function - savePendingLimitsRef will be set after savePendingLimits is defined
    const savePendingLimitsRef = useRef<
        () => Promise<{ success: boolean; errors?: string[] }>
    >(() => Promise.resolve({ success: true }))

    const performSave = useCallback(
        async (
            mode: SubmitMode,
            limit?: FinancialAccountLimit,
            allLimits?: FinancialAccountLimit[]
        ) => {
            isSubmittingRef.current = true
            setIsSubmitting(true)
            try {
                const request = buildSaveRequest(limit, allLimits)

                let response
                if (isEditMode && editAccountNo && editAccountType) {
                    // Update existing cash deposit
                    response = await updateCashDeposit(
                        editAccountNo,
                        editAccountType,
                        request
                    )

                    // Save any pending limit changes using ref to avoid circular dependency
                    const limitResult = await savePendingLimitsRef.current()
                    if (!limitResult.success) {
                        logger.warn(
                            'useSaveCashDepositForm',
                            'Some limit changes failed:',
                            limitResult.errors
                        )
                    }

                    // Invalidate cache so list shows updated data
                    await queryClient.resetQueries({
                        queryKey: queryKeys.cashDeposits.all,
                    })

                    setShowLimitModal(false)
                    feedbackModal.success({
                        title: t(
                            'cashDeposits.accountUpdated',
                            'Account Updated'
                        ),
                        message: t(
                            'cashDeposits.accountUpdatedDesc',
                            'Cash deposit account has been updated successfully.'
                        ),
                        entityId:
                            response?.cashdepositaccountno || editAccountNo,
                        entityLabel: t(
                            'cashDeposits.accountNumber',
                            'Account Number'
                        ),
                        primaryAction: {
                            label: t(
                                'cashDeposits.viewAccount',
                                'View Account'
                            ),
                            path: '/banking/cash-deposits',
                            useEntityId: true,
                            context: {
                                accounttype:
                                    editAccountType || formData.accounttype,
                            },
                        },
                        secondaryAction: {
                            label: t('common.backToList', 'Back to List'),
                            path: '/banking/cash-deposits',
                        },
                    })
                } else {
                    // Create new cash deposit
                    response = await saveCashDeposit(request)
                    // Invalidate cache so list shows new data
                    await queryClient.resetQueries({
                        queryKey: queryKeys.cashDeposits.all,
                    })
                    setShowLimitModal(false)
                    feedbackModal.success({
                        title: t(
                            'cashDeposits.accountCreated',
                            'Account Created'
                        ),
                        message: t(
                            'cashDeposits.accountCreatedDesc',
                            'Cash deposit account has been created successfully.'
                        ),
                        entityId: response?.cashdepositaccountno,
                        entityLabel: t(
                            'cashDeposits.accountNumber',
                            'Account Number'
                        ),
                        primaryAction: {
                            label: t(
                                'cashDeposits.viewAccount',
                                'View Account'
                            ),
                            path: '/banking/cash-deposits',
                            useEntityId: true,
                            context: { accounttype: formData.accounttype },
                        },
                        secondaryAction: {
                            label: t('common.backToList', 'Back to List'),
                            path: '/banking/cash-deposits',
                        },
                    })
                }
            } catch (error) {
                logger.error(
                    'useSaveCashDepositForm',
                    'Failed to save cash deposit:',
                    error
                )
                feedbackModal.apiError(error, {
                    title: t('cashDeposits.saveFailed', 'Failed to Save'),
                    message: t(
                        'cashDeposits.saveFailedDesc',
                        'Failed to save cash deposit account.'
                    ),
                    onRetry: () => performSave(mode, limit),
                })
            } finally {
                isSubmittingRef.current = false
                setIsSubmitting(false)
            }
        },
        [buildSaveRequest, t, isEditMode, editAccountNo, editAccountType]
    )

    // Helper to format pending limits for the API payload
    const formatLimitsForApi = useCallback(
        (limits: FinancialAccountLimit[]): FinancialAccountLimit[] => {
            return limits.map((pl) => ({
                accounttype: 'CD',
                limitamount: pl.limitamount ?? 0,
                limitutilisationtype: pl.limitutilisationtype,
                currencycode: pl.currencycode || formData.currencycode,
                startdate: pl.startdate,
                enddate: pl.enddate || undefined,
                lob: pl.lob || undefined,
                sublob: pl.sublob || undefined,
                productid: pl.productid || undefined,
                policyid: pl.policyid || undefined,
                reference: pl.reference || undefined,
            }))
        },
        [formData.currencycode]
    )

    // Handle form submission - validates and saves directly with any pending limits
    // Uses pendingLimitsRef to always access the latest state (avoids stale closure issues)
    const handleSubmit = useCallback(async () => {
        // Guard against duplicate submissions (e.g. rapid double-click)
        // Use ref instead of isSubmitting state to avoid stale closure
        if (isSubmittingRef.current) return

        // Read the latest pendingLimits via ref to avoid stale closure
        const currentLimits = pendingLimitsRef.current

        if (isReviewMode && reviewOnSave) {
            isSubmittingRef.current = true
            try {
                const patched = patchReviewData(
                    reviewData!,
                    formData as unknown as Record<string, unknown>,
                    undefined, // keyMap
                    {
                        // accountholderdetails: customer/agent/financier fields don't share "accountholder" prefix
                        customerid: 'accountholderdetails',
                        customername: 'accountholderdetails',
                        customertype: 'accountholderdetails',
                        agentid: 'accountholderdetails',
                        agentname: 'accountholderdetails',
                        financierid: 'accountholderdetails',
                        financiername: 'accountholderdetails',
                        // intermediarydetails: match prefix already, but be explicit
                        intermediaryid: 'intermediarydetails',
                        intermediaryname: 'intermediarydetails',
                    }
                )

                // pan is a shared flat field mapped to different keys per account type —
                // patchReviewData cannot handle this rename, so we set it explicitly here
                if (formData.pan) {
                    const holderDetails =
                        (patched.accountholderdetails as Record<
                            string,
                            unknown
                        >) ?? {}
                    if (formData.accounttype === 'ACD')
                        holderDetails.agentpan = formData.pan
                    else if (formData.accounttype === 'CCD')
                        holderDetails.customerpan = formData.pan
                    else if (formData.accounttype === 'FCD')
                        holderDetails.financierpan = formData.pan
                    patched.accountholderdetails = holderDetails
                }

                // pendingLimits contains all limits (loaded from reviewData + any user additions/edits)
                if (currentLimits.length > 0) {
                    patched.financialaccountlimit =
                        formatLimitsForApi(currentLimits)
                }
                // else: no limits — don't override what patchReviewData produced

                await reviewOnSave(patched)
            } finally {
                isSubmittingRef.current = false
            }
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

        if (isEditMode) {
            // In edit mode, save directly (limits are managed inline)
            performSave('without-limit')
        } else {
            // In create mode, save with pending limits (inline flow)
            if (currentLimits.length > 0) {
                performSave(
                    'with-limit',
                    undefined,
                    formatLimitsForApi(currentLimits)
                )
            } else {
                performSave('without-limit')
            }
        }
    }, [
        form,
        t,
        isEditMode,
        performSave,
        formData,
        isReviewMode,
        reviewOnSave,
        reviewData,
        formatLimitsForApi,
    ])

    // Handle save with limit (legacy modal mode)
    const handleSaveWithLimit = useCallback(
        (limit: FinancialAccountLimit) => {
            performSave('with-limit', limit)
        },
        [performSave]
    )

    // Handle save without limit (skip - legacy modal mode)
    const handleSaveWithoutLimit = useCallback(() => {
        performSave('without-limit')
    }, [performSave])

    // Add limit to pending list (inline mode for create)
    const addPendingLimit = useCallback(
        (limit: FinancialAccountLimit) => {
            setPendingLimits((prev) => [...prev, limit])
            toast.success(t('cashDeposits.limitAdded', 'Limit added'))
        },
        [t]
    )

    // Remove limit from pending list (inline mode for create)
    const removePendingLimit = useCallback(
        (index: number) => {
            setPendingLimits((prev) => prev.filter((_, i) => i !== index))
            toast.success(t('cashDeposits.limitRemoved', 'Limit removed'))
        },
        [t]
    )

    // Update limit in pending list (inline mode for create)
    const updatePendingLimit = useCallback(
        (index: number, limit: FinancialAccountLimit) => {
            setPendingLimits((prev) => {
                const updated = [...prev]
                updated[index] = limit
                return updated
            })
            toast.success(t('cashDeposits.limitUpdated', 'Limit updated'))
        },
        [t]
    )

    // Toggle limit section collapse
    const toggleLimitSection = useCallback(() => {
        setLimitSectionCollapsed((prev) => !prev)
    }, [])

    // Close limit modal
    const closeLimitModal = useCallback(() => {
        setShowLimitModal(false)
    }, [])

    // Parsed amount for display
    const parsedLimit = useMemo(() => {
        const amount = parseFloat(formData.limitamount)
        return isNaN(amount) ? 0 : amount
    }, [formData.limitamount])

    // Get account holder name for summary
    const getAccountHolderName = useCallback(() => {
        if (formData.accounttype === 'ACD') return formData.agentname
        if (formData.accounttype === 'CCD') return formData.customername
        if (formData.accounttype === 'FCD') return formData.financiername
        return ''
    }, [
        formData.accounttype,
        formData.agentname,
        formData.customername,
        formData.financiername,
    ])

    // Get account type label
    const getAccountTypeLabel = useCallback(() => {
        return (
            ACCOUNT_TYPES.find((at) => at.value === formData.accounttype)
                ?.label || '-'
        )
    }, [formData.accounttype])

    // ========== Limit Management Functions (Edit Mode) ==========

    // Refresh limits from API
    const refreshLimits = useCallback(async () => {
        if (!editAccountNo || !editAccountType) return

        try {
            const deposit = await getCashDepositById(
                editAccountNo,
                editAccountType,
                {
                    LIMIT: { LIMITDETAILS: {} },
                }
            )
            if (deposit?.limits) {
                setExistingLimits(deposit.limits)
            }
        } catch (error) {
            logger.error(
                'useSaveCashDepositForm',
                'Failed to refresh limits:',
                error
            )
        }
    }, [editAccountNo, editAccountType])

    // State for tracking limits to delete in edit mode
    const [limitsToDelete, setLimitsToDelete] = useState<string[]>([])

    // Get combined display limits (existing - to delete + pending)
    const displayLimits = useMemo(() => {
        const filteredExisting = existingLimits
            .filter((l) => !limitsToDelete.includes(l.financialaccountlimitno))
            .map((l) => ({ ...l, _isExisting: true }))

        // Filter out pending updates for limits that are still in existing
        const pendingNew = pendingLimits.filter((p) => !p._isUpdate)
        const pendingUpdates = pendingLimits.filter((p) => p._isUpdate)

        // Apply updates to existing limits
        const updatedExisting = filteredExisting.map((existing) => {
            const update = pendingUpdates.find(
                (p) => p._updateId === existing.financialaccountlimitno
            )
            return update
                ? { ...existing, ...update, _hasUpdate: true }
                : existing
        })

        return [...updatedExisting, ...pendingNew]
    }, [existingLimits, pendingLimits, limitsToDelete])

    // Check if there are pending changes
    const hasPendingLimitChanges = useMemo(() => {
        return pendingLimits.length > 0 || limitsToDelete.length > 0
    }, [pendingLimits, limitsToDelete])

    // Save all pending limit changes to server
    const savePendingLimits = useCallback(async () => {
        if (!editAccountNo || !editAccountType) return { success: true }

        const errors: string[] = []

        try {
            // 1. Delete marked limits
            for (const limitNo of limitsToDelete) {
                const success = await deleteLimit(limitNo)
                if (!success) {
                    errors.push(`Failed to delete limit ${limitNo}`)
                }
            }

            // 2. Update existing limits
            for (const limit of pendingLimits.filter((p) => p._isUpdate)) {
                if (!limit._updateId) continue
                const isALIM =
                    limit.limitutilisationtype?.toUpperCase() === 'ALIM'
                const result = await updateLimit(
                    'CD',
                    limit._updateId,
                    editAccountNo,
                    {
                        startdate: limit.startdate,
                        enddate: limit.enddate,
                        limitutilisationtype: limit.limitutilisationtype,
                        lob: limit.lob,
                        sublob: limit.sublob,
                        productid: limit.productid?.toString(),
                        policyid: limit.policyid,
                        reference: limit.reference
                            ? Object.fromEntries(
                                  Object.entries(limit.reference).map(
                                      ([key, value]) => [key, String(value)]
                                  )
                              )
                            : undefined,
                        ...(isALIM ? {} : { limitamount: limit.limitamount }),
                    }
                )
                if (result === null) {
                    errors.push(`Failed to update limit`)
                }
            }

            // 3. Add new limits
            for (const limit of pendingLimits.filter((p) => p._isPending)) {
                const isALIM =
                    limit.limitutilisationtype?.toUpperCase() === 'ALIM'
                const result = await createLimit({
                    accounttype: 'CD',
                    accountno: editAccountNo,
                    startdate: limit.startdate,
                    enddate: limit.enddate,
                    limitutilisationtype: limit.limitutilisationtype,
                    lob: limit.lob,
                    sublob: limit.sublob,
                    productid: limit.productid,
                    policyid: limit.policyid,
                    reference: limit.reference ?? null,
                    ...(isALIM
                        ? {}
                        : {
                              currencycode: limit.currencycode,
                              limitamount: limit.limitamount ?? 0,
                          }),
                })
                if (result === null) {
                    errors.push(`Failed to add limit`)
                }
            }

            // Clear pending state after successful save
            if (errors.length === 0) {
                setPendingLimits([])
                setLimitsToDelete([])
                await refreshLimits()
            }

            return { success: errors.length === 0, errors }
        } catch (error) {
            logger.error(
                'useSaveCashDepositForm',
                'Failed to save limits:',
                error
            )
            return { success: false, errors: ['An unexpected error occurred'] }
        }
    }, [
        editAccountNo,
        editAccountType,
        pendingLimits,
        limitsToDelete,
        refreshLimits,
    ])

    // Update the ref so performSave can call it without circular dependency
    useEffect(() => {
        savePendingLimitsRef.current = savePendingLimits
    }, [savePendingLimits])

    // ========== RM Repeater Management ==========

    // Add new RM entry
    const addRMEntry = useCallback(() => {
        const newRM: RMDetail = {
            id: `rm_${Date.now()}`,
            rmid: '',
            rmname: '',
        }
        updateField('rmdetails', [...formData.rmdetails, newRM])
    }, [formData.rmdetails, updateField])

    // Remove RM entry
    const removeRMEntry = useCallback(
        (id: string) => {
            updateField(
                'rmdetails',
                formData.rmdetails.filter((rm) => rm.id !== id)
            )
        },
        [formData.rmdetails, updateField]
    )

    // Update RM entry field
    const updateRMEntry = useCallback(
        (id: string, field: 'rmid' | 'rmname', value: string) => {
            updateField(
                'rmdetails',
                formData.rmdetails.map((rm) =>
                    rm.id === id ? { ...rm, [field]: value } : rm
                )
            )
        },
        [formData.rmdetails, updateField]
    )

    return {
        // RHF form instance — use with FormProvider
        form,
        // Form state (derived from RHF for backward compatibility)
        formData,
        errors,
        isSubmitting,
        updateField,

        // Actions
        handleAccountTypeChange,
        handleSubmit,

        // Limit modal (legacy)
        showLimitModal,
        setShowLimitModal,
        closeLimitModal,
        handleSaveWithLimit,
        handleSaveWithoutLimit,

        // Inline limit management (create mode)
        limitSectionCollapsed,
        toggleLimitSection,
        addPendingLimit,
        removePendingLimit,
        updatePendingLimit,

        // Computed values
        parsedLimit,
        getAccountHolderName,
        getAccountTypeLabel,

        // Navigation
        navigate,
        t,

        // Edit mode
        isEditMode,
        initialLoading,
        editAccountNo,
        editAccountType,
        existingLimits,
        depositStatus,

        // Field editability (for edit mode)
        isFieldEditable,
        hasEditableFields,
        loadingEditableConfig,

        // Display limits (combined existing + pending) and pending state
        displayLimits,
        pendingLimits,
        hasPendingLimitChanges,
        limitsToDelete,

        // RM repeater management
        addRMEntry,
        removeRMEntry,
        updateRMEntry,
    }
}
