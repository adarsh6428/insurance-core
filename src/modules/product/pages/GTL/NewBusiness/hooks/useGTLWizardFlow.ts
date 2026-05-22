/**
 * useGTLWizardFlow - Orchestration hook for GTL Quote Wizard
 *
 * Manages: form state, step navigation (Next/Back), plan CRUD,
 * premium calculation, and demo mode initialization.
 */
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'

import { useProductConfig } from '@/context/ProductConfigContext'
import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    GTL_PRODUCT,
    GTL_WIZARD_STEPS,
    GTL_SA_TYPES,
    GTL_RIDER_CODES,
    GTL_RIDER_LABELS,
    GTL_PRICING_CONFIG_DEFAULTS,
} from '../../constants/gtl'
import { buildDemoClaimsExperience } from '../../services/demoData/claimsExperienceDemoData'
import { buildDemoMemberData } from '../../services/demoData/memberDemoData'
import { buildDemoBuhlmannResult } from '../../services/demoData/pricingConfigDemoData'
import {
    buildDemoQuotationAttribute,
    buildDemoProposerData,
} from '../../services/demoData/quotationDemoData'
import { buildDemoRateTableSet } from '../../services/demoData/rateTableDemoData'
import { getGTLDemoSTPRules } from '../../services/demoData/uwDemoData'
import type { ISTPRuleResult } from '../../services/demoData/uwDemoData'
import {
    calculatePerMemberPremium,
    aggregateDemographyFromMembers,
} from '../../services/gtlPerMemberCalculator'
import { calculateGTLPremium } from '../../services/gtlPremiumCalculator'
import { getGTLDemoMode } from '../../store/gtlDemoStore'
import { useGTLStore } from '../../store/gtlStore'
import type {
    IGTLFormData,
    IGTLPlanVariant,
    IGTLSTPRule,
    IGTLDemographyRow,
    IGTLRiderConfig,
    IGTLPlanPremiumSummary,
    IGTLPricingConfig,
} from '../../types/gtl.types'

// =============================================================================
// Types
// =============================================================================

/** Number of sub-tabs within the Proposer step */
const PROPOSER_SUB_STEP_COUNT = 5

/** Number of sub-tabs within the PlansManager detail view */
const PLAN_DETAIL_TAB_COUNT = 3

interface IUseGTLWizardFlowReturn {
    /** Current form data for all wizard steps */
    formData: IGTLFormData
    /** Update form data (shallow merge) */
    updateFormData: (updates: Partial<IGTLFormData>) => void
    /** Navigate to next wizard step (or sub-step) */
    goNext: () => void
    /** Navigate to previous wizard step (or sub-step) */
    goBack: () => void
    /** Navigate to specific step by key */
    goToStep: (stepKey: string) => void
    /** Current step key */
    currentStepKey: string
    /** Whether there is a next step available */
    hasNext: boolean
    /** Whether there is a previous step available */
    hasBack: boolean
    /** Add a new plan variant */
    handleAddPlan: () => void
    /** Calculate premium for a plan */
    handleCalculatePlan: (planId: string) => void
    /** Clone a plan variant */
    handleClonePlan: (planId: string) => void
    /** Delete a plan variant */
    handleDeletePlan: (planId: string) => void
    /** Submit a plan */
    handleSubmitPlan: (planId: string) => void
    /** Whether any calculation is in progress */
    isCalculating: boolean
    /** Submit the entire quotation (Review step) */
    handleSubmitQuotation: () => void
    /** Label for the next button */
    nextLabel: string
    /** STP evaluation results after submission */
    stpResults: ISTPRuleResult[]
    /** Reference number for the submitted quotation */
    submittedRefNo: string
    /** Current proposer sub-step index (0-4) */
    proposerSubStep: number
    /** Set proposer sub-step directly (for tab clicks) */
    setProposerSubStep: (index: number) => void
    /** Current plan detail tab index (0-3) when in detail view */
    planDetailTab: number
    /** Set plan detail tab directly (for tab clicks) */
    setPlanDetailTab: (index: number) => void
    /** Handle claims experience upload — parses and stores Buhlmann result */
    handleClaimsExperienceUpload: (file: File) => void
    /** Handle member template download */
    handleMemberTemplateDownload: (planId: string) => void
    /** Handle member data upload */
    handleMemberUpload: (file: File, planId: string) => void
    /** Whether demo data has been initialized for enhanced pricing */
    isDemoEnhancedReady: boolean
}

// Steps that participate in navigation (excludes payment/policyIssued for now)
const NAVIGABLE_STEPS = [
    GTL_WIZARD_STEPS.PROPOSER,
    GTL_WIZARD_STEPS.PLANS_MANAGER,
    GTL_WIZARD_STEPS.REVIEW,
    GTL_WIZARD_STEPS.RESULTS,
]

// =============================================================================
// Default Plan Factory
// =============================================================================

let _planCounter = 0

function createDefaultPlan(
    name: string,
    demography?: IGTLDemographyRow[]
): IGTLPlanVariant {
    _planCounter++
    const id = `DEMO_PLAN_${Date.now()}_${_planCounter}`

    const riderConfigs: Record<string, IGTLRiderConfig> = {}
    const riderCodes = [
        GTL_RIDER_CODES.ADB,
        GTL_RIDER_CODES.ATPD,
        GTL_RIDER_CODES.CI,
        GTL_RIDER_CODES.TI,
        GTL_RIDER_CODES.WOP,
        GTL_RIDER_CODES.SPOUSE_COVER,
        GTL_RIDER_CODES.CHILD_EDU,
    ]
    for (const code of riderCodes) {
        riderConfigs[code] = {
            code,
            name: GTL_RIDER_LABELS[code] || code,
            enabled: code === GTL_RIDER_CODES.ADB, // ADB enabled by default
            linkedToBase:
                code === GTL_RIDER_CODES.ADB || code === GTL_RIDER_CODES.ATPD,
            ratePerMille: code === GTL_RIDER_CODES.ADB ? 0.36 : undefined,
        }
    }

    return {
        quotationid: id,
        planName: name,
        quotationtype: 'PLAN',
        status: 'DRAFT',
        coverageValues: {},
        coverageSections: {},
        riderConfigs,
        enabledCoversCount: 2, // Base + ADB
        isPrimary: true,
        isDirty: false,
        riskPageValues: {},
        planDemography: demography || [],
        saType: GTL_SA_TYPES.FLAT,
    }
}

// =============================================================================
// Hook
// =============================================================================

export function useGTLWizardFlow(): IUseGTLWizardFlowReturn {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const { loadConfig } = useProductConfig()
    const {
        planVariants,
        addPlanVariant,
        updatePlanVariant,
        removePlanVariant,
        setPlanVariants,
        isEditingPlan,
        setIsEditingPlan,
        rateTableSet,
        setRateTableSet,
        claimsExperience,
        setClaimsExperience,
        buhlmannResult,
        setBuhlmannResult,
    } = useGTLStore()

    const [formData, setFormData] = useState<IGTLFormData>({
        demography: [],
        coverageSections: {},
        riderConfigs: {},
    })
    const [isCalculating, setIsCalculating] = useState(false)
    const [stpResults, setStpResults] = useState<ISTPRuleResult[]>([])
    const [submittedRefNo, setSubmittedRefNo] = useState('')
    const [proposerSubStep, setProposerSubStep] = useState(0)
    const [planDetailTab, setPlanDetailTab] = useState(0)
    const configLoaded = useRef(false)
    const defaultPlanCreated = useRef(false)

    // -------------------------------------------------------------------------
    // Load ProductConfig on mount (demo mode)
    // -------------------------------------------------------------------------
    useEffect(() => {
        if (configLoaded.current) return
        configLoaded.current = true

        loadConfig(
            GTL_PRODUCT.PRODUCT_ID,
            GTL_PRODUCT.LOB,
            GTL_PRODUCT.SUBLOB,
            'GTL',
            GTL_PRODUCT.TRANSACTION_CODE,
            GTL_PRODUCT.CALC_STEP
        ).catch((err) => {
            logger.error(
                'useGTLWizardFlow',
                'Failed to load GTL product config',
                err
            )
        })
    }, [loadConfig])

    // -------------------------------------------------------------------------
    // Step navigation (with Proposer sub-step awareness)
    // -------------------------------------------------------------------------
    const currentStepKey = searchParams.get('step') || GTL_WIZARD_STEPS.PROPOSER
    const currentNavIndex = (NAVIGABLE_STEPS as readonly string[]).indexOf(
        currentStepKey
    )
    const isOnProposer = currentStepKey === GTL_WIZARD_STEPS.PROPOSER
    const isOnPlansManager = currentStepKey === GTL_WIZARD_STEPS.PLANS_MANAGER

    // hasNext: always true on Proposer (sub-steps or next main step),
    // always true on PlansManager in detail view (sub-tabs), otherwise check nav index
    const hasNext = isOnProposer
        ? true
        : isOnPlansManager && isEditingPlan
          ? true
          : currentNavIndex < NAVIGABLE_STEPS.length - 1

    // hasBack: true on Proposer if sub-step > 0,
    // always true on PlansManager (can go back within tabs or to grid or to Proposer),
    // otherwise check nav index
    const hasBack = isOnProposer
        ? proposerSubStep > 0
        : isOnPlansManager && isEditingPlan
          ? true
          : currentNavIndex > 0

    const goToStep = useCallback(
        (stepKey: string) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                next.set('step', stepKey)
                return next
            })
            // Reset proposer sub-step when navigating to a different step
            if (stepKey !== GTL_WIZARD_STEPS.PROPOSER) {
                setProposerSubStep(0)
            }
        },
        [setSearchParams]
    )

    const goNext = useCallback(() => {
        // On Proposer: advance sub-step first, then go to next main step
        if (isOnProposer) {
            if (proposerSubStep < PROPOSER_SUB_STEP_COUNT - 1) {
                setProposerSubStep(proposerSubStep + 1)
                return
            }
            // Last sub-step → go to next main step
            const nextStep = NAVIGABLE_STEPS[currentNavIndex + 1]
            if (nextStep) goToStep(nextStep)
            return
        }
        // On PlansManager in detail view: advance through detail tabs
        if (isOnPlansManager && isEditingPlan) {
            if (planDetailTab < PLAN_DETAIL_TAB_COUNT - 1) {
                setPlanDetailTab(planDetailTab + 1)
                return
            }
            // Last tab → back to grid view
            setPlanDetailTab(0)
            setIsEditingPlan(false)
            return
        }
        if (currentNavIndex >= NAVIGABLE_STEPS.length - 1) return
        const nextStep = NAVIGABLE_STEPS[currentNavIndex + 1]
        goToStep(nextStep)
    }, [
        isOnProposer,
        proposerSubStep,
        currentNavIndex,
        goToStep,
        isOnPlansManager,
        isEditingPlan,
        planDetailTab,
        setIsEditingPlan,
    ])

    const goBack = useCallback(() => {
        // On Proposer: go back sub-step first
        if (isOnProposer) {
            if (proposerSubStep > 0) {
                setProposerSubStep(proposerSubStep - 1)
                return
            }
            // First sub-step, no further back
            return
        }
        // On PlansManager in detail view: go back through detail tabs
        if (isOnPlansManager && isEditingPlan) {
            if (planDetailTab > 0) {
                setPlanDetailTab(planDetailTab - 1)
                return
            }
            // First tab → back to grid view
            setPlanDetailTab(0)
            setIsEditingPlan(false)
            return
        }
        // Going back to Proposer from next step → land on last sub-step
        if (currentNavIndex > 0) {
            const prevStep = NAVIGABLE_STEPS[currentNavIndex - 1]
            if (prevStep === GTL_WIZARD_STEPS.PROPOSER) {
                setProposerSubStep(PROPOSER_SUB_STEP_COUNT - 1)
            }
            goToStep(prevStep)
        }
    }, [
        isOnProposer,
        proposerSubStep,
        currentNavIndex,
        goToStep,
        isOnPlansManager,
        isEditingPlan,
        planDetailTab,
        setIsEditingPlan,
    ])

    const nextLabel = useMemo(() => {
        if (currentStepKey === GTL_WIZARD_STEPS.REVIEW) {
            return t('gtl.wizard.nav.submit', 'Submit for Evaluation')
        }
        return t('gtl.wizard.nav.next', 'Next')
    }, [currentStepKey, t])

    // -------------------------------------------------------------------------
    // Form data
    // -------------------------------------------------------------------------
    const updateFormData = useCallback((updates: Partial<IGTLFormData>) => {
        setFormData((prev) => ({ ...prev, ...updates }))
    }, [])

    // -------------------------------------------------------------------------
    // Prefill proposer fields in demo mode
    // -------------------------------------------------------------------------
    const demoPrefilled = useRef(false)
    useEffect(() => {
        if (demoPrefilled.current) return
        if (!getGTLDemoMode()) return
        demoPrefilled.current = true

        const demoData = buildDemoProposerData()
        updateFormData({
            ...(demoData as unknown as Partial<IGTLFormData>),
            quotationgroupid: 'QG_DEMO_9001',
        })
    }, [updateFormData])

    // -------------------------------------------------------------------------
    // Auto-create default plan when entering Plans step with zero plans
    // -------------------------------------------------------------------------
    useEffect(() => {
        if (currentStepKey !== GTL_WIZARD_STEPS.PLANS_MANAGER) return
        if (planVariants.length > 0) return
        if (defaultPlanCreated.current) return
        if (!getGTLDemoMode()) return

        defaultPlanCreated.current = true

        // Build default demography from demo data
        const demoAttr = buildDemoQuotationAttribute('DEMOGRAPHY')
        let demography: IGTLDemographyRow[] = []
        if (demoAttr?.[0]?.quotationdata) {
            try {
                const raw = JSON.parse(
                    demoAttr[0].quotationdata as string
                ) as Array<{
                    fromage: number
                    toage: number
                    lives: number
                    totalsa: number
                }>
                demography = raw.map((r) => ({
                    fromAge: r.fromage,
                    toAge: r.toage,
                    countOfMembers: r.lives,
                    sumAssured: Math.round(r.totalsa / r.lives),
                }))
            } catch {
                // Use empty demography
            }
        }

        const plan = createDefaultPlan('Plan A', demography)
        addPlanVariant(plan)
        updateFormData({ demography })
    }, [currentStepKey, planVariants.length, addPlanVariant, updateFormData])

    // -------------------------------------------------------------------------
    // Plan management
    // -------------------------------------------------------------------------
    const handleAddPlan = useCallback(() => {
        const nextLetter = String.fromCharCode(65 + planVariants.length) // A, B, C...
        const plan = createDefaultPlan(`Plan ${nextLetter}`)
        addPlanVariant(plan)
        toast.success(
            t('gtl.wizard.plans.planAdded', 'Plan {{name}} added', {
                name: plan.planName,
            })
        )
    }, [planVariants.length, addPlanVariant, t])

    // -------------------------------------------------------------------------
    // Demo enhanced pricing init (rate table, members, claims, pricing config)
    // -------------------------------------------------------------------------
    const demoEnhancedLoaded = useRef(false)
    const [isDemoEnhancedReady, setIsDemoEnhancedReady] = useState(false)

    useEffect(() => {
        if (demoEnhancedLoaded.current) return
        if (!getGTLDemoMode()) return
        if (currentStepKey !== GTL_WIZARD_STEPS.PLANS_MANAGER) return

        demoEnhancedLoaded.current = true

        // Load demo rate table
        const demoRateTable = buildDemoRateTableSet()
        setRateTableSet(demoRateTable)

        // Load demo members
        const demoMembers = buildDemoMemberData(50)
        updateFormData({ members: demoMembers })

        // Load demo claims experience + Buhlmann
        const demoClaimsExp = buildDemoClaimsExperience()
        setClaimsExperience(demoClaimsExp)
        const demoBuhlmann = buildDemoBuhlmannResult()
        setBuhlmannResult(demoBuhlmann)

        setIsDemoEnhancedReady(true)
        logger.info(
            'useGTLWizardFlow',
            'Demo enhanced pricing data initialized'
        )
    }, [
        currentStepKey,
        setRateTableSet,
        setClaimsExperience,
        setBuhlmannResult,
        updateFormData,
    ])

    const handleCalculatePlan = useCallback(
        (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return

            setIsCalculating(true)
            updatePlanVariant(planId, { isCalculating: true })

            // Simulate async calculation
            setTimeout(() => {
                const demography = plan.planDemography || []
                const members = formData.members || []

                // Use per-member calculator when rate table and members are available
                if (rateTableSet && members.length > 0) {
                    const pricingConfig: IGTLPricingConfig =
                        plan.pricingConfig || {
                            benefitOption:
                                GTL_PRICING_CONFIG_DEFAULTS.BENEFIT_OPTION,
                            emr:
                                buhlmannResult?.emr ||
                                GTL_PRICING_CONFIG_DEFAULTS.EMR,
                            retentionLimit:
                                GTL_PRICING_CONFIG_DEFAULTS.RETENTION_LIMIT,
                            commissionPercent:
                                GTL_PRICING_CONFIG_DEFAULTS.COMMISSION_PERCENT,
                            profitMarginBase:
                                GTL_PRICING_CONFIG_DEFAULTS.PROFIT_MARGIN_BASE,
                            profitMarginRider:
                                GTL_PRICING_CONFIG_DEFAULTS.PROFIT_MARGIN_RIDER,
                            premiumFrequency:
                                GTL_PRICING_CONFIG_DEFAULTS.PREMIUM_FREQUENCY,
                            fixedCostPerPolicy:
                                GTL_PRICING_CONFIG_DEFAULTS.FIXED_COST_PER_POLICY,
                            perMemberExpense:
                                GTL_PRICING_CONFIG_DEFAULTS.PER_MEMBER_EXPENSE,
                            stampDutyRate:
                                GTL_PRICING_CONFIG_DEFAULTS.STAMP_DUTY_RATE,
                            uwCostPerFCLMember:
                                GTL_PRICING_CONFIG_DEFAULTS.UW_COST_PER_FCL_MEMBER,
                            nra: GTL_PRICING_CONFIG_DEFAULTS.NRA,
                            gstRate: GTL_PRICING_CONFIG_DEFAULTS.GST_RATE,
                            riLoading: GTL_PRICING_CONFIG_DEFAULTS.RI_LOADING,
                        }

                    try {
                        const enhancedResult = calculatePerMemberPremium({
                            members,
                            rateTable: rateTableSet,
                            pricingConfig,
                            riders: plan.riderConfigs,
                            freeCoverLimit:
                                plan.freeCoverLimit ||
                                pricingConfig.retentionLimit,
                        })

                        // Also generate legacy premium summary for backward compat
                        const premiumData: IGTLPlanPremiumSummary = {
                            basePremium:
                                enhancedResult.insuranceCost +
                                enhancedResult.reinsuranceCost,
                            riderPremiums: enhancedResult.riderTotals.map(
                                (r) => ({
                                    riderCode: r.riderCode,
                                    riderName:
                                        GTL_RIDER_LABELS[r.riderCode] ||
                                        r.riderCode,
                                    premium: r.premium,
                                })
                            ),
                            totalRiderPremium:
                                enhancedResult.riderTotals.reduce(
                                    (s, r) => s + r.premium,
                                    0
                                ),
                            netPremium: enhancedResult.netPremium,
                            gstAmount: enhancedResult.gstAmount,
                            finalPremium: enhancedResult.totalPremium,
                            ratePerMille:
                                enhancedResult.totalLives > 0
                                    ? (enhancedResult.netPremium /
                                          enhancedResult.totalSA) *
                                      1000
                                    : 0,
                            totalSA: enhancedResult.totalSA,
                            totalLives: enhancedResult.totalLives,
                        }

                        // Auto-generate demography from members
                        const autoDemography =
                            aggregateDemographyFromMembers(members)

                        // Evaluate STP rules after calculation
                        const stpRules = getGTLDemoSTPRules('nexusTech')
                        const failedRules = stpRules.filter(
                            (r) => r.status === 'FAIL' || r.status === 'WARNING'
                        )
                        const stpResult: 'PASS' | 'FAIL' = failedRules.some(
                            (r) => r.status === 'FAIL'
                        )
                            ? 'FAIL'
                            : 'PASS'
                        const stpFailedRules: IGTLSTPRule[] = failedRules.map(
                            (r) => ({
                                code: r.ruleCode,
                                message: r.message,
                                ruleGroup: r.ruleName,
                                ruleSet: `Threshold: ${r.threshold} | Actual: ${r.actualValue}`,
                            })
                        )

                        updatePlanVariant(planId, {
                            premiumData,
                            enhancedPremium: enhancedResult,
                            pricingConfig,
                            rateTableSet,
                            claimsExperience: claimsExperience || undefined,
                            buhlmannResult: buhlmannResult || undefined,
                            freeCoverLimit:
                                plan.freeCoverLimit ||
                                pricingConfig.retentionLimit,
                            planDemography:
                                autoDemography.length > 0
                                    ? autoDemography
                                    : plan.planDemography,
                            status: 'CALCULATED',
                            lastCalculatedAt: new Date().toISOString(),
                            isDirty: false,
                            isCalculating: false,
                            calculationError: null,
                            enabledCoversCount:
                                1 +
                                Object.values(plan.riderConfigs).filter(
                                    (r) => r.enabled
                                ).length,
                            stpResult,
                            stpFailedRules,
                        })

                        setIsCalculating(false)
                        toast.success(
                            t(
                                'gtl.wizard.plans.calculated',
                                'Premium calculated: {{premium}}',
                                {
                                    premium:
                                        enhancedResult.totalPremium.toLocaleString(
                                            'en-IN',
                                            {
                                                style: 'currency',
                                                currency: 'INR',
                                                maximumFractionDigits: 0,
                                            }
                                        ),
                                }
                            )
                        )
                        return
                    } catch (err) {
                        logger.error(
                            'useGTLWizardFlow',
                            'Per-member calculation failed, falling back',
                            err
                        )
                    }
                }

                // Fallback: demography-based calculator
                if (demography.length === 0) {
                    toast.error(
                        t(
                            'gtl.wizard.plans.noDemography',
                            'Please add demography data before calculating'
                        )
                    )
                    setIsCalculating(false)
                    updatePlanVariant(planId, { isCalculating: false })
                    return
                }

                const result = calculateGTLPremium({
                    demography,
                    baseRatePerMille: 1.8,
                    riders: plan.riderConfigs,
                })

                const premiumData: IGTLPlanPremiumSummary = {
                    basePremium: result.basePremium,
                    riderPremiums: Object.entries(result.riderPremiums).map(
                        ([code, premium]) => ({
                            riderCode: code,
                            riderName: GTL_RIDER_LABELS[code] || code,
                            premium,
                        })
                    ),
                    totalRiderPremium: result.totalRiderPremium,
                    netPremium: result.netPremium,
                    gstAmount: result.gstAmount,
                    finalPremium: result.finalPremium,
                    ratePerMille: result.effectiveRatePerMille,
                    totalSA: result.totalSA,
                    totalLives: result.totalLives,
                }

                // Evaluate STP rules after calculation
                const stpRulesFallback = getGTLDemoSTPRules('nexusTech')
                const failedFallback = stpRulesFallback.filter(
                    (r) => r.status === 'FAIL' || r.status === 'WARNING'
                )
                const stpResultFallback: 'PASS' | 'FAIL' = failedFallback.some(
                    (r) => r.status === 'FAIL'
                )
                    ? 'FAIL'
                    : 'PASS'
                const stpFailedFallback: IGTLSTPRule[] = failedFallback.map(
                    (r) => ({
                        code: r.ruleCode,
                        message: r.message,
                        ruleGroup: r.ruleName,
                        ruleSet: `Threshold: ${r.threshold} | Actual: ${r.actualValue}`,
                    })
                )

                updatePlanVariant(planId, {
                    premiumData,
                    status: 'CALCULATED',
                    lastCalculatedAt: new Date().toISOString(),
                    isDirty: false,
                    isCalculating: false,
                    calculationError: null,
                    enabledCoversCount:
                        1 +
                        Object.values(plan.riderConfigs).filter(
                            (r) => r.enabled
                        ).length,
                    stpResult: stpResultFallback,
                    stpFailedRules: stpFailedFallback,
                })

                setIsCalculating(false)
                toast.success(
                    t(
                        'gtl.wizard.plans.calculated',
                        'Premium calculated: {{premium}}',
                        {
                            premium: result.finalPremium.toLocaleString(
                                'en-IN',
                                {
                                    style: 'currency',
                                    currency: 'INR',
                                    maximumFractionDigits: 0,
                                }
                            ),
                        }
                    )
                )
            }, 800)
        },
        [
            planVariants,
            updatePlanVariant,
            t,
            rateTableSet,
            buhlmannResult,
            claimsExperience,
            formData.members,
        ]
    )

    const handleClonePlan = useCallback(
        (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return

            const nextLetter = String.fromCharCode(65 + planVariants.length)
            const cloned = createDefaultPlan(`Plan ${nextLetter}`)
            cloned.planDemography = plan.planDemography
                ? [...plan.planDemography]
                : []
            cloned.riderConfigs = JSON.parse(JSON.stringify(plan.riderConfigs))
            cloned.saType = plan.saType
            cloned.saMultiplier = plan.saMultiplier
            cloned.isPrimary = false

            addPlanVariant(cloned)
            toast.success(
                t('gtl.wizard.plans.cloned', 'Plan cloned as {{name}}', {
                    name: cloned.planName,
                })
            )
        },
        [planVariants, addPlanVariant, t]
    )

    const handleDeletePlan = useCallback(
        (planId: string) => {
            removePlanVariant(planId)
            toast.success(t('gtl.wizard.plans.deleted', 'Plan deleted'))
        },
        [removePlanVariant, t]
    )

    const handleSubmitPlan = useCallback(
        (planId: string) => {
            updatePlanVariant(planId, { status: 'SUBMITTED' })
            toast.success(
                t('gtl.wizard.plans.submitted', 'Plan submitted for evaluation')
            )
        },
        [updatePlanVariant, t]
    )

    // -------------------------------------------------------------------------
    // Claims experience upload handler
    // -------------------------------------------------------------------------
    const handleClaimsExperienceUpload = useCallback(
        async (file: File) => {
            try {
                if (getGTLDemoMode()) {
                    const demoData = buildDemoClaimsExperience()
                    setClaimsExperience(demoData)
                    const demoBuhlmann = buildDemoBuhlmannResult()
                    setBuhlmannResult(demoBuhlmann)
                    toast.success(
                        t(
                            'gtl.wizard.plans.demoClaimsLoaded',
                            'Demo claims data loaded'
                        )
                    )
                    return
                }

                const {
                    parseClaimsExperienceExcel,
                    calculateBuhlmannCredibility,
                } = await import('../../services/gtlClaimsExperienceService')
                const result = await parseClaimsExperienceExcel(file)
                if (result.summary.length > 0) {
                    const data = {
                        summaryByYear: result.summary,
                        details: result.details,
                        uploadedAt: new Date().toISOString(),
                    }
                    setClaimsExperience(data)

                    const totalLives = data.summaryByYear.reduce(
                        (s, y) => s + y.totalLives,
                        0
                    )
                    const totalSA = data.summaryByYear.reduce(
                        (s, y) => s + y.totalSA,
                        0
                    )
                    const buhlmann = calculateBuhlmannCredibility(
                        data,
                        1.8,
                        totalLives,
                        totalSA
                    )
                    setBuhlmannResult(buhlmann)

                    toast.success(
                        t(
                            'gtl.wizard.plans.claimsUploaded',
                            'Claims data uploaded'
                        )
                    )
                }
            } catch (err) {
                logger.error(
                    'useGTLWizardFlow',
                    'Failed to parse claims data',
                    err
                )
                toast.error(
                    t(
                        'gtl.wizard.plans.claimsParseFailed',
                        'Failed to parse claims file'
                    )
                )
            }
        },
        [t, setClaimsExperience, setBuhlmannResult]
    )

    // -------------------------------------------------------------------------
    // Member template download handler
    // -------------------------------------------------------------------------
    const handleMemberTemplateDownload = useCallback(
        async (planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return

            try {
                const { generateQuoteMemberTemplate } =
                    await import('../../services/gtlDynamicMemberTemplateService')
                const blob = await generateQuoteMemberTemplate({
                    stage: 'QUOTE',
                    baseSAType: plan.saType || GTL_SA_TYPES.FLAT,
                    designationMappings: plan.designationMappings,
                    riderSAConfigs: plan.riderSAConfigs,
                    riders: plan.riderConfigs,
                })
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = `GTL_Member_Template_${plan.planName.replace(/\s+/g, '_')}.xlsx`
                link.click()
                URL.revokeObjectURL(url)
                toast.success(
                    t(
                        'gtl.wizard.plans.templateDownloaded',
                        'Template downloaded'
                    )
                )
            } catch (err) {
                logger.error(
                    'useGTLWizardFlow',
                    'Failed to generate member template',
                    err
                )
                toast.error(
                    t(
                        'gtl.wizard.plans.templateFailed',
                        'Failed to generate template'
                    )
                )
            }
        },
        [planVariants, t]
    )

    // -------------------------------------------------------------------------
    // Member upload handler
    // -------------------------------------------------------------------------
    const handleMemberUpload = useCallback(
        async (file: File, planId: string) => {
            const plan = planVariants.find((p) => p.quotationid === planId)
            if (!plan) return

            try {
                if (getGTLDemoMode()) {
                    const demoMembers = buildDemoMemberData(50)
                    updateFormData({ members: demoMembers })
                    const autoDemography =
                        aggregateDemographyFromMembers(demoMembers)
                    if (autoDemography.length > 0) {
                        updatePlanVariant(planId, {
                            planDemography: autoDemography,
                            isDirty: true,
                        })
                    }
                    toast.success(
                        t(
                            'gtl.wizard.plans.demoMembersLoaded',
                            'Demo member data loaded (50 members)'
                        )
                    )
                    return
                }

                const { parseQuoteMemberTemplate } =
                    await import('../../services/gtlDynamicMemberTemplateService')
                const result = await parseQuoteMemberTemplate(file, {
                    stage: 'QUOTE',
                    baseSAType: plan.saType || GTL_SA_TYPES.FLAT,
                    designationMappings: plan.designationMappings,
                    riderSAConfigs: plan.riderSAConfigs,
                    riders: plan.riderConfigs,
                })

                if (result.members.length > 0) {
                    updateFormData({ members: result.members })
                    const autoDemography = aggregateDemographyFromMembers(
                        result.members
                    )
                    if (autoDemography.length > 0) {
                        updatePlanVariant(planId, {
                            planDemography: autoDemography,
                            isDirty: true,
                        })
                    }
                    toast.success(
                        t(
                            'gtl.wizard.plans.membersUploaded',
                            '{{count}} members uploaded',
                            {
                                count: result.members.length,
                            }
                        )
                    )
                }

                if (result.errors.length > 0) {
                    toast.error(
                        t(
                            'gtl.wizard.plans.memberErrors',
                            '{{count}} validation error(s) found',
                            {
                                count: result.errors.length,
                            }
                        )
                    )
                }
            } catch (err) {
                logger.error(
                    'useGTLWizardFlow',
                    'Failed to parse member data',
                    err
                )
                toast.error(
                    t(
                        'gtl.wizard.plans.memberParseFailed',
                        'Failed to parse member file'
                    )
                )
            }
        },
        [planVariants, updateFormData, updatePlanVariant, t]
    )

    // -------------------------------------------------------------------------
    // Submit entire quotation (Review step)
    // -------------------------------------------------------------------------
    const handleSubmitQuotation = useCallback(() => {
        if (planVariants.length === 0) {
            toast.error(
                t(
                    'gtl.wizard.review.noPlansError',
                    'Please create at least one plan before submitting'
                )
            )
            return
        }

        const hasCalculated = planVariants.some((p) => p.premiumData)
        if (!hasCalculated) {
            toast.error(
                t(
                    'gtl.wizard.review.noPremiumError',
                    'Please calculate premium for at least one plan'
                )
            )
            return
        }

        // Run STP simulation
        const rules = getGTLDemoSTPRules('nexusTech')
        setStpResults(rules)

        // Generate a reference number
        const refNo = `GTL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
        setSubmittedRefNo(refNo)

        // Mark all plans as submitted
        const updatedPlans = planVariants.map((p) => ({
            ...p,
            status: 'SUBMITTED' as const,
        }))
        setPlanVariants(updatedPlans)

        toast.success(
            t(
                'gtl.wizard.review.submitted',
                'Quotation submitted successfully for evaluation'
            )
        )

        // Navigate to results step instead of workspace
        setTimeout(() => {
            goToStep(GTL_WIZARD_STEPS.RESULTS)
        }, 400)
    }, [planVariants, setPlanVariants, goToStep, t])

    return {
        formData,
        updateFormData,
        goNext,
        goBack,
        goToStep,
        currentStepKey,
        hasNext,
        hasBack,
        handleAddPlan,
        handleCalculatePlan,
        handleClonePlan,
        handleDeletePlan,
        handleSubmitPlan,
        isCalculating,
        handleSubmitQuotation,
        nextLabel,
        stpResults,
        submittedRefNo,
        proposerSubStep,
        setProposerSubStep,
        planDetailTab,
        setPlanDetailTab,
        handleClaimsExperienceUpload,
        handleMemberTemplateDownload,
        handleMemberUpload,
        isDemoEnhancedReady,
    }
}
