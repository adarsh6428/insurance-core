/**
 * Motor Renewal Wizard
 * 4-step renewal wizard: Vehicle → Previous Policy → Customise → Review
 * After Review, calls createProposal and navigates to MotorProposalWizard.
 * TYPEOFBUSINESS = ROLLOVER is automatically sent since isRenewalJourney = true.
 */
import { RefreshCw } from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useRef } from 'react'

import { useNavigate, useSearchParams } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { useProductsList } from '@/hooks/queries/useProductsList'
import {
    evaluateDefaultValue,
    parseKeywordMetadata,
} from '@/services/productConfig/fieldUtils'
import { sortBySequence } from '@/utils/sortingUtils'
import { WizardHeader } from '../../NewBusiness/Shared/components/WizardHeader'
import { StepProgressBar } from '../../NewBusiness/Shared/components/StepProgressBar'
import type { StepDefinition } from '../../NewBusiness/Shared/components/StepProgressBar'
import { VehicleStep } from '../NewBusiness/steps/VehicleStep'
import { CustomiseStep } from '../NewBusiness/steps/CustomiseStep'
import { ReviewStep } from '../NewBusiness/steps/ReviewStep'
import { WizardBottomBar } from '../NewBusiness/components/WizardBottomBar'
import { useMotorPremium } from '../NewBusiness/hooks/useMotorPremium'
import { PreviousPolicyStep } from './steps/PreviousPolicyStep'
import { motorRenewalWizardSteps } from './config/renewalConfig'
import { useMotorRenewalFlow } from './hooks/useMotorRenewalFlow'
import { RENEWAL_PREFILL_MAP } from '../data/renewalDemoData'
import {
    useMotorProductData,
    useCreateMotorProposal,
} from '../hooks/queries/useMotorQueries'
import { useAuthStore } from '@/store/authStore'
import { PATHS } from '@/routes/paths'
import {
    MOTOR_RENEWAL_STEPS,
    COVERAGE_GROUP_TO_CATEGORY,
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

const renewalStepDefinitions: StepDefinition[] = motorRenewalWizardSteps.map(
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

export const MotorRenewalWizard = overridable('MotorRenewalWizard', () => {
    const { t } = useTranslation()
    const [searchParams] = useSearchParams()
    const policyIdParam = searchParams.get('policyId')
    const renewalPrefill = policyIdParam
        ? RENEWAL_PREFILL_MAP[policyIdParam]
        : null
    const { data: allProducts } = useProductsList({ lob: 'MOTO' })

    const {
        currentStep,
        formData,
        initializeFromPolicy,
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
        goToStep,
        goNext,
        goPrev,
        canGoNext,
        stepIndex,
    } = useMotorRenewalFlow()

    const navigate = useNavigate()
    const user = useAuthStore((s) => s.user)
    const { mutateAsync: createProposal, isPending: isCreatingProposal } =
        useCreateMotorProposal()

    const formDataRef = useRef(formData)
    formDataRef.current = formData

    // Pre-fill from URL params on mount
    useEffect(() => {
        const vehicleReg = searchParams.get('vehicleReg')

        if (renewalPrefill) {
            initializeFromPolicy(renewalPrefill)
        } else if (vehicleReg) {
            updateVehicleData({ registrationNumber: vehicleReg })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const { isCalculating } = useMotorPremium((breakdown) => {
        setPremiumBreakdown(breakdown)
    })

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
        navigate,
    ])

    const { data: productConfig, isLoading: isProductLoading } =
        useMotorProductData(
            formData.productId ?? 0,
            formData.lob ?? '',
            formData.sublob ?? ''
        )

    const lastSeededProductIdRef = useRef<number | undefined>(undefined)
    useEffect(() => {
        if (!productConfig?.keywords?.length) return
        if (productConfig.productId === lastSeededProductIdRef.current) return
        lastSeededProductIdRef.current = productConfig.productId

        const relevantKeywords = productConfig.keywords.filter((k) =>
            VEHICLE_FIELD_KEYWORDS.has(k.keyword)
        )
        const formulaContext: Record<string, string | number> = {}
        for (let pass = 0; pass < 3; pass++) {
            for (const keyword of relevantKeywords) {
                if (formulaContext[keyword.keyword] !== undefined) continue
                const hasFieldRef = keyword.defaultvalue?.includes('@') ?? false
                if (pass === 0 && hasFieldRef) continue
                const options = (
                    productConfig.keywordValues[keyword.keyword] ?? []
                ).map((o) => ({
                    value: o.keywordvalue,
                    label: o.keyworddisplay,
                    defaultSelected: o.defaultselected,
                }))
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
            // Don't overwrite pre-filled values
            const existing =
                formDataRef.current.vehicleData[
                    fieldName as keyof IMotorVehicleData
                ]
            if (
                existing !== undefined &&
                existing !== null &&
                existing !== '' &&
                existing !== 0
            )
                continue
            if (fieldName === 'year' || fieldName === 'seatingCapacity') {
                ;(vehicleDefaults as Record<string, unknown>)[fieldName] =
                    Number(value)
            } else {
                ;(vehicleDefaults as Record<string, unknown>)[fieldName] = value
            }
        }
        if (Object.keys(vehicleDefaults).length > 0)
            updateVehicleData(vehicleDefaults)
    }, [productConfig, updateVehicleData])

    // Auto-select product by sublob when products load
    useEffect(() => {
        if (!allProducts?.length || formData.productId) return

        const targetSublob =
            renewalPrefill?.sublob ?? searchParams.get('sublob')
        if (!targetSublob) return

        const match = allProducts.find(
            (p) => p.sublob?.toUpperCase() === targetSublob.toUpperCase()
        )
        if (match) {
            updateProduct(
                match.productid,
                match.lob ?? 'MOTO',
                match.sublob ?? targetSublob
            )
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allProducts, formData.productId])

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

    const addOnsFromConfig = useMemo<IMotorAddOn[]>(() => {
        if (!productConfig?.keywords) return []

        // Pre-group non-FLAG keywords by coveragecode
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

                // All classification from keyword metadata only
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

    const addOnNameMap = useMemo<Record<string, string>>(() => {
        const map: Record<string, string> = {}
        for (const a of addOnsFromConfig) map[a.addOnCode] = a.addOnName
        return map
    }, [addOnsFromConfig])

    const handleStepClick = useCallback(
        (stepId: number) => {
            const step = motorRenewalWizardSteps.find(
                (s) => s.stepNumber === stepId
            )
            if (step) goToStep(step.key)
        },
        [goToStep]
    )

    const showBottomBar = (
        [
            MOTOR_RENEWAL_STEPS.VEHICLE,
            MOTOR_RENEWAL_STEPS.CUSTOMISE,
            MOTOR_RENEWAL_STEPS.REVIEW,
        ] as string[]
    ).includes(currentStep)

    return (
        <ErrorBoundary label="Motor Renewal Wizard">
            <div className="max-w-[1400px] mx-auto">
                <WizardHeader
                    title={t(
                        'motor.renewal.wizardTitle',
                        'Motor Insurance Renewal'
                    )}
                    subtitle={t(
                        'motor.renewal.wizardSubtitle',
                        'Renew your motor insurance policy'
                    )}
                    icon={<RefreshCw className="w-full h-full" />}
                    hideDraftButton={true}
                />
                <StepProgressBar
                    steps={renewalStepDefinitions}
                    currentStep={stepIndex + 1}
                    onStepClick={handleStepClick}
                    variant="icons"
                />

                <div className="bg-gray-50 dark:bg-slate-900 min-h-screen px-4 sm:px-6 py-8">
                    <div>
                        {currentStep === MOTOR_RENEWAL_STEPS.VEHICLE && (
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

                        {currentStep ===
                            MOTOR_RENEWAL_STEPS.PREVIOUS_POLICY && (
                            <PreviousPolicyStep
                                renewalData={
                                    formData.renewalData ?? {
                                        previousPolicyNCB: 0,
                                        hasClaimedLastYear: false,
                                    }
                                }
                                onRenewalDataChange={updateRenewalData}
                                onNext={goNext}
                                onPrev={goPrev}
                            />
                        )}

                        {currentStep === MOTOR_RENEWAL_STEPS.CUSTOMISE && (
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
                                onPrev={goPrev}
                                productData={productConfig ?? null}
                            />
                        )}

                        {currentStep === MOTOR_RENEWAL_STEPS.REVIEW && (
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

                {showBottomBar && (
                    <WizardBottomBar
                        formData={formData}
                        currentStep={currentStep}
                        premiumBreakdown={formData.premiumBreakdown}
                        isCalculating={isCalculating}
                        onContinue={goNext}
                        canContinue={canGoNext}
                    />
                )}
            </div>
        </ErrorBoundary>
    )
})
