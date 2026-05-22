import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack, useQuotationDetail, useLobSubLobMaster } from '@/hooks'
import { useProposalDetail } from '@/hooks/queries/useProposalDetail'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import { logger } from '@/utils/logger'
import { useSecureParamWithContext, encryptForUrl } from '@/hooks/useSecureUrl'
import { storage } from '@/hooks/useStorage'

import { useProductConfigQuery } from '@/hooks/queries/useProductConfigQuery'
import {
    parseOutputDataToPremium,
    saveQuotation,
} from '@/services/productConfig'
import type { ParsedPremiumData } from '@/services/quoteCalculationService'
import {
    calculateQuote,
    buildFormDataParams,
} from '@/services/quoteCalculationService'
import type { StpDetailItem } from '@/services/applicationService'
import { referToUW } from '@/services/applicationService'
import { saveActivityComment } from '@/components/CommentSection/commentServices'
import type { AllowedAction, ParsedWorkflowInfo } from '@/types'
import { findWorkflowForRole } from '@/types/workflow.types'
import { useAuthStore } from '@/store/authStore'
import { useAccessControl } from '@/store/accessControlStore'
import { useUIStore } from '@/store/uiStore'
import type { ActionResultType } from '@/components/ui/ActionResultModal'

// Exported for type declarations
export interface FlattenedRule {
    code: string
    name: string
    description: string
    severity: 'info' | 'warning' | 'error'
    triggered: boolean
    ruleset: string
}

export const useApplicationDetail = () => {
    const navigate = useNavigate()
    const goBack = useGoBack('/product/applications')
    const [searchParams] = useSearchParams()
    const { t } = useTranslation()

    // Decrypt URL parameter using secure decryption - includes ID and context params
    const {
        id: decodedId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')
    const quotationId = decodedId !== null ? String(decodedId) : null

    // Get URL params from encrypted context, with fallback to plain query params for backward compatibility
    const mode = (context?.mode as string) || searchParams.get('mode')
    const isViewMode = mode === 'view'
    const isReviewMode = mode === 'review'
    const wfrequestid =
        (context?.wf as number) ||
        (searchParams.get('wf') ? Number(searchParams.get('wf')) : undefined)

    // Proposal ID — present for MOTO proposal-level items (passed as 'pid' in context)
    const proposalId =
        (context?.pid as string) || searchParams.get('pid') || null

    // Owner context: when viewing own application (not from Pool/Queue with mode param)
    const isOwnerContext = !isViewMode && !isReviewMode

    const { user } = useAuthStore()
    const { hasPermission } = useAccessControl()
    const { showToast } = useUIStore()

    // UI State
    const [activeTab, setActiveTab] = useState('details')
    const [isCommentSidebarOpen, setIsCommentSidebarOpen] = useState(false)
    const [showLoadingModal, setShowLoadingModal] = useState(false)
    const [adjustmentMode, setAdjustmentMode] = useState<
        'loading' | 'discount'
    >('loading')
    const [loadingType, setLoadingType] = useState('PERCENTAGE')
    const [loadingValue, setLoadingValue] = useState('')
    const [loadingReason, setLoadingReason] = useState('')
    const [isExecutingAction, setIsExecutingAction] = useState(false)
    const [executingActionCode, setExecutingActionCode] = useState<
        string | null
    >(null)
    const [showActionResult, setShowActionResult] = useState(false)
    const [actionResultType, setActionResultType] =
        useState<ActionResultType>('success')

    // Proposal path — MOTO items operate at proposal level
    const proposalQuery = useProposalDetail({ proposalId, wfrequestid })

    // Quotation path — all other LOBs (disabled when proposalId present)
    const quotationQuery = useQuotationDetail({
        quotationId: proposalId ? null : quotationId,
        wfrequestid,
    })

    // Unified interface — same shape, transparent to the rest of the hook
    const quotationData = proposalId ? proposalQuery.data : quotationQuery.data
    const isLoading = proposalId
        ? proposalQuery.isLoading
        : quotationQuery.isLoading
    const isError = proposalId ? proposalQuery.isError : quotationQuery.isError
    const isFetching = proposalId
        ? proposalQuery.isFetching
        : quotationQuery.isFetching
    const refetch = proposalId ? proposalQuery.refetch : quotationQuery.refetch
    const error = proposalId ? proposalQuery.error : quotationQuery.error

    // Fetch product config for product name
    const { data: productConfig } = useProductConfigQuery({
        productId: quotationData?.productid
            ? Number(quotationData.productid)
            : null,
        lob: quotationData?.lob || null,
        sublob: quotationData?.sublob || null,
    })

    // LOB/SubLOB display names
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const lobDisplay = quotationData?.lob
        ? getLobDisplay(lobSubLobData, quotationData.lob)
        : ''
    const subLobDisplay = quotationData?.sublob
        ? getSubLobDisplay(lobSubLobData, quotationData.sublob)
        : ''

    const productName =
        productConfig?.productName ||
        `${lobDisplay || quotationData?.lob || ''} - ${subLobDisplay || quotationData?.sublob || ''}`

    // Single pass over stpDetails: dispatch rules to STP_RULES or INSPECTION_RULES lists
    const { stpRulesList, stpInspectionList } = useMemo(() => {
        if (
            !quotationData?.stpDetails ||
            !Array.isArray(quotationData.stpDetails) ||
            quotationData.stpDetails.length === 0
        )
            return { stpRulesList: [], stpInspectionList: [] }

        const stpRules: FlattenedRule[] = []
        const inspectionRules: FlattenedRule[] = []

        quotationData.stpDetails.forEach((ruleSet: StpDetailItem) => {
            const rulesetUpper = (ruleSet.ruleset || '').toUpperCase()
            const isInspectionRules =
                rulesetUpper === 'INSPECTION_RULES' ||
                rulesetUpper.includes('INSPECTION')
            const isStpRules =
                !isInspectionRules &&
                (rulesetUpper === 'STP_RULES' || rulesetUpper.includes('STP'))
            if (!isStpRules && !isInspectionRules) return

            ruleSet?.ruleresult?.rulegroup?.forEach((group) => {
                group?.validationrules?.forEach((validation) => {
                    if (
                        isStpRules &&
                        validation?.errormessage?.includes(
                            'Additional Condition Not Met'
                        )
                    ) {
                        return
                    }

                    const target = isStpRules ? stpRules : inspectionRules
                    target.push({
                        code: validation?.validationcode ?? '',
                        name: (validation?.validationcode ?? '').replace(
                            /_/g,
                            ' '
                        ),
                        description:
                            validation?.errormessage ||
                            (isStpRules
                                ? `Validation ${validation?.validationresult ? 'passed' : 'failed'}`
                                : ''),
                        severity: validation?.validationresult
                            ? 'info'
                            : 'error',
                        triggered: true,
                        ruleset: ruleSet?.ruleset ?? '',
                    })
                })
            })
        })

        return { stpRulesList: stpRules, stpInspectionList: inspectionRules }
    }, [quotationData?.stpDetails])

    // Convert API premium data to PremiumBreakdown format using shared parser
    // This ensures min/max premium adjustments are reflected consistently
    const premiumData: ParsedPremiumData | null = useMemo(() => {
        if (!quotationData) return null

        // Use rawOutputValues with the shared parser for proper min/max handling
        if (quotationData.rawOutputValues) {
            const parsed = parseOutputDataToPremium(
                quotationData.rawOutputValues as Record<string, unknown>,
                productConfig?.coverageMap
            )
            if (parsed) {
                return parsed as unknown as ParsedPremiumData
            }
        }

        // Fallback to manual mapping if no raw output data
        const coverageNameMap = new Map(
            productConfig?.coverageMap?.map((c) => [
                c.coveragecode,
                c.coveragename,
            ]) ?? []
        )
        const addonPremiums = (quotationData.addonPremiums ?? []).map(
            (addon) => ({
                code: addon?.code ?? '',
                name:
                    coverageNameMap.get(addon?.code ?? '') || addon?.name || '',
                premium: addon?.premium ?? 0,
            })
        )

        // Calculate totalSectionsPremium from addon array for FIRE CPIP (API may return 0)
        const calculatedSectionPremium = addonPremiums.reduce(
            (sum, addon) => sum + addon.premium,
            0
        )

        // Extract MODAL_PREM and ANN_PREM from rawOutputValues for ULIP
        const rawOutput = quotationData.rawOutputValues as
            | Record<string, unknown>
            | undefined
        const modalPrem =
            (rawOutput?.MODAL_PREM as number | undefined) ||
            (rawOutput?.ANN_PREM as number | undefined)
        const annPrem = rawOutput?.ANN_PREM as number | undefined

        return {
            basePremium: quotationData.premium?.basePremium ?? 0,
            addonPremiums,
            totalAddonPremium: quotationData.premium?.totalAddonPremium ?? 0,
            totalSectionsPremium: calculatedSectionPremium,
            // TOTALPREMIUM = Base + Addons
            totalPremium: quotationData.premium?.totalPremium ?? 0,
            discounts:
                (quotationData.premium?.totalDiscount ?? 0) > 0
                    ? [
                          {
                              name: t('premium.discount'),
                              rate: 0,
                              amount: quotationData.premium?.totalDiscount ?? 0,
                          },
                      ]
                    : [],
            totalDiscount: quotationData.premium?.totalDiscount ?? 0,
            netPremium: quotationData.premium?.netPremium ?? 0,
            taxes: [
                {
                    name: 'GST',
                    rate: (quotationData.premium?.gstRate ?? 0) * 100,
                    amount: quotationData.premium?.gstAmount ?? 0,
                },
            ],
            totalTax: quotationData.premium?.gstAmount ?? 0,
            stampDuty: 0,
            finalPremium: quotationData.premium?.netPremium ?? 0,
            // GROSSPREMIUM = After taxes
            grossPremium: quotationData.premium?.grossPremium ?? 0,
            // TOTALPAYABLEPREMIUM = Rounded gross premium (fallback to grossPremium)
            totalPayablePremium:
                quotationData.premium?.totalPayablePremium ??
                quotationData.premium?.grossPremium ??
                0,
            // ULIP-specific: MODAL_PREM and ANN_PREM for premium display
            modalPrem,
            annPrem,
            rawResponse: quotationData.rawOutputValues || {},
        }
    }, [quotationData, productConfig?.coverageMap, t])

    // Map proposer for ApplicationDetails component
    const proposerForDetails = useMemo(() => {
        if (!quotationData?.proposer) return null
        return {
            name: quotationData.proposer.name ?? '',
            type: quotationData.proposer.type ?? '',
            email: quotationData.proposer.email ?? '',
            phone: quotationData.proposer.phone ?? '',
            pan: quotationData.proposer.pan ?? '',
            gstin: quotationData.proposer.gstin ?? '',
            address: quotationData.proposer.address ?? '',
        }
    }, [quotationData])

    // Map locations for ApplicationDetails (for FIRE LOB)
    const locationsForDetails = useMemo(() => {
        if (!quotationData?.location) return []
        if (quotationData.location.address) {
            return [
                {
                    id: 1,
                    type: 'Mandatory',
                    address: `${quotationData.location.address ?? ''}, ${quotationData.location.city ?? ''}, ${quotationData.location.state ?? ''} - ${quotationData.location.pincode ?? ''}`,
                    coverages: [],
                },
            ]
        }
        return []
    }, [quotationData])

    const canAddLoading = hasPermission('addLoading', 'application')

    // Find workflow matching user's role
    const userWorkflow = useMemo<ParsedWorkflowInfo | null>(() => {
        return findWorkflowForRole(quotationData?.workflowInfos, user?.role)
    }, [quotationData?.workflowInfos, user?.role])

    /**
     * Check if owner's role is currently in the workflow bucket
     * userWorkflow is only set if findWorkflowForRole finds user's role in currentRoles
     */
    const isOwnerInBucket = userWorkflow !== null

    /**
     * Determine if owner can continue the quote process
     * True when: owner context AND:
     * - No workflow (fresh quote)
     * - OR workflow approved/complete
     * - OR owner IS in workflow bucket with allowed actions (to submit quote in wizard)
     */
    const canContinueQuote = useMemo(() => {
        if (!isOwnerContext || !quotationData) return false

        const hasWorkflow =
            quotationData.workflowInfos &&
            quotationData.workflowInfos.length > 0
        const wfStatus = quotationData.wfstatus?.toUpperCase()

        // Debug logging
        logger.info('ApplicationDetail', 'canContinueQuote Debug', {
            isOwnerContext,
            hasWorkflow,
            wfStatus,
            isOwnerInBucket,
            userRole: user?.role,
            workflowCurrentRoles:
                quotationData.workflowInfos?.[0]?.currentRoles,
        })

        // No workflow at all (fresh quote, agent can proceed)
        if (!hasWorkflow) return true

        // Check workflow status - CMPL (complete) or APPR (approved)
        if (
            wfStatus === 'CMPL' ||
            wfStatus === 'APPR' ||
            wfStatus === 'APPROVED'
        )
            return true

        // Owner IS in workflow bucket with allowed actions - can continue to submit quote
        // (userWorkflow is only set if user's role is in currentRoles)
        if (
            isOwnerInBucket &&
            userWorkflow &&
            userWorkflow.allowedActions.length > 0
        )
            return true

        return false
    }, [
        isOwnerContext,
        quotationData,
        userWorkflow,
        isOwnerInBucket,
        user?.role,
    ])

    // Handle workflow action execution
    const handleWorkflowAction = async (action: AllowedAction) => {
        if (!quotationData || !user?.id || !user?.role || !userWorkflow) return

        setIsExecutingAction(true)
        setExecutingActionCode(action.actioncode)
        try {
            await referToUW({
                quotationid: quotationData.quotationid,
                userid: user.id,
                rolecode: user.role,
                actioncode: action.actioncode,
                wfrequestid: userWorkflow.wfrequestid,
            })

            if (action.actioncode === 'REJT') {
                setActionResultType('rejected')
            } else if (action.actioncode.startsWith('REF')) {
                setActionResultType('referred')
            } else {
                setActionResultType('success')
            }

            setShowActionResult(true)
        } catch (err) {
            logger.error(
                'ApplicationDetail',
                'Failed to execute workflow action',
                err
            )
            showToast(
                t('applicationDetail.actionFailed', 'Failed to execute action'),
                'error'
            )
        } finally {
            setIsExecutingAction(false)
            setExecutingActionCode(null)
        }
    }

    const handleActionResultClose = useCallback(() => {
        setShowActionResult(false)
    }, [])

    const handleCloseLoadingModal = useCallback(() => {
        setShowLoadingModal(false)
    }, [])

    // Get adjustment type options from product config (LOADINGTYPE/DISCOUNTTYPE keyword values)
    const adjustmentTypeOptions = useMemo(() => {
        if (!productConfig?.keywordValues)
            return [
                { value: 'PERCENTAGE', label: 'Percentage' },
                { value: 'FLAT', label: 'Flat Amount' },
            ]

        // Look for LOADINGTYPE keyword values (same options work for discount)
        const loadingTypeValues = productConfig.keywordValues['LOADINGTYPE']
        if (loadingTypeValues && loadingTypeValues.length > 0) {
            return loadingTypeValues.map((kv) => ({
                value: kv.keywordvalue,
                label: kv.keyworddisplay || kv.keywordvalue,
            }))
        }

        // Fallback defaults
        return [
            { value: 'PERCENTAGE', label: 'Percentage' },
            { value: 'FLAT', label: 'Flat Amount' },
        ]
    }, [productConfig?.keywordValues])

    // Handler to open loading modal with prefilled data from rawInputData
    const handleOpenLoadingModal = useCallback(() => {
        const rawInput = quotationData?.rawInputData as
            | Record<string, unknown>
            | undefined

        if (rawInput) {
            // Check if loading or discount was previously applied
            const existingLoadingValue = rawInput.LOADINGVALUE as
                | number
                | undefined
            const existingDiscountValue = rawInput.DISCOUNTVALUE as
                | number
                | undefined

            if (existingLoadingValue && existingLoadingValue > 0) {
                // Prefill loading values
                setAdjustmentMode('loading')
                setLoadingType((rawInput.LOADINGTYPE as string) || 'PERCENTAGE')
                setLoadingValue(String(existingLoadingValue))
            } else if (existingDiscountValue && existingDiscountValue > 0) {
                // Prefill discount values
                setAdjustmentMode('discount')
                setLoadingType(
                    (rawInput.DISCOUNTTYPE as string) || 'PERCENTAGE'
                )
                setLoadingValue(String(existingDiscountValue))
            } else {
                // No previous adjustment - reset to defaults
                setAdjustmentMode('loading')
                setLoadingType('PERCENTAGE')
                setLoadingValue('')
            }

            // Clear reason for new entry
            setLoadingReason('')
        } else {
            // No raw input data - reset to defaults
            setAdjustmentMode('loading')
            setLoadingType('PERCENTAGE')
            setLoadingValue('')
            setLoadingReason('')
        }

        setShowLoadingModal(true)
    }, [quotationData?.rawInputData])

    const [isSubmittingAdjustment, setIsSubmittingAdjustment] = useState(false)

    const handleAddLoading = useCallback(async () => {
        if (!quotationData || !loadingValue) return

        const value = parseFloat(loadingValue)
        if (isNaN(value) || value <= 0) {
            showToast(
                t('underwriting.invalidValue', 'Please enter a valid value'),
                'error'
            )
            return
        }

        setIsSubmittingAdjustment(true)

        try {
            // Prepare the adjustment data based on mode
            const adjustmentValues: Record<string, unknown> = {}
            if (adjustmentMode === 'loading') {
                adjustmentValues.LOADINGTYPE = loadingType
                adjustmentValues.LOADINGVALUE = value
                // Clear discount if setting loading
                adjustmentValues.DISCOUNTTYPE = 'PERCENTAGE'
                adjustmentValues.DISCOUNTVALUE = 0
            } else {
                adjustmentValues.DISCOUNTTYPE = loadingType
                adjustmentValues.DISCOUNTVALUE = value
                // Clear loading if setting discount
                adjustmentValues.LOADINGTYPE = 'PERCENTAGE'
                adjustmentValues.LOADINGVALUE = 0
            }

            // Merge adjustment values with existing quotation data
            const fullQuotationData: Record<string, unknown> = {
                ...(quotationData.rawInputData || {}),
                ...adjustmentValues,
                PR_ID: Number(quotationData.productid), // Product ID - required by API
            }

            // Save quotation with merged adjustment values
            await saveQuotation(
                Number(quotationData.productid),
                quotationData.lob,
                quotationData.sublob,
                fullQuotationData,
                { quotationid: quotationData.quotationid },
                { status: 'DRAFT' }
            )

            // Build API params from raw data (UW adjustment — no visibility filtering needed)
            const validKeywords =
                productConfig?.keywords.map((k) => k.keyword) || []
            const inputparams = buildFormDataParams({
                lob: quotationData.lob,
                formData: fullQuotationData,
                validKeywords,
                productKeywords: productConfig?.keywords,
            })

            // Recalculate premium with full data
            const calcResponse = await calculateQuote(
                quotationData.lob,
                quotationData.sublob,
                Number(quotationData.productid),
                inputparams,
                quotationData.quotationid
            )

            if (calcResponse.statusCode !== 200) {
                showToast(
                    t(
                        'underwriting.recalculationFailed',
                        'Failed to recalculate premium'
                    ),
                    'error'
                )
                return
            }

            // Save comment if reason was provided
            if (loadingReason.trim() && user?.id) {
                const commentText =
                    adjustmentMode === 'loading'
                        ? t(
                              'underwriting.loadingComment',
                              'Loading applied: {{type}} {{value}}{{unit}}. Reason: {{reason}}',
                              {
                                  type: loadingType,
                                  value: value,
                                  unit: loadingType === 'PERCENTAGE' ? '%' : '',
                                  reason: loadingReason,
                              }
                          )
                        : t(
                              'underwriting.discountComment',
                              'Discount applied: {{type}} {{value}}{{unit}}. Reason: {{reason}}',
                              {
                                  type: loadingType,
                                  value: value,
                                  unit: loadingType === 'PERCENTAGE' ? '%' : '',
                                  reason: loadingReason,
                              }
                          )

                await saveActivityComment({
                    comments: commentText,
                    createdby: user.id,
                    filterparam: { quotationid: quotationData.quotationid },
                })
            }

            showToast(
                adjustmentMode === 'loading'
                    ? t(
                          'underwriting.loadingApplied',
                          'Loading applied successfully'
                      )
                    : t(
                          'underwriting.discountApplied',
                          'Discount applied successfully'
                      ),
                'success'
            )

            // Reset form and close modal
            setLoadingValue('')
            setLoadingReason('')
            setLoadingType('PERCENTAGE')
            setShowLoadingModal(false)

            // Refetch quotation data to get updated premium
            refetch()
        } catch (error) {
            logger.error(
                'ApplicationDetail',
                'Failed to apply adjustment',
                error
            )
            showToast(
                t(
                    'underwriting.adjustmentFailed',
                    'Failed to apply adjustment'
                ),
                'error'
            )
        } finally {
            setIsSubmittingAdjustment(false)
        }
    }, [
        quotationData,
        loadingValue,
        loadingType,
        loadingReason,
        adjustmentMode,
        user,
        productConfig,
        showToast,
        t,
        refetch,
    ])

    /**
     * Navigate to quote wizard with specified mode
     * @param mode - 'view' (read-only), 'edit' (UW editing), 'continue' (owner continuing workflow)
     */
    const handleViewQuote = useCallback(
        async (mode: 'view' | 'edit' | 'continue' = 'view') => {
            if (!quotationData) return

            // For view/edit modes, set forceReviewStep so BaseQuoteWizard
            // navigates to the review step after loading data.
            // For 'continue' mode, let the wizard resume at the saved step.
            storage.setData('selectedConfig', {
                quotationid: quotationData.quotationid,
                prospectid: quotationData.prospectid,
                proposalid: null,
                lob: quotationData.lob,
                sublob: quotationData.sublob,
                productid: quotationData.productid,
                ...(mode !== 'continue' && { forceReviewStep: true }),
            })

            // Encrypt product ID for URL
            const encryptedProductId = await encryptForUrl(
                quotationData.productid
            )

            // Build URL — forceReviewStep in storage handles navigation to review step
            // 'continue' mode = no mode param (normal wizard flow for owner)
            const basePath = `/product/quote/${quotationData.lob}/${quotationData.sublob}/${encryptedProductId}`
            const url =
                mode === 'continue' ? basePath : `${basePath}?mode=${mode}`
            navigate(url)
        },
        [quotationData, navigate]
    )

    return {
        // Navigation
        navigate,
        goBack,
        quotationId,
        isViewMode,
        isReviewMode,
        isOwnerContext,

        // Data
        quotationData,
        productName,
        productConfig,
        lobDisplay,
        subLobDisplay,
        stpRulesList,
        stpInspectionList,
        premiumData,
        proposerForDetails,
        locationsForDetails,
        userWorkflow,

        // Loading/Error states
        isDecrypting,
        isLoading,
        isError,
        error,
        isFetching,
        refetch,

        // UI State
        activeTab,
        setActiveTab,
        isCommentSidebarOpen,
        setIsCommentSidebarOpen,
        showLoadingModal,
        setShowLoadingModal,
        adjustmentMode,
        setAdjustmentMode,
        loadingType,
        setLoadingType,
        loadingValue,
        setLoadingValue,
        loadingReason,
        setLoadingReason,
        isExecutingAction,
        executingActionCode,
        isSubmittingAdjustment,
        showActionResult,
        actionResultType,

        // Permissions & Capabilities
        canAddLoading,
        canContinueQuote,

        // Handlers
        handleWorkflowAction,
        handleActionResultClose,
        handleOpenLoadingModal,
        handleCloseLoadingModal,
        handleAddLoading,
        handleViewQuote,

        // Modal options from API
        adjustmentTypeOptions,

        // Translation
        t,
    }
}
