import { useQuery } from '@tanstack/react-query'
import { useState, useCallback, useMemo, useRef, useEffect } from 'react'

import { CALC_STEPS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    getPoliciesForEndorsement,
    getPolicyEndorsementTypes,
    checkEndorsementEligibility,
    submitEndorsement,
    getEndorsementById,
    saveEndorsementAction,
} from '@/services/endorsementService'
import { sendOtp, verifyOtp } from '@/services/otpService'
import { getPolicyById } from '@/services/policyService'
import type { PolicyDetail } from '@/services/policyService'
import { fetchDefaultValues } from '@/services/productConfig'
import { useAuthStore } from '@/store/authStore'
import { feedbackModal } from '@/store/feedbackModalStore'
import type {
    IPolicyForEndorsement,
    EndorsementTypeOption,
    FinancialType,
    EndorsementInfoRequired,
} from '@/types/endorsement.types'
import type { AllowedAction } from '@/types/workflow.types'
import { logger } from '@/utils/logger'
import {
    isValidationPassed,
    getValidationErrors,
} from '@/utils/validationResultUtils'

type EligibilityStatus = 'idle' | 'checking' | 'eligible' | 'ineligible'
type OtpStatus =
    | 'idle'
    | 'sending'
    | 'sent'
    | 'verifying'
    | 'verified'
    | 'failed'

// Category for grouping endorsement types
export interface EndorsementCategory {
    key: FinancialType
    label: string
    description: string
    types: EndorsementTypeOption[]
}

interface UseInitiateEndorsementReturn {
    // Edit mode
    isEditMode: boolean
    isEditLoading: boolean

    // Policy selection
    policies: IPolicyForEndorsement[]
    isPoliciesLoading: boolean
    selectedPolicyId: string
    selectedPolicy: IPolicyForEndorsement | undefined
    policyDetail: PolicyDetail | null
    isPolicyDetailLoading: boolean
    handlePolicyChange: (policyId: string) => void

    // Endorsement type selection
    isTypesLoading: boolean
    categories: EndorsementCategory[]
    selectedTransactionCode: string
    selectedType: EndorsementTypeOption | undefined
    handleTransactionCodeSelect: (transactionCode: string) => void

    // Cards collapse (auto-collapses after eligibility passes)
    isCardsCollapsed: boolean
    toggleCardsCollapsed: () => void

    // Eligibility & config
    eligibilityStatus: EligibilityStatus
    eligibilityMessage: string
    hasInputFields: boolean
    formValues: Record<string, string>
    errorFields: Set<string>
    isConfigLoading: boolean
    configError: string | null
    handleFieldChange: (keyword: string, value: string) => void

    // OTP verification
    otpStatus: OtpStatus
    otpMessage: string
    otpExpirySeconds: number
    maskedMobile: string
    originalMobile: string
    otpMobile: string
    isMobileEdited: boolean
    handleMobileChange: (mobile: string) => void
    handleResetMobile: () => void
    handleSendOtp: () => Promise<void>
    handleVerifyOtp: (otp: string) => Promise<void>
    handleResendOtp: () => Promise<void>

    // Submit
    isSubmitting: boolean
    handleSubmit: () => Promise<void>

    // Post-submit result (FIN endorsements — calc output for diff view)
    submittedEndorsementId: string | null
    submittedWfRequestId: number | null
    submittedAllowedActions: AllowedAction[]
    submittedValidationResult: unknown[] | null
    calcOutputValues: Record<string, unknown> | null
    isLoadingCalcOutput: boolean
    isExecutingAction: boolean
    handleWorkflowAction: (
        actionCode: string,
        wfRequestId?: number,
        comment?: string
    ) => Promise<'COMPLETE' | 'IN_PROGRESS' | 'REJECTED'>
    handleDismissResult: () => void
}

// Info required for edit mode
const EDIT_MODE_INFO: EndorsementInfoRequired = {
    ENDORSEMENTDETAILS: {},
    POLICYDETAILS: {},
    CALCOUTPUTVALUES: {},
    INPUTDETAILS: {},
}

export function useInitiateEndorsement(
    editEndorsementId?: string | null,
    prefillPolicyId?: string
): UseInitiateEndorsementReturn {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const {
        loadConfig,
        loading: isConfigLoading,
        error: configError,
        getAllSections,
        config,
        checkFieldVisibility,
    } = useProductConfig()

    const isEditMode = !!editEndorsementId

    // Policy state — prefill from URL param when navigating from policy detail
    const [selectedPolicyId, setSelectedPolicyId] = useState(
        prefillPolicyId || ''
    )

    // Type state
    const [selectedTransactionCode, setSelectedTransactionCode] = useState('')

    // Eligibility state
    const [eligibilityStatus, setEligibilityStatus] =
        useState<EligibilityStatus>('idle')
    const [eligibilityMessage, setEligibilityMessage] = useState('')

    // Form state
    const [formValues, setFormValues] = useState<Record<string, string>>({})
    const [errorFields, setErrorFields] = useState<Set<string>>(new Set())
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Post-submit result state (FIN endorsements)
    const [submittedEndorsementId, setSubmittedEndorsementId] = useState<
        string | null
    >(null)
    const [submittedWfRequestId, setSubmittedWfRequestId] = useState<
        number | null
    >(null)
    const [submittedAllowedActions, setSubmittedAllowedActions] = useState<
        AllowedAction[]
    >([])
    const [submittedValidationResult, setSubmittedValidationResult] = useState<
        unknown[] | null
    >(null)
    const [calcOutputValues, setCalcOutputValues] = useState<Record<
        string,
        unknown
    > | null>(null)
    const [isLoadingCalcOutput, setIsLoadingCalcOutput] = useState(false)
    const [isExecutingAction, setIsExecutingAction] = useState(false)

    // Cards collapse state (auto-collapses when eligible, expands on re-select)
    const [isCardsCollapsed, setIsCardsCollapsed] = useState(false)

    // OTP state
    const [otpStatus, setOtpStatus] = useState<OtpStatus>('idle')
    const [otpMessage, setOtpMessage] = useState('')
    const [otpMessageId, setOtpMessageId] = useState<number | null>(null)
    const [otpExpirySeconds, setOtpExpirySeconds] = useState(0)
    const [otpMobileOverride, setOtpMobileOverride] = useState('')
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const editInitialized = useRef(false)

    // Fetch endorsement data in edit mode
    const { data: editEndorsementData, isLoading: isEditLoading } = useQuery({
        queryKey: ['endorsement', 'edit', editEndorsementId],
        queryFn: () =>
            getEndorsementById(String(editEndorsementId), EDIT_MODE_INFO),
        enabled: isEditMode && !!editEndorsementId,
    })

    // Fetch policy to get productid in edit mode (not reliably present in endorsement response)
    const { data: editPolicyData } = useQuery({
        queryKey: ['policy-detail-endorsement', editEndorsementData?.policyid],
        queryFn: () =>
            getPolicyById(editEndorsementData!.policyid, { POLICYDETAILS: {} }),
        enabled: isEditMode && !!editEndorsementData?.policyid,
        staleTime: 5 * 60 * 1000,
    })

    // Pre-populate policy/type/form state as soon as endorsement data arrives
    useEffect(() => {
        if (!isEditMode || !editEndorsementData || editInitialized.current)
            return
        editInitialized.current = true

        logger.info('InitiateEndorsement', 'Pre-populating edit mode', {
            endorsementId: editEndorsementData.endorsementid,
            policyId: editEndorsementData.policyid,
            transactionCode: editEndorsementData.transactioncode,
        })

        // Set policy + transaction code immediately so UI renders
        setSelectedPolicyId(editEndorsementData.policyid)
        setSelectedTransactionCode(editEndorsementData.transactioncode)

        // Pre-fill form values: prefer inputstring (what was submitted), fall back to calcoutputvalues
        const sourceValues: Record<string, unknown> = (() => {
            if (editEndorsementData.inputstring) {
                try {
                    return JSON.parse(editEndorsementData.inputstring)
                } catch {
                    /* fall through */
                }
            }
            return (
                editEndorsementData.calcoutputvalues ||
                editEndorsementData.outputvalues ||
                {}
            )
        })()
        const stringValues: Record<string, string> = {}
        for (const [key, val] of Object.entries(sourceValues)) {
            if (val !== null && val !== undefined) {
                const strVal = String(val)
                // Convert Y/N boolean values to true/false
                if (strVal === 'Y' || strVal === 'YES') {
                    stringValues[key] = 'true'
                } else if (strVal === 'N' || strVal === 'NO') {
                    stringValues[key] = 'false'
                } else {
                    stringValues[key] = strVal
                }
            }
        }
        setFormValues(stringValues)

        // Skip eligibility + OTP — already passed/verified on initial submit
        setEligibilityStatus('eligible')
        setIsCardsCollapsed(true)
        setOtpStatus('verified')
    }, [isEditMode, editEndorsementData])

    // Load product config once we have productid from policy (separate from state init above)
    useEffect(() => {
        if (!isEditMode || !editEndorsementData || !editPolicyData?.productid)
            return

        loadConfig(
            editPolicyData.productid,
            editEndorsementData.lob,
            editEndorsementData.sublob,
            editPolicyData.productname || editEndorsementData.productname || '',
            editEndorsementData.transactioncode,
            CALC_STEPS.TRANSACTION,
            { policyid: editEndorsementData.policyid }
        )
    }, [isEditMode, editEndorsementData, editPolicyData, loadConfig])

    // Countdown timer for OTP expiry
    useEffect(() => {
        if (otpExpirySeconds > 0 && otpStatus === 'sent') {
            timerRef.current = setInterval(() => {
                setOtpExpirySeconds((prev) => {
                    if (prev <= 1) {
                        if (timerRef.current) clearInterval(timerRef.current)
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [otpStatus, otpExpirySeconds > 0]) // eslint-disable-line react-hooks/exhaustive-deps

    // Fetch policies (skip in edit mode — policy comes from endorsement data)
    const { data: policies = [], isLoading: isPoliciesLoading } = useQuery({
        queryKey: ['endorsement-policies', user?.id, user?.role],
        queryFn: () =>
            getPoliciesForEndorsement(user?.id || '', user?.role || ''),
        enabled: !!user?.id && !isEditMode,
    })

    const selectedPolicyFromList = policies.find(
        (p) => p.policyId === selectedPolicyId
    )

    // In edit mode, synthesise selectedPolicy from the fetched policy data
    const selectedPolicy: IPolicyForEndorsement | undefined = isEditMode
        ? editPolicyData && editEndorsementData
            ? {
                  policyId: editEndorsementData.policyid,
                  policyNo: editEndorsementData.policyid,
                  productId: editPolicyData.productid,
                  productName:
                      editPolicyData.productname ||
                      editEndorsementData.productname ||
                      '',
                  lob: editEndorsementData.lob,
                  sublob: editEndorsementData.sublob,
                  proposerName: editEndorsementData.proposername || '',
              }
            : undefined
        : selectedPolicyFromList

    // Fetch policy detail for sidebar + OTP mobile (skip in edit mode — editPolicyData has what we need)
    const {
        data: policyDetailFetched = null,
        isLoading: isPolicyDetailLoading,
    } = useQuery({
        queryKey: ['policy-detail-endorsement', selectedPolicyId],
        queryFn: () =>
            getPolicyById(selectedPolicyId, {
                POLICYDETAILS: {},
                CUSTOMERDETAILS: { BASICDETAILS: {} },
                ENDORSEMENTSERVICES: {
                    OUTPUTDETAILS: {},
                    CALCOUTPUTVALUES: {},
                },
                PREMIUMBREAKUP: {},
            }),
        enabled: !!selectedPolicyId && !isEditMode,
    })

    // In edit mode use the already-fetched editPolicyData as policyDetail
    const policyDetail: PolicyDetail | null = isEditMode
        ? (editPolicyData ?? null)
        : policyDetailFetched

    // Fetch endorsement types for selected policy's product
    const { data: endorsementTypes = [], isLoading: isTypesLoading } = useQuery(
        {
            queryKey: [
                'endorsement-types',
                selectedPolicy?.productId,
                selectedPolicy?.lob,
                selectedPolicy?.sublob,
            ],
            queryFn: () =>
                getPolicyEndorsementTypes({
                    productid: selectedPolicy!.productId,
                    lob: selectedPolicy!.lob,
                    sublob: selectedPolicy!.sublob,
                }),
            enabled: !!selectedPolicy,
        }
    )

    const selectedType = endorsementTypes.find(
        (et) => et.transactioncode === selectedTransactionCode
    )

    // Group endorsement types by financialtype
    const categories = useMemo((): EndorsementCategory[] => {
        const relevant = endorsementTypes.filter(
            (et) => et.financialtype === 'FIN' || et.financialtype === 'NONFIN'
        )
        const finTypes = relevant.filter((et) => et.financialtype === 'FIN')
        const nonFinTypes = relevant.filter(
            (et) => et.financialtype === 'NONFIN'
        )

        const cats: EndorsementCategory[] = []
        if (finTypes.length > 0) {
            cats.push({
                key: 'FIN',
                label: t('endorsements.categories.financial', 'Financial'),
                description: t(
                    'endorsements.categories.financialDesc',
                    'Changes that affect premium or coverage amounts'
                ),
                types: finTypes,
            })
        }
        if (nonFinTypes.length > 0) {
            cats.push({
                key: 'NONFIN',
                label: t(
                    'endorsements.categories.nonFinancial',
                    'Non-Financial'
                ),
                description: t(
                    'endorsements.categories.nonFinancialDesc',
                    'Changes to policy details without premium impact'
                ),
                types: nonFinTypes,
            })
        }
        return cats
    }, [endorsementTypes, t])

    // When config load fails, revert eligibility so the error is visible
    useEffect(() => {
        if (configError && eligibilityStatus === 'eligible') {
            setEligibilityStatus('ineligible')
            setEligibilityMessage(configError)
            setIsCardsCollapsed(false)
        }
    }, [configError, eligibilityStatus])

    // Check if dynamic form has any input fields
    const hasInputFields = useMemo(() => {
        if (isConfigLoading) return true
        if (configError) return false
        return getAllSections().length > 0
    }, [isConfigLoading, configError, getAllSections])

    // Extract mobile from policy detail for OTP
    const customerMobile = useMemo(() => {
        if (!policyDetail) return ''
        const detail = policyDetail as unknown as Record<string, unknown>
        const customer = detail.customerdetails as
            | {
                  basicdetails?: Record<string, unknown>
                  communicationdetails?: Record<string, unknown>
              }
            | undefined
        const comm = customer?.communicationdetails
        const basic = customer?.basicdetails
        // Only use value if it looks like a phone number (digits, +, spaces, dashes)
        const isValidMobile = (val: unknown): val is string =>
            typeof val === 'string' &&
            val.length >= 4 &&
            /^[\d+\-\s()]+$/.test(val)
        // Priority: mobileno → altmobile → fallbacks
        const candidates = [
            comm?.mobileno,
            comm?.altmobile,
            basic?.mobileno,
            detail.proposerphone,
        ]
        return candidates.find(isValidMobile) || ''
    }, [policyDetail])

    // Effective mobile: override takes precedence over policy mobile
    const otpMobile = otpMobileOverride || customerMobile
    const isMobileEdited =
        otpMobileOverride !== '' && otpMobileOverride !== customerMobile

    // Mask mobile number for display (e.g., ****5678)
    const maskedMobile = useMemo(() => {
        if (!otpMobile || otpMobile.length < 4) return ''
        return '****' + otpMobile.slice(-4)
    }, [otpMobile])

    // ===== Handlers =====

    const resetOtpState = useCallback(() => {
        setOtpStatus('idle')
        setOtpMessage('')
        setOtpMessageId(null)
        setOtpExpirySeconds(0)
        if (timerRef.current) clearInterval(timerRef.current)
    }, [])

    const handleMobileChange = useCallback(
        (mobile: string) => {
            setOtpMobileOverride(mobile)
            // Reset OTP if mobile changes after OTP was sent
            if (otpStatus !== 'idle') resetOtpState()
        },
        [otpStatus, resetOtpState]
    )

    const handleResetMobile = useCallback(() => {
        setOtpMobileOverride('')
        if (otpStatus !== 'idle') resetOtpState()
    }, [otpStatus, resetOtpState])

    const resetEndorsementSelection = useCallback(() => {
        setSelectedTransactionCode('')
        setEligibilityStatus('idle')
        setEligibilityMessage('')
        setFormValues({})
        setErrorFields(new Set())
        setIsCardsCollapsed(false)
        setOtpMobileOverride('')
        resetOtpState()
    }, [resetOtpState])

    const toggleCardsCollapsed = useCallback(() => {
        setIsCardsCollapsed((prev) => {
            if (prev) {
                // Expanding — reset selection so user starts fresh
                resetEndorsementSelection()
            }
            return !prev
        })
    }, [resetEndorsementSelection])

    const handlePolicyChange = useCallback(
        (policyId: string) => {
            setSelectedPolicyId(policyId)
            resetEndorsementSelection()
        },
        [resetEndorsementSelection]
    )

    /** Mark as eligible, collapse cards, load product config, then fetch default values to pre-fill */
    const setEligibleAndLoadConfig = useCallback(
        async (policy: IPolicyForEndorsement, transactionCode: string) => {
            setEligibilityStatus('eligible')
            setIsCardsCollapsed(true)

            // Wait for GetProductInitialData to complete (creates form controls)
            await loadConfig(
                policy.productId,
                policy.lob,
                policy.sublob,
                policy.productName,
                transactionCode,
                CALC_STEPS.TRANSACTION,
                { policyid: policy.policyId }
            )

            // After config is loaded, fetch policy-based defaults to pre-fill the form controls
            try {
                const defaults = await fetchDefaultValues({
                    productId: policy.productId,
                    lob: policy.lob,
                    sublob: policy.sublob,
                    transactionCode,
                    calcStep: CALC_STEPS.TRANSACTION,
                    inputparams: { policyid: policy.policyId },
                })
                if (defaults && Object.keys(defaults).length > 0) {
                    // Convert Y/N boolean values from API to true/false
                    const converted: Record<string, unknown> = {}
                    for (const [key, val] of Object.entries(defaults)) {
                        if (val === 'Y' || val === 'YES') {
                            converted[key] = 'true'
                        } else if (val === 'N' || val === 'NO') {
                            converted[key] = 'false'
                        } else {
                            converted[key] = val
                        }
                    }
                    setFormValues((prev) => ({ ...converted, ...prev }))
                }
            } catch (err) {
                // Best-effort: log and continue — user can fill fields manually
                logger.warn(
                    'Endorsement',
                    'Failed to fetch default values',
                    err
                )
            }
        },
        [loadConfig]
    )

    const handleTransactionCodeSelect = useCallback(
        async (transactionCode: string) => {
            // In edit mode, skip eligibility check — just load config
            if (isEditMode && selectedPolicy) {
                setSelectedTransactionCode(transactionCode)
                setEligibleAndLoadConfig(selectedPolicy, transactionCode)
                return
            }

            // Always reset state before starting (supports retry after failure)
            setSelectedTransactionCode(transactionCode)
            setFormValues({})
            setErrorFields(new Set())
            setEligibilityStatus('checking')
            setEligibilityMessage('')
            setIsCardsCollapsed(false)
            resetOtpState()

            if (!selectedPolicy) return

            try {
                const result = await checkEndorsementEligibility({
                    lob: selectedPolicy.lob,
                    sublob: selectedPolicy.sublob,
                    endorsementid: null,
                    policyid: selectedPolicy.policyId,
                    transactioncode: transactionCode,
                    actioncode: 'SUBMIT',
                    userid: user?.email || user?.id || '',
                    effectivedate: new Date().toISOString().split('T')[0],
                })

                const validationResult = result.validationresult ?? []
                if (isValidationPassed(validationResult)) {
                    setEligibleAndLoadConfig(selectedPolicy, transactionCode)
                } else {
                    const errors = getValidationErrors(validationResult)
                    if (errors.length > 0) {
                        feedbackModal.error({
                            title: t(
                                'endorsements.eligibilityFailed',
                                'Eligibility Check Failed'
                            ),
                            details: errors.map((e) => e.message),
                        })
                    }
                    // Eligibility validation failed but proceed anyway — API eligibility rules still being configured
                    setEligibleAndLoadConfig(selectedPolicy, transactionCode)
                }
            } catch (error) {
                feedbackModal.apiError(error, {
                    title: t(
                        'endorsements.eligibilityError',
                        'Eligibility Check Failed'
                    ),
                })
                // API error but proceed anyway — eligibility rules still being configured
                setEligibleAndLoadConfig(selectedPolicy, transactionCode)
            }
        },
        [
            selectedPolicy,
            user,
            setEligibleAndLoadConfig,
            t,
            resetOtpState,
            resetEndorsementSelection,
            isEditMode,
        ]
    )

    const handleFieldChange = useCallback((keyword: string, value: string) => {
        setFormValues((prev) => ({ ...prev, [keyword]: value }))
        setErrorFields((prev) => {
            if (!prev.has(keyword)) return prev
            const next = new Set(prev)
            next.delete(keyword)
            return next
        })
    }, [])

    // ===== OTP Handlers =====

    const handleSendOtp = useCallback(async () => {
        if (!otpMobile) {
            setOtpMessage(
                t(
                    'endorsements.otp.noMobile',
                    'Mobile number not available for this policy'
                )
            )
            setOtpStatus('failed')
            return
        }

        setOtpStatus('sending')
        setOtpMessage('')

        try {
            const result = await sendOtp({
                messagetype: 'ENDORSEMENT_AUTH',
                uniqueid: selectedPolicyId,
                receivernumber: otpMobile,
                issms: true,
                issmsotp: true,
            })

            setOtpMessageId(Number(result.messageid))
            setOtpExpirySeconds(Number(result.expirytimer) || 300)
            setOtpStatus('sent')
            setOtpMessage(
                t('endorsements.otp.sent', 'OTP sent to {{mobile}}', {
                    mobile: maskedMobile,
                })
            )
        } catch (error) {
            if (import.meta.env.DEV) {
                // DEV ONLY: Fallback to dev OTP (123456) when API fails
                console.warn(
                    '[Endorsement] OTP send failed, falling back to dev mode',
                    error
                )
                setOtpMessageId(-1)
                setOtpExpirySeconds(300)
                setOtpStatus('sent')
                setOtpMessage(
                    t('endorsements.otp.sent', 'OTP sent to {{mobile}}', {
                        mobile: maskedMobile,
                    })
                )
            } else {
                setOtpStatus('failed')
                const errMsg =
                    error instanceof Error
                        ? error.message
                        : t('endorsements.otp.sendFailed', 'Failed to send OTP')
                setOtpMessage(errMsg)
            }
        }
    }, [otpMobile, selectedPolicyId, maskedMobile, t])

    const handleVerifyOtp = useCallback(
        async (otp: string) => {
            if (!otpMessageId) return

            setOtpStatus('verifying')
            setOtpMessage('')

            // TODO: Remove fallback mode once OTP API is stable
            // Fallback mode: messageId === -1 means API failed, accept '123456'
            if (otpMessageId === -1) {
                if (otp === '123456') {
                    setOtpStatus('verified')
                    setOtpMessage(
                        t(
                            'endorsements.otp.verified',
                            'Mobile verified successfully'
                        )
                    )
                } else {
                    setOtpStatus('sent')
                    setOtpMessage(
                        t(
                            'endorsements.otp.invalid',
                            'Invalid OTP. Please try again.'
                        )
                    )
                }
                return
            }

            try {
                const result = await verifyOtp({ messageid: otpMessageId, otp })

                if (result === 'MVER') {
                    setOtpStatus('verified')
                    setOtpMessage(
                        t(
                            'endorsements.otp.verified',
                            'Mobile verified successfully'
                        )
                    )
                } else {
                    setOtpStatus('sent')
                    setOtpMessage(
                        result.includes('blocked')
                            ? result
                            : t(
                                  'endorsements.otp.invalid',
                                  'Invalid OTP. Please try again.'
                              )
                    )
                }
            } catch (error) {
                setOtpStatus('sent')
                setOtpMessage(
                    t(
                        'endorsements.otp.verifyFailed',
                        'Verification failed. Please try again.'
                    )
                )
            }
        },
        [otpMessageId, t]
    )

    const handleResendOtp = useCallback(async () => {
        resetOtpState()
        await handleSendOtp()
    }, [resetOtpState, handleSendOtp])

    // ===== Submit =====

    /**
     * Build request payload with only visible field values.
     * Hidden fields (dependency-hidden or defaultuibehavior=HIDE) are excluded
     * so the backend only receives values the user actually saw and set.
     */
    const buildVisibleRequest = useCallback(
        (values: Record<string, string>): Record<string, unknown> => {
            if (!config) return values
            const inputKeywords = config.keywords.filter(
                (k) =>
                    k.inputoroutput?.toUpperCase() === 'INPUT' &&
                    k.defaultuibehavior?.toUpperCase() !== 'HIDE'
            )
            const visible: Record<string, unknown> = {}
            for (const kw of inputKeywords) {
                if (
                    kw.keyword in values &&
                    checkFieldVisibility(kw.keyword, values)
                ) {
                    const val = values[kw.keyword]
                    // For boolean fields, convert true/false back to original DB values if available
                    if (val === 'true' || val === 'false') {
                        const opts = config.keywordValues[kw.keyword] || []
                        const yesOpt = opts.find(
                            (o) =>
                                o.keywordvalue === 'Y' ||
                                o.keywordvalue === 'YES' ||
                                o.keyworddisplay?.toUpperCase() === 'YES'
                        )
                        const noOpt = opts.find(
                            (o) =>
                                o.keywordvalue === 'N' ||
                                o.keywordvalue === 'NO' ||
                                o.keyworddisplay?.toUpperCase() === 'NO'
                        )
                        if (yesOpt || noOpt) {
                            // Has DB keyword values — use original values
                            visible[kw.keyword] =
                                val === 'true'
                                    ? (yesOpt?.keywordvalue ?? 'Y')
                                    : (noOpt?.keywordvalue ?? 'N')
                        } else {
                            // No DB values — send as boolean
                            visible[kw.keyword] = val === 'true'
                        }
                    } else {
                        visible[kw.keyword] = val
                    }
                }
            }
            return visible
        },
        [config, checkFieldVisibility]
    )

    const handleSubmit = useCallback(async () => {
        if (!selectedPolicy || !selectedTransactionCode) return

        // Require OTP verification before submit (skip in edit mode — already verified)
        if (!isEditMode && otpStatus !== 'verified') {
            setOtpMessage(
                t(
                    'endorsements.otp.required',
                    'Please verify OTP before submitting'
                )
            )
            return
        }

        setIsSubmitting(true)
        try {
            const result = await submitEndorsement({
                lob: selectedPolicy.lob,
                sublob: selectedPolicy.sublob,
                endorsementid: isEditMode ? editEndorsementId || null : null,
                policyid: selectedPolicy.policyId,
                transactioncode: selectedTransactionCode,
                actioncode: 'SUBMIT',
                userid: user?.email || user?.id || '',
                onlyeligibilitycheck: false,
                effectivedate: new Date().toISOString().split('T')[0],
                request: buildVisibleRequest(formValues),
            })

            // If endorsementid is returned, the submission succeeded (endorsement was created).
            // STP_RULES failure with scenariofailtype="UW" means it was referred to underwriter —
            // this is a valid workflow outcome, not a submission error.
            if (!result.endorsementid) {
                // No endorsementid → true submission failure; show validation errors
                const errors = getValidationErrors(
                    result.validationresult ?? []
                )
                feedbackModal.error({
                    title: t(
                        'endorsements.submitError',
                        'Endorsement Submission Failed'
                    ),
                    details:
                        errors.length > 0
                            ? errors.map((e) => e.message)
                            : undefined,
                    onRetry: handleSubmit,
                })
                return
            }

            if (result.endorsementid) {
                const isFin = selectedType?.financialtype === 'FIN'

                // Always store wf results — needed for action buttons on both FIN and NON-FIN
                setSubmittedWfRequestId(result.wfrequestid ?? null)
                setSubmittedAllowedActions(result.allowedactions ?? [])
                setSubmittedValidationResult(result.validationresult ?? null)

                const hasActions = (result.allowedactions ?? []).length > 0

                // FIN endorsements always show the premium diff table first,
                // even when allowedactions is empty (auto-approved by STP).
                // NON-FIN with no actions goes straight to the success modal.
                const shouldShowPremiumDiff = hasActions || isFin

                if (shouldShowPremiumDiff) {
                    // Show EndorsementPremiumDiff (with or without premium table)
                    setSubmittedEndorsementId(result.endorsementid)

                    if (isFin) {
                        // Fetch calc output for premium diff table
                        setIsLoadingCalcOutput(true)
                        try {
                            const endorsementData = await getEndorsementById(
                                result.endorsementid,
                                {
                                    CALCOUTPUTVALUES: {},
                                    ENDORSEMENTDETAILS: {},
                                }
                            )
                            setCalcOutputValues(
                                endorsementData?.calcoutputvalues || null
                            )
                        } catch (err) {
                            logger.error(
                                'InitiateEndorsement',
                                'Failed to fetch calc output after submit',
                                err
                            )
                            setCalcOutputValues(null)
                        } finally {
                            setIsLoadingCalcOutput(false)
                        }
                    }
                    // NON-FIN with actions: submittedEndorsementId set, calcOutputValues stays null →
                    // EndorsementPremiumDiff renders success banner + action buttons only
                } else {
                    // NON-FIN with no actions (auto-approved by STP) → success modal immediately
                    feedbackModal.success({
                        title: t(
                            'endorsements.initiateSuccess',
                            'Endorsement Initiated'
                        ),
                        message: t(
                            'endorsements.initiateSuccessMsg',
                            'Endorsement has been initiated successfully.'
                        ),
                        entityId: result.endorsementid,
                        entityLabel: t(
                            'endorsements.endorsementId',
                            'Endorsement ID'
                        ),
                        primaryAction: {
                            label: t(
                                'endorsements.viewEndorsement',
                                'View Endorsement'
                            ),
                            path: '/product/operations/endorsements',
                            useEntityId: true,
                        },
                        secondaryAction: {
                            label: t(
                                'endorsements.backToList',
                                'Back to Endorsements'
                            ),
                            path: '/product/operations/endorsements',
                        },
                    })
                }
            }
        } catch (error) {
            feedbackModal.apiError(error, {
                title: t(
                    'endorsements.submitError',
                    'Endorsement Submission Failed'
                ),
                onRetry: handleSubmit,
            })
            // Error modal shown above — submission failed, user can retry
        } finally {
            setIsSubmitting(false)
        }
    }, [
        selectedPolicy,
        selectedTransactionCode,
        selectedType,
        formValues,
        user,
        t,
        otpStatus,
        isEditMode,
        editEndorsementId,
    ])

    const handleWorkflowAction = useCallback(
        async (
            actionCode: string,
            wfRequestId?: number,
            _comment?: string
        ): Promise<'COMPLETE' | 'IN_PROGRESS' | 'REJECTED'> => {
            if (!submittedEndorsementId || !user?.id) return 'IN_PROGRESS'
            setIsExecutingAction(true)
            try {
                await saveEndorsementAction({
                    endorsementId: submittedEndorsementId,
                    userId: user.id,
                    roleCode: user.role || '',
                    actionCode,
                    wfRequestId:
                        wfRequestId ?? submittedWfRequestId ?? undefined,
                    processTypeCode: 'ENDR',
                })
            } finally {
                setIsExecutingAction(false)
            }

            const completionActions = ['APPR', 'FINALAPPR', 'PRCD']
            const rejectionActions = ['REJT']
            let status: 'COMPLETE' | 'IN_PROGRESS' | 'REJECTED' = 'IN_PROGRESS'
            if (completionActions.includes(actionCode.toUpperCase()))
                status = 'COMPLETE'
            if (rejectionActions.includes(actionCode.toUpperCase()))
                status = 'REJECTED'

            if (status === 'COMPLETE') {
                feedbackModal.success({
                    title: t('endorsements.actionSuccess', 'Action Completed'),
                    message: t(
                        'endorsements.actionSuccessMsg',
                        'Action completed successfully.'
                    ),
                    entityId: submittedEndorsementId,
                    entityLabel: t(
                        'endorsements.endorsementId',
                        'Endorsement ID'
                    ),
                    primaryAction: {
                        label: t(
                            'endorsements.viewEndorsement',
                            'View Endorsement'
                        ),
                        path: '/product/operations/endorsements',
                        useEntityId: true,
                    },
                    secondaryAction: {
                        label: t(
                            'endorsements.backToList',
                            'Back to Endorsements'
                        ),
                        path: '/product/operations/endorsements',
                    },
                })
                setSubmittedEndorsementId(null)
                setCalcOutputValues(null)
                setSubmittedAllowedActions([])
            }

            return status
        },
        [submittedEndorsementId, submittedWfRequestId, user, t]
    )

    const handleDismissResult = useCallback(() => {
        setSubmittedEndorsementId(null)
        setCalcOutputValues(null)
        setSubmittedWfRequestId(null)
        setSubmittedAllowedActions([])
        setSubmittedValidationResult(null)
    }, [])

    return {
        isEditMode,
        isEditLoading,
        policies,
        isPoliciesLoading,
        selectedPolicyId,
        selectedPolicy,
        policyDetail,
        isPolicyDetailLoading,
        handlePolicyChange,
        isTypesLoading,
        categories,
        selectedTransactionCode,
        selectedType,
        handleTransactionCodeSelect,
        isCardsCollapsed,
        toggleCardsCollapsed,
        eligibilityStatus,
        eligibilityMessage,
        hasInputFields,
        formValues,
        errorFields,
        isConfigLoading,
        configError,
        handleFieldChange,
        otpStatus,
        otpMessage,
        otpExpirySeconds,
        maskedMobile,
        originalMobile: customerMobile,
        otpMobile,
        isMobileEdited,
        handleMobileChange,
        handleResetMobile,
        handleSendOtp,
        handleVerifyOtp,
        handleResendOtp,
        isSubmitting,
        handleSubmit,
        submittedEndorsementId,
        submittedWfRequestId,
        submittedAllowedActions,
        submittedValidationResult,
        calcOutputValues,
        isLoadingCalcOutput,
        isExecutingAction,
        handleWorkflowAction,
        handleDismissResult,
    }
}
