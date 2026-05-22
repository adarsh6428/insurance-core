/**
 * Motor Quote Wizard
 * Main 6-step wizard shell for agent motor insurance quoting.
 * Steps: Vehicle → Customise → Review → Proposal → Payment → Policy
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react'

import { Car } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { useProductsList } from '@/hooks/queries/useProductsList'
import {
    evaluateDefaultValue,
    parseKeywordMetadata,
    toProductKeywordOptions,
} from '@/services/productConfig/fieldUtils'
import { sortBySequence } from '@/utils/sortingUtils'
import { WizardHeader } from '../../NewBusiness/Shared/components/WizardHeader'
import { StepProgressBar } from '../../NewBusiness/Shared/components/StepProgressBar'
import type { StepDefinition } from '../../NewBusiness/Shared/components/StepProgressBar'
import { VehicleStep } from './steps/VehicleStep'
import { CustomiseStep } from './steps/CustomiseStep'
import { ReviewStep } from './steps/ReviewStep'
import { motorAgentWizardSteps } from './config/motorConfig'
import { useMotorWizardFlow } from './hooks/useMotorWizardFlow'
import { useMotorPremium } from './hooks/useMotorPremium'
import {
    useMotorProductData,
    useCreateMotorProposal,
} from '../hooks/queries/useMotorQueries'
import { useAuthStore } from '@/store/authStore'
import { PATHS } from '@/routes/paths'
import {
    MOTOR_WIZARD_STEPS,
    COVERAGE_GROUP_TO_CATEGORY,
    MOTOR_CUSTOMER_TYPES,
} from '../constants/motor'
import type {
    IMotorAddOn,
    IMotorAddOnInput,
    IMotorCoverageOption,
    IMotorVehicleData,
    MotorCoverageType,
    MotorSegment,
    MotorAddOnCategory,
} from '../types/motor.types'

const motorStepDefinitions: StepDefinition[] = motorAgentWizardSteps.map(
    (s) => ({
        id: s.stepNumber,
        name: s.label,
        key: s.key,
        description: s.description,
    })
)

type FlagKeywordMeta = {
    uisubsection?: string
    COVERAGEGROUP?: string
    COVEROPTMAND?: string
    COVERAGECATEGORY?: string
}

function normalizeGroup(g: string | undefined): string | undefined {
    if (!g) return undefined
    if (g.startsWith('CVGRP_')) return g
    const m: Record<string, string> = {
        OD: 'CVGRP_OD',
        TP: 'CVGRP_TP',
        PA: 'CVGRP_PA',
        LL: 'CVGRP_LL',
        ADDON: 'CVGRP_ADDON',
    }
    return m[g] ?? g
}

// Maps product keyword names → IMotorVehicleData field names for default value seeding
const KEYWORD_TO_VEHICLE_FIELD: Partial<
    Record<string, keyof IMotorVehicleData>
> = {
    MAKECODE: 'makeCode',
    MODELCODE: 'modelCode',
    VEHICLECODE: 'variantCode',
    MANUFACTUREYEAR: 'year',
    REGISTRATIONDATE: 'registrationDate',
    RTOLOCATIONCODE: 'rtoLocationCode',
    FUELTYPE: 'fuelType',
    SEATINGCAPACITY: 'seatingCapacity',
    POLICYSTARTDATE: 'policyStartDate',
    POLICYENDDATE: 'policyEndDate',
}
const VEHICLE_FIELD_KEYWORDS = new Set(Object.keys(KEYWORD_TO_VEHICLE_FIELD))

function buildMotorFormulaContext(
    vehicleData: Partial<IMotorVehicleData>,
    coverageType: MotorCoverageType | null
): Record<string, string | number> {
    const context: Record<string, string | number> = {
        POLICYTYPE: coverageType ?? '',
        PR_PT: 1,
        TYPEOFBUSINESS: vehicleData.isRenewal ? 'ROLLOVER' : 'NEWBUSINESS',
        CUSTOMERTYPE:
            vehicleData.customerType ?? MOTOR_CUSTOMER_TYPES.INDIVIDUAL,
    }
    for (const [kwName, fieldName] of Object.entries(
        KEYWORD_TO_VEHICLE_FIELD
    )) {
        const val = (vehicleData as Record<string, unknown>)[fieldName]
        if (val !== undefined && val !== null && val !== '') {
            context[kwName] = typeof val === 'number' ? val : String(val)
        }
    }
    return context
}

export const MotorQuoteWizard = overridable('MotorQuoteWizard', () => {
    const { t } = useTranslation()
    const { sublob: urlSublob } = useParams<{ sublob?: string }>()
    const { data: allProducts } = useProductsList({ lob: 'MOTO' })

    const {
        currentStep,
        formData,
        updateProduct,
        updateVehicleData,
        updateCoverageType,
        updateIDVConfig,
        updateNCBConfig,
        updateRenewalData,
        toggleAddOn,
        updateAddOnInput,
        setSelectedAddOns,
        setAddOnInputValues,
        updateSelectedPackage,
        setPremiumBreakdown,
        setProposalId,
        goToStep,
        goNext,
        goPrev,
        canGoNext,
        stepIndex,
    } = useMotorWizardFlow()

    const navigate = useNavigate()
    const user = useAuthStore((s) => s.user)
    const { mutateAsync: createProposal, isPending: isCreatingProposal } =
        useCreateMotorProposal()

    const handleContinueToProposal = useCallback(async () => {
        const quotationId =
            formData.quotationId ?? formData.premiumBreakdown?.quotationId
        if (!quotationId) return
        try {
            const result = await createProposal({
                quotationid: quotationId,
                stagecode: 'FINALIZEQUOTE',
                effectivedate:
                    formData.vehicleData.policyStartDate ??
                    new Date().toISOString().split('T')[0],
                userid: user?.email ?? user?.id ?? '',
            })
            const proposalId = (
                result as { data?: { response?: { proposalid?: string } } }
            )?.data?.response?.proposalid
            if (proposalId) {
                setProposalId(proposalId)
                navigate(
                    `${PATHS.PRODUCT.MOTOR_PROPOSAL_WIZARD}` +
                        `?quotationId=${quotationId}` +
                        `&proposalId=${proposalId}` +
                        `&productId=${formData.productId ?? ''}` +
                        `&lob=${formData.lob ?? ''}` +
                        `&sublob=${formData.sublob ?? ''}` +
                        `&totalPremium=${formData.premiumBreakdown?.totalPremium ?? 0}`
                )
            }
        } catch {
            // error handled by React Query
        }
    }, [
        formData.quotationId,
        formData.premiumBreakdown?.quotationId,
        formData.premiumBreakdown?.totalPremium,
        formData.vehicleData.policyStartDate,
        formData.productId,
        formData.lob,
        formData.sublob,
        createProposal,
        user,
        setProposalId,
        navigate,
    ])

    useEffect(() => {
        if (!urlSublob || formData.productId || !allProducts?.length) return
        const match = allProducts.find(
            (p) => p.sublob.toUpperCase() === urlSublob.toUpperCase()
        )
        if (match) {
            updateProduct(match.productid, match.lob, match.sublob)
        }
    }, [urlSublob, allProducts, formData.productId, updateProduct])

    // Guard: if user refreshes at a step that requires vehicle data but state is
    // lost (in-memory), redirect back to vehicle step to re-enter registration.
    useEffect(() => {
        if (!allProducts?.length) return // wait for products to load first
        const stepsRequiringVehicle = [
            MOTOR_WIZARD_STEPS.CUSTOMISE,
            MOTOR_WIZARD_STEPS.REVIEW,
        ]
        if (
            stepsRequiringVehicle.includes(currentStep as MOTOR_WIZARD_STEPS) &&
            !formData.vehicleData.registrationNumber
        ) {
            goToStep(MOTOR_WIZARD_STEPS.VEHICLE)
        }
    }, [
        currentStep,
        formData.vehicleData.registrationNumber,
        goToStep,
        allProducts,
    ])

    const { isCalculating } = useMotorPremium((breakdown) => {
        setPremiumBreakdown(breakdown)
    })

    const { data: productConfig, isLoading: isProductLoading } =
        useMotorProductData(
            formData.productId ?? 0,
            formData.lob ?? '',
            formData.sublob ?? ''
        )

    // Seed vehicleData defaults from productConfig keywords
    const lastSeededProductIdRef = useRef<number | undefined>(undefined)
    useEffect(() => {
        if (!productConfig?.keywords?.length) return
        if (productConfig.productId === lastSeededProductIdRef.current) return
        lastSeededProductIdRef.current = productConfig.productId

        const relevantKeywords = productConfig.keywords.filter((k) =>
            VEHICLE_FIELD_KEYWORDS.has(k.keyword)
        )
        const formulaContext: Record<string, string | number> = {
            PR_PT: 1, // Policy term (years) — needed for POLICYENDDATE = DATE(@POLICYSTARTDATE, +@PR_PT Y, -1D)
        }
        for (let pass = 0; pass < 3; pass++) {
            for (const keyword of relevantKeywords) {
                if (formulaContext[keyword.keyword] !== undefined) continue
                const hasFieldRef = keyword.defaultvalue?.includes('@') ?? false
                if (pass === 0 && hasFieldRef) continue
                const options = toProductKeywordOptions(
                    productConfig.keywordValues[keyword.keyword] ?? []
                )
                const defaultVal = evaluateDefaultValue(
                    keyword,
                    options,
                    pass > 0 ? formulaContext : undefined
                )
                if (defaultVal) formulaContext[keyword.keyword] = defaultVal
            }
        }

        const vehicleDefaults: Partial<IMotorVehicleData> = {}
        for (const [kwName, value] of Object.entries(formulaContext)) {
            const fieldName = KEYWORD_TO_VEHICLE_FIELD[kwName]
            if (!fieldName) continue
            if (fieldName === 'year' || fieldName === 'seatingCapacity') {
                ;(vehicleDefaults as Record<string, unknown>)[fieldName] =
                    Number(value)
            } else {
                ;(vehicleDefaults as Record<string, unknown>)[fieldName] = value
            }
        }
        if (Object.keys(vehicleDefaults).length > 0) {
            updateVehicleData(vehicleDefaults)
        }
    }, [productConfig, updateVehicleData])

    const coverageOptions = useMemo<IMotorCoverageOption[]>(() => {
        if (!productConfig) return []
        const values = productConfig.keywordValues['POLICYTYPE'] ?? []
        const seen = new Set<string>()
        return values
            .filter((v) => {
                if (seen.has(v.keywordvalue)) return false
                seen.add(v.keywordvalue)
                return true
            })
            .map((v) => ({
                coverageType: v.keywordvalue as MotorCoverageType,
                displayName: v.keyworddisplay || v.keywordvalue,
                description: '',
                highlights: [],
                isPopular: v.defaultselected,
                applicableSegments: [formData.sublob ?? ''] as MotorSegment[],
            }))
    }, [productConfig, formData.sublob])

    // Auto-select the default coverage type when coverageOptions first becomes available
    // or after a product change resets coverageType to null
    useEffect(() => {
        if (coverageOptions.length === 0 || formData.coverageType !== null)
            return
        const defaultOption = coverageOptions.find((opt) => opt.isPopular)
        if (defaultOption) {
            updateCoverageType(defaultOption.coverageType)
        }
    }, [coverageOptions, formData.coverageType, updateCoverageType])

    // Build add-ons purely from _FLAG keywords with non-empty coveragecode
    // ISBREAKIN_FLAG is auto-excluded because its coveragecode is empty in the API response
    const addOnsFromConfig = useMemo<IMotorAddOn[]>(() => {
        if (!productConfig?.keywords) return []

        // Pre-group non-FLAG keywords by coveragecode to avoid N+1 scan per add-on
        const inputKeywordsByCode = new Map<
            string,
            typeof productConfig.keywords
        >()
        for (const k of productConfig.keywords) {
            if (
                !k.coveragecode ||
                k.keyword.endsWith('_FLAG') ||
                k.defaultuibehavior === 'HIDE'
            )
                continue
            const list = inputKeywordsByCode.get(k.coveragecode) ?? []
            list.push(k)
            inputKeywordsByCode.set(k.coveragecode, list)
        }

        const seenCodes = new Set<string>()
        return productConfig.keywords
            .filter((k) => {
                if (!k.keyword.endsWith('_FLAG') || !k.coveragecode)
                    return false
                if (seenCodes.has(k.coveragecode)) return false
                seenCodes.add(k.coveragecode)
                return true
            })
            .map((flagKeyword) => {
                const coveragecode = flagKeyword.coveragecode!
                const meta = parseKeywordMetadata(
                    flagKeyword
                ) as FlagKeywordMeta

                // All classification comes from keyword metadata only
                const rawGroup = meta?.COVERAGEGROUP

                const category: MotorAddOnCategory =
                    (meta?.uisubsection as MotorAddOnCategory | undefined) ??
                    (rawGroup
                        ? (COVERAGE_GROUP_TO_CATEGORY[rawGroup] as
                              | MotorAddOnCategory
                              | undefined)
                        : undefined) ??
                    'LIFESTYLE'

                const inputs: IMotorAddOnInput[] = sortBySequence(
                    inputKeywordsByCode.get(coveragecode) ?? []
                ).map((k) => ({
                    ...k,
                    options: productConfig.keywordValues[k.keyword] ?? [],
                }))

                const isMandatory = meta?.COVEROPTMAND === 'MANDATORY'

                return {
                    addOnCode: coveragecode,
                    addOnName: flagKeyword.keywordcaption || coveragecode,
                    description: '',
                    premiumImpact: 0,
                    isSelected: formData.selectedAddOns.includes(coveragecode),
                    isRecommended: false,
                    category,
                    coveragegroup: normalizeGroup(rawGroup),
                    coveragecategory:
                        meta?.COVERAGECATEGORY as IMotorAddOn['coveragecategory'],
                    inputs,
                    isMandatory,
                    isSysMandatory: isMandatory,
                    isLockedByPackage: false,
                }
            })
    }, [productConfig, formData.selectedAddOns])

    const mandatoryCodes = useMemo(
        () =>
            addOnsFromConfig
                .filter((a) => a.isMandatory)
                .map((a) => a.addOnCode),
        [addOnsFromConfig]
    )

    const selectedAddOnsRef = useRef(formData.selectedAddOns)
    selectedAddOnsRef.current = formData.selectedAddOns

    useEffect(() => {
        if (mandatoryCodes.length === 0) return
        const missing = mandatoryCodes.filter(
            (c) => !selectedAddOnsRef.current.includes(c)
        )
        if (missing.length === 0) return
        setSelectedAddOns([...selectedAddOnsRef.current, ...missing])
    }, [mandatoryCodes, setSelectedAddOns])

    // Seed add-on FLAG defaults and input defaults from productConfig keyword defaultvalues
    const lastAddOnDefaultsKeyRef = useRef<string | undefined>(undefined)
    useEffect(() => {
        if (!productConfig?.keywords?.length) return
        const key = `${productConfig.productId}-${formData.coverageType}-${formData.vehicleData.fuelType ?? ''}`
        if (key === lastAddOnDefaultsKeyRef.current) return
        lastAddOnDefaultsKeyRef.current = key

        const formulaContext = buildMotorFormulaContext(
            formData.vehicleData,
            formData.coverageType
        )

        // Pass 1 — FLAG keywords → determine which add-ons are ON by default
        const defaultSelectedAddOns: string[] = []
        for (const keyword of productConfig.keywords) {
            if (!keyword.keyword.endsWith('_FLAG') || !keyword.coveragecode)
                continue
            const options = toProductKeywordOptions(
                productConfig.keywordValues[keyword.keyword] ?? []
            )
            const val = evaluateDefaultValue(keyword, options, formulaContext)
            if (val === 'Y') defaultSelectedAddOns.push(keyword.coveragecode)
        }

        setSelectedAddOns(defaultSelectedAddOns)
    }, [
        productConfig,
        formData.coverageType,
        formData.vehicleData,
        setSelectedAddOns,
    ])

    // Map for add-on code → name (used in ReviewStep)
    const addOnNameMap = useMemo<Record<string, string>>(() => {
        const map: Record<string, string> = {}
        for (const a of addOnsFromConfig) map[a.addOnCode] = a.addOnName
        return map
    }, [addOnsFromConfig])

    const handleStepClick = useCallback(
        (stepId: number) => {
            const step = motorAgentWizardSteps.find(
                (s) => s.stepNumber === stepId
            )
            if (step) goToStep(step.key as MOTOR_WIZARD_STEPS)
        },
        [goToStep]
    )

    const continueLabel = useMemo(() => {
        if (currentStep === MOTOR_WIZARD_STEPS.VEHICLE)
            return t('motor.vehicle.next', 'Customise Plan')
        if (currentStep === MOTOR_WIZARD_STEPS.CUSTOMISE)
            return t('motor.customise.reviewQuote', 'Review Quote')
        if (currentStep === MOTOR_WIZARD_STEPS.REVIEW)
            return t('motor.review.continueProposal', 'Continue to Proposal')
        return t('common.continue', 'Continue')
    }, [currentStep, t])

    return (
        <ErrorBoundary label="Motor Quote Wizard">
            <div className="max-w-[1400px] mx-auto">
                <WizardHeader
                    title={t('product.motorQuote.wizardTitle')}
                    subtitle={t('product.motorQuote.wizardSubtitle')}
                    icon={<Car className="w-full h-full" />}
                    hideDraftButton={true}
                />
                <StepProgressBar
                    steps={motorStepDefinitions}
                    currentStep={stepIndex + 1}
                    onStepClick={handleStepClick}
                    variant="icons"
                />

                {/* Step Content */}
                <div className="bg-gray-50 dark:bg-slate-900 min-h-screen px-4 sm:px-6 py-8">
                    <div>
                        {currentStep === MOTOR_WIZARD_STEPS.VEHICLE && (
                            <VehicleStep
                                formData={formData}
                                onProductChange={updateProduct}
                                onCoverageTypeChange={updateCoverageType}
                                onVehicleDataChange={updateVehicleData}
                                onRenewalDataChange={updateRenewalData}
                                onNext={goNext}
                                canGoNext={canGoNext}
                                coverageOptions={coverageOptions}
                                isProductLoading={isProductLoading}
                            />
                        )}

                        {currentStep === MOTOR_WIZARD_STEPS.CUSTOMISE && (
                            <CustomiseStep
                                formData={formData}
                                addOns={addOnsFromConfig}
                                onIDVChange={(idv) =>
                                    updateIDVConfig({ selectedIDV: idv })
                                }
                                onIDVConfigUpdate={updateIDVConfig}
                                onNCBChange={updateNCBConfig}
                                onAddOnToggle={toggleAddOn}
                                onAddOnInputChange={updateAddOnInput}
                                onPackageSelect={updateSelectedPackage}
                                onSetAddOns={setSelectedAddOns}
                                onSetAddOnInputValues={setAddOnInputValues}
                                onPremiumSet={setPremiumBreakdown}
                                isCalculating={isCalculating}
                                onNext={goNext}
                                continueLabel={continueLabel}
                                productData={productConfig ?? null}
                            />
                        )}

                        {currentStep === MOTOR_WIZARD_STEPS.REVIEW && (
                            <ReviewStep
                                formData={formData}
                                addOnNames={addOnNameMap}
                                onNext={handleContinueToProposal}
                                onPrev={goPrev}
                                onGoToStep={goToStep}
                                isLoading={isCreatingProposal}
                            />
                        )}
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    )
})
