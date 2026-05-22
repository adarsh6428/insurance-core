/**
 * Customise Step (Step 2) — "Choose Plan"
 * PlanSummaryCard + IDV Slider + NCB Selector + AddOnCategoryAccordion
 * Premium is shown in WizardBottomBar — no right panel needed.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'
import { getSelectedConfig } from '@/utils/apiClient'
import { getUser } from '@/store/authStore'
import { evaluateDefaultValue } from '@/services/productConfig/fieldUtils'
import type {
    ProductConfig,
    FieldDependency,
} from '@/services/productConfig/types'

import {
    MOTOR_SUGGESTION_METHOD,
    MOTOR_CUSTOMER_TYPES,
    MOTOR_COVERAGE_TYPES,
    MOTOR_PREMIUM_DEBOUNCE_MS,
    MOTOR_MAIN_PR_KEYS,
} from '../../constants/motor'
import { PlanSummaryCard } from '../components/PlanSummaryCard'
import { IDVSlider } from '../components/IDVSlider'
import { NCBSelector } from '../components/NCBSelector'
import { AddOnCategoryAccordion } from '../components/AddOnCategoryAccordion'
import { BaseCoversSection } from '../components/BaseCoversSection'
import { DiscountsSection } from '../components/DiscountsSection'
import { PremiumSummaryPanel } from '../components/PremiumSummaryPanel'
import {
    extractSTPResult,
    extractInspectionResult,
    extractSTPFailureDetails,
} from '@/utils/validationResultUtils'
import {
    useMotorProductSuggestion,
    useMotorCalculateFromPlan,
    useMotorCalculateAndSave,
} from '../../hooks/queries/useMotorQueries'
import type {
    IMotorFormData,
    IMotorAddOn,
    IMotorSuggestionPlan,
    IMotorSuggestionRequest,
    IMotorSuggestionPRValues,
    IMotorPlanCalcRequest,
} from '../../types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

function extractAddOnPremiums(
    pr: IMotorSuggestionPRValues,
    productData: ProductConfig | null
): { addOnCode: string; addOnName: string; amount: number }[] {
    // Build name map purely from _FLAG keywords — no coverage map
    const nameMap = new Map<string, string>()
    for (const k of productData?.keywords ?? []) {
        if (
            k.keyword.endsWith('_FLAG') &&
            k.coveragecode &&
            k.keywordcaption &&
            !nameMap.has(k.coveragecode)
        ) {
            nameMap.set(k.coveragecode, k.keywordcaption)
        }
    }

    return Object.entries(pr)
        .filter(
            ([k, v]) =>
                k.endsWith('_PREM') &&
                !MOTOR_MAIN_PR_KEYS.has(k) &&
                typeof v?.['0'] === 'number' &&
                (v['0'] as number) > 0
        )
        .map(([k, v]) => {
            const code = k.replace('_PREM', '')
            return {
                addOnCode: code,
                addOnName: nameMap.get(code) ?? code,
                amount: v['0'] as number,
            }
        })
}

function buildPremiumResult(
    pr: IMotorSuggestionPRValues,
    productData: ProductConfig | null
): NonNullable<IMotorFormData['premiumBreakdown']> {
    const get = (key: string) => (pr[key]?.['0'] as number) ?? 0
    return {
        odPremium: get('NET_OD_PREM'),
        tpPremium: get('NET_TP_PREM'),
        addOnPremiums: extractAddOnPremiums(pr, productData),
        ncbDiscount: get('APPLICABLENCB'),
        netPremium: get('TOTAL_PREM_BEFORE_TAX'),
        gst: get('TAX_AMOUNT'),
        totalPremium: get('PREMIUM_WITH_TAX'),
        stpResult: 'PENDING',
    }
}

// ─── Request Builder ──────────────────────────────────────────────────────────

function resolvePolicyDates(
    v: IMotorFormData['vehicleData'],
    productData: ProductConfig | null
): { startDate: string; endDate: string } {
    let startDate = v.policyStartDate ?? ''
    let endDate = v.policyEndDate ?? ''

    if (!startDate && productData) {
        const kw = productData.keywords.find(
            (k) => k.keyword === 'POLICYSTARTDATE'
        )
        if (kw) startDate = evaluateDefaultValue(kw, [])
    }
    if (!endDate && productData) {
        const kw = productData.keywords.find(
            (k) => k.keyword === 'POLICYENDDATE'
        )
        if (kw) {
            const ctx = startDate
                ? { POLICYSTARTDATE: startDate, PR_PT: 1 }
                : { PR_PT: 1 }
            endDate = evaluateDefaultValue(kw, [], ctx)
        }
    }
    return { startDate, endDate }
}

function getHiddenParamKeys(
    deps: FieldDependency[],
    param: Record<string, string | number | boolean>
): Set<string> {
    const hidden = new Set<string>()
    for (const dep of deps) {
        if (dep.actiontotake.toLowerCase() !== 'hide') continue
        const triggerValues = dep.changedkeywordvalue
            .split(',')
            .map((v) => v.trim())
        const currentValue = String(param[dep.changedkeyword] ?? '')
        if (triggerValues.includes(currentValue)) {
            hidden.add(dep.actionedkeyword)
        }
    }
    return hidden
}

function buildSuggestionRequest(
    formData: IMotorFormData,
    agentConfig: ReturnType<typeof getSelectedConfig>,
    fieldDependencies: FieldDependency[],
    productData: ProductConfig | null
): IMotorSuggestionRequest | null {
    const companycode = agentConfig.companycode
    const v = formData.vehicleData
    if (
        !formData.productId ||
        !v.registrationNumber ||
        !formData.lob ||
        !formData.sublob
    )
        return null

    const { startDate, endDate } = resolvePolicyDates(v, productData)
    const currentYear = new Date().getFullYear()
    const param = {
        REGISTRATIONNO: v.registrationNumber,
        FUELTYPE: v.fuelType ?? '',
        SEATINGCAPACITY: v.seatingCapacity ?? 0,
        MANUFACTUREYEAR: String(v.year ?? ''),
        AGEOFVEHICLE: v.year ? currentYear - v.year : 0,
        POLICYTYPE: formData.coverageType ?? '',
        TYPEOFBUSINESS: v.isRenewal ? 'ROLLOVER' : 'NEWBUSINESS',
        NCBONPREVIOUSPOLICY: String(formData.ncbConfig.ncbRate),
        MAKECODE: v.makeCode ?? '',
        MODELCODE: v.modelCode ?? '',
        VEHICLECODE: v.variantCode ?? '',
        CHASSISNUMBER: v.chassisNumber ?? '',
        ENGINENUMBER: v.engineNumber ?? '',
        REGISTRATIONDATE: v.registrationDate ?? '',
        POLICYSTARTDATE: startDate,
        POLICYENDDATE: endDate,
        CUSTOMERTYPE: v.customerType ?? MOTOR_CUSTOMER_TYPES.INDIVIDUAL,
        RTOLOCATIONCODE: v.rtoLocationCode ?? '',
        SOURCESYSTEM: companycode,
        AGENTTYPE: agentConfig?.agenttype ?? 'NONPOSP',
        IMDCODE: getUser()?.id ?? '',
        PR_PT: '1',
        PRCHANNEL: agentConfig?.prchannel ?? 'DIRECT',
        ODPOLICYSTARTDATE: startDate,
        ODPOLICYENDDATE: endDate,
        TPPOLICYSTARTDATE: startDate,
        TPPOLICYENDDATE: endDate,
        ...(v.isRenewal && {
            PREVIOUSPOLICY_FLAG: 'Y',
            PREVIOUSYEARPOLICYIDV:
                formData.ncbConfig.previousYearIDV ??
                formData.renewalData?.previousYearIDV ??
                0,
            ODPREVIOUSPOLICYSTARTDATE:
                formData.renewalData?.previousPolicyStartDate ?? '',
            ODPREVIOUSPOLICYENDDATE:
                formData.renewalData?.previousPolicyExpiry ?? '',
            PREVIOUSPOLICYTYPE: formData.renewalData?.previousPolicyType ?? '',
            PREVIOUSPOLICYNO: formData.renewalData?.previousPolicyNumber ?? '',
        }),
    }

    const hidden = getHiddenParamKeys(
        fieldDependencies,
        param as Record<string, string | number | boolean>
    )
    const filteredParam = Object.fromEntries(
        Object.entries(param).filter(([k]) => !hidden.has(k))
    ) as typeof param

    return {
        productid: formData.productId,
        lob: formData.lob,
        sublob: formData.sublob,
        transactioncode: 'ISSU',
        calcstep: 'NBQUOTE',
        prodtype: 'PRODUCT',
        companycode,
        suggestionmethod: MOTOR_SUGGESTION_METHOD,
        param: filteredParam,
    }
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ICustomiseStepProps {
    formData: IMotorFormData
    addOns: IMotorAddOn[]
    onIDVChange: (idv: number) => void
    onIDVConfigUpdate: (config: Partial<IMotorFormData['idvConfig']>) => void
    onNCBChange: (config: Partial<IMotorFormData['ncbConfig']>) => void
    onAddOnToggle: (addOnCode: string) => void
    onAddOnInputChange: (
        addOnCode: string,
        keyword: string,
        value: string
    ) => void
    onPackageSelect: (packageId: string | null) => void
    onSetAddOns: (addOnCodes: string[]) => void
    onSetAddOnInputValues: (
        values: Record<string, Record<string, string>>
    ) => void
    onPremiumSet: (breakdown: IMotorFormData['premiumBreakdown']) => void
    isCalculating: boolean
    onNext: () => void
    continueLabel?: string
    productData: ProductConfig | null
}

// ─── Component ────────────────────────────────────────────────────────────────

const CustomiseStep: React.FC<ICustomiseStepProps> = ({
    formData,
    addOns,
    onIDVChange,
    onIDVConfigUpdate,
    onNCBChange,
    onAddOnToggle,
    onAddOnInputChange,
    onPackageSelect,
    onSetAddOns,
    onSetAddOnInputValues,
    onPremiumSet,
    isCalculating,
    onNext,
    continueLabel,
    productData,
}) => {
    const { t } = useTranslation()
    const { premiumBreakdown, ncbConfig } = formData

    const [inputsDirty, setInputsDirty] = useState(false)

    const agentConfig = useMemo(() => getSelectedConfig(), [])
    const { mutateAsync: calculateFromPlan, isPending: isRecalculating } =
        useMotorCalculateFromPlan()
    const { mutateAsync: calculateAndSave, isPending: isReviewSaving } =
        useMotorCalculateAndSave()
    const idvRecalcTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    // Ref so the setTimeout callback always reads the latest plan without adding
    // selectedPlan to the effect deps (which would restart debounce on plan-select)
    const selectedPlanRef = useRef<IMotorSuggestionPlan | null>(null)
    // Ref so handlePlanSelect always reads the latest selectedAddOns without
    // adding formData.selectedAddOns to its useCallback dep array
    const selectedAddOnsRef = useRef(formData.selectedAddOns)
    selectedAddOnsRef.current = formData.selectedAddOns
    const suggestionRequest = useMemo(
        () =>
            buildSuggestionRequest(
                formData,
                agentConfig,
                productData?.fieldDependencies ?? [],
                productData ?? null
            ),
        [formData, agentConfig, productData]
    )

    const {
        data: suggestionPlans = [],
        isLoading: isLoadingPlans,
        isError: hasPlansError,
        refetch: retryPlans,
    } = useMotorProductSuggestion(suggestionRequest)

    const selectedPlan = useMemo(
        () =>
            suggestionPlans.find(
                (p) => p.suggestioncode === formData.selectedPackage
            ) ?? null,
        [suggestionPlans, formData.selectedPackage]
    )
    // Ref so the setTimeout callback always reads the latest plan without adding
    // selectedPlan to the effect deps (which would restart debounce on plan-select)
    selectedPlanRef.current = selectedPlan

    const handleAlaCarteSelect = useCallback(() => {
        onPackageSelect(null)
    }, [onPackageSelect])

    const handlePlanSelect = useCallback(
        (plan: IMotorSuggestionPlan) => {
            const pr = plan.suggestionoutput.calcoutput.PR
            const get = (key: string) => (pr[key]?.['0'] as number) ?? 0

            // Plan's flag decisions with package-lock status
            const planFlagDecisions = new Map(
                plan.suggestionoutput.suggestiondetail
                    .filter((d) => d.keyword.endsWith('_FLAG'))
                    .map(
                        (d) =>
                            [
                                d.keyword.replace('_FLAG', ''),
                                {
                                    isOn: d.keywordvalue === 'Y',
                                    locked: d.usepackageconfigonly,
                                },
                            ] as const
                    )
            )

            // Start from formula-seeded baseline; apply plan decisions on top
            const baseline = new Set(selectedAddOnsRef.current)
            for (const [code, { isOn, locked }] of planFlagDecisions) {
                if (isOn) {
                    baseline.add(code) // Plan ON (any) → select
                } else if (locked) {
                    baseline.delete(code) // Package-locked OFF → must deselect
                }
                // Non-locked OFF → leave baseline as-is (formula seed preserved)
            }

            const mandatoryAddOnCodes = addOns
                .filter((a) => a.isMandatory)
                .map((a) => a.addOnCode)
            mandatoryAddOnCodes.forEach((c) => baseline.add(c))
            const mergedCodes = [...baseline]

            // Build keyword→value map from non-FLAG entries (O(n) single pass)
            const kwValueMap = new Map(
                plan.suggestionoutput.suggestiondetail
                    .filter(
                        (d) =>
                            !d.keyword.endsWith('_FLAG') &&
                            d.keywordvalue !== ''
                    )
                    .map((d) => [d.keyword, d.keywordvalue] as const)
            )

            // Pre-fill add-on input values using O(1) map lookups
            const addOnLookup = new Map(addOns.map((a) => [a.addOnCode, a]))
            const prefilledInputValues: Record<
                string,
                Record<string, string>
            > = {}
            for (const code of mergedCodes) {
                const addOnDef = addOnLookup.get(code)
                if (!addOnDef?.inputs.length) continue
                const kvForAddOn: Record<string, string> = {}
                for (const inp of addOnDef.inputs) {
                    const val = kwValueMap.get(inp.keyword)
                    if (val !== undefined) {
                        kvForAddOn[inp.keyword] = val
                    }
                }
                if (Object.keys(kvForAddOn).length > 0) {
                    prefilledInputValues[code] = kvForAddOn
                }
            }

            const idv = get('VEHICLE_IDV_Y1')
            const minIDV = get('MIN_IDVVALUE')
            const maxIDV = get('MAX_IDVVALUE')

            onPackageSelect(plan.suggestioncode)
            onSetAddOns(mergedCodes)
            onSetAddOnInputValues(prefilledInputValues)

            if (minIDV > 0 && maxIDV > 0) {
                onIDVConfigUpdate({
                    minIDV,
                    maxIDV,
                    recommendedIDV: idv || minIDV,
                    selectedIDV: idv || minIDV,
                })
            } else if (idv > 0) {
                onIDVChange(idv)
            }

            onPremiumSet(buildPremiumResult(pr, productData))
            setInputsDirty(false)
        },
        [
            addOns,
            onIDVChange,
            onIDVConfigUpdate,
            onPackageSelect,
            onPremiumSet,
            onSetAddOns,
            onSetAddOnInputValues,
            productData,
        ]
    )

    const handleAddOnInputChange = useCallback(
        (addOnCode: string, keyword: string, value: string) => {
            onAddOnInputChange(addOnCode, keyword, value)
            setInputsDirty(true)
        },
        [onAddOnInputChange]
    )

    const lockedByPackageCodes = useMemo(() => {
        if (!selectedPlan) return new Set<string>()
        return new Set(
            selectedPlan.suggestionoutput.suggestiondetail
                .filter(
                    (d) => d.usepackageconfigonly && d.keyword.endsWith('_FLAG')
                )
                .map((d) => d.keyword.replace('_FLAG', ''))
        )
    }, [selectedPlan])

    const enrichedAddOns = useMemo(
        () =>
            addOns.map((a) => ({
                ...a,
                isLockedByPackage: lockedByPackageCodes.has(a.addOnCode),
            })),
        [addOns, lockedByPackageCodes]
    )

    const addOnMap = useMemo(
        () => new Map(enrichedAddOns.map((a) => [a.addOnCode, a])),
        [enrichedAddOns]
    )

    // COVERAGECATEGORY drives which section each cover appears in:
    //   'COVER'   → Base Covers card (OD or TP tab, split by COVERAGEGROUP)
    //   'ADDON'   → Add-On Covers card
    //   'DISCOUNT'→ Discounts card
    const odCovers = useMemo(
        () =>
            enrichedAddOns.filter(
                (a) =>
                    a.coveragecategory === 'COVER' &&
                    a.coveragegroup === 'CVGRP_OD'
            ),
        [enrichedAddOns]
    )

    const tpCovers = useMemo(
        () =>
            enrichedAddOns.filter(
                (a) =>
                    a.coveragecategory === 'COVER' &&
                    ['CVGRP_TP', 'CVGRP_PA', 'CVGRP_LL'].includes(
                        a.coveragegroup ?? ''
                    )
            ),
        [enrichedAddOns]
    )

    const addOnsOnly = useMemo(
        () =>
            enrichedAddOns.filter(
                (a) =>
                    a.coveragecategory === 'ADDON' ||
                    a.coveragecategory === 'LOADING'
            ),
        [enrichedAddOns]
    )

    const discounts = useMemo(
        () => enrichedAddOns.filter((a) => a.coveragecategory === 'DISCOUNT'),
        [enrichedAddOns]
    )

    const handleAddOnToggle = useCallback(
        (addOnCode: string) => {
            const a = addOnMap.get(addOnCode)
            if (a?.isMandatory || a?.isLockedByPackage) return
            onAddOnToggle(addOnCode)
            setInputsDirty(true)
        },
        [addOnMap, onAddOnToggle]
    )

    const selectedAddOnsSet = useMemo(
        () => new Set(formData.selectedAddOns),
        [formData.selectedAddOns]
    )

    const flatAddOnInputs = useMemo(
        () =>
            Object.values(formData.addOnInputValues).reduce<
                Record<string, string>
            >((acc, vals) => Object.assign(acc, vals), {}),
        [formData.addOnInputValues]
    )

    const addOnFlagValues = useMemo<Record<string, string>>(() => {
        const flags: Record<string, string> = {}
        for (const addon of enrichedAddOns) {
            flags[`${addon.addOnCode}_FLAG`] = selectedAddOnsSet.has(
                addon.addOnCode
            )
                ? 'Y'
                : 'N'
        }
        return flags
    }, [enrichedAddOns, selectedAddOnsSet])

    const buildCurrentCalcReq =
        useCallback((): IMotorPlanCalcRequest | null => {
            const currentPlan = selectedPlanRef.current
            if (!currentPlan) return null

            return {
                productid: formData.productId!,
                lob: formData.lob!,
                sublob: formData.sublob!,
                companycode: agentConfig.companycode,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                inputparams: {
                    ...currentPlan.suggestionoutput.inputstring.inputparams,
                    IDVVALUE: formData.idvConfig.selectedIDV,
                    ...addOnFlagValues,
                    ...flatAddOnInputs,
                },
            }
        }, [
            addOnFlagValues,
            flatAddOnInputs,
            formData.productId,
            formData.lob,
            formData.sublob,
            formData.idvConfig.selectedIDV,
            agentConfig,
        ])

    const handleRecalculate = useCallback(() => {
        const req = buildCurrentCalcReq()
        if (!req) return

        void calculateFromPlan(req).then((prValues) => {
            onPremiumSet(buildPremiumResult(prValues, productData))
            setInputsDirty(false)
        })
    }, [buildCurrentCalcReq, calculateFromPlan, onPremiumSet, productData])

    const handleReviewClick = useCallback(async () => {
        const req = buildCurrentCalcReq()
        if (!req) return

        const result = await calculateAndSave(req)

        const stpResult = extractSTPResult(result.validationResult)
        const stpFailureDetails = extractSTPFailureDetails(
            result.validationResult
        )
        const inspection = extractInspectionResult(result.validationResult)

        onPremiumSet({
            ...buildPremiumResult(result.prValues, productData),
            stpResult,
            stpFailureDetails,
            inspectionRequired: inspection.required,
            inspectionType: inspection.type,
            inspectionFailureReasons: inspection.failureReasons,
            quotationId: result.quotationId ?? undefined,
        })

        onNext()
    }, [
        buildCurrentCalcReq,
        calculateAndSave,
        onPremiumSet,
        onNext,
        productData,
    ])

    useEffect(() => {
        const plan = selectedPlanRef.current
        const { selectedIDV, minIDV, maxIDV } = formData.idvConfig
        if (!plan || !selectedIDV || !minIDV || !maxIDV) return
        if (
            selectedIDV ===
            (plan.suggestionoutput.calcoutput.PR.VEHICLE_IDV_Y1?.['0'] ?? 0)
        )
            return

        if (idvRecalcTimer.current) clearTimeout(idvRecalcTimer.current)

        idvRecalcTimer.current = setTimeout(() => {
            const currentPlan = selectedPlanRef.current
            if (!currentPlan) return

            const req: IMotorPlanCalcRequest = {
                productid: formData.productId!,
                lob: formData.lob!,
                sublob: formData.sublob!,
                companycode: agentConfig.companycode,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                inputparams: {
                    ...currentPlan.suggestionoutput.inputstring.inputparams,
                    IDVVALUE: selectedIDV,
                },
            }

            void calculateFromPlan(req).then((prValues) => {
                onPremiumSet(buildPremiumResult(prValues, productData))
                setInputsDirty(false)
            })
        }, MOTOR_PREMIUM_DEBOUNCE_MS)

        return () => {
            if (idvRecalcTimer.current) clearTimeout(idvRecalcTimer.current)
        }
    }, [
        formData.idvConfig.selectedIDV,
        formData.productId,
        formData.lob,
        formData.sublob,
        agentConfig,
        calculateFromPlan,
        onPremiumSet,
        productData,
    ])

    const canContinue =
        !isCalculating &&
        !isReviewSaving &&
        (formData.coverageType === MOTOR_COVERAGE_TYPES.LIABILITY ||
            formData.idvConfig.selectedIDV > 0)

    const ncbSavings = premiumBreakdown?.ncbDiscount ?? 0

    const addOnFormValues = useMemo<Record<string, string>>(
        () => ({
            POLICYTYPE: formData.coverageType ?? '',
            FUELTYPE: formData.vehicleData.fuelType ?? '',
            RTOLOCATIONCODE: formData.vehicleData.rtoLocationCode ?? '',
            TYPEOFBUSINESS: formData.vehicleData.isRenewal
                ? 'ROLLOVER'
                : 'NEWBUSINESS',
            PR_PT: '1',
            ...flatAddOnInputs,
            ...addOnFlagValues,
        }),
        [
            formData.coverageType,
            formData.vehicleData.fuelType,
            formData.vehicleData.rtoLocationCode,
            formData.vehicleData.isRenewal,
            flatAddOnInputs,
            addOnFlagValues,
        ]
    )

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
            {/* ── Left column: all configuration sections ── */}
            <div className="space-y-6 pb-6">
                {/* Section 1: Plan Selection */}
                <div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        {t('motor.customise.yourPlan', 'Your Recommended Plan')}
                    </p>
                    <PlanSummaryCard
                        plans={suggestionPlans}
                        selectedPlan={selectedPlan}
                        onPlanSelect={handlePlanSelect}
                        isLoading={isLoadingPlans}
                        hasError={hasPlansError}
                        onRetry={() => void retryPlans()}
                        addOns={enrichedAddOns}
                        onAlaCarteSelect={handleAlaCarteSelect}
                    />
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-gray-200 dark:bg-slate-700" />
                    <span className="text-xs font-medium text-gray-400 dark:text-gray-500 whitespace-nowrap">
                        {t(
                            'motor.customise.finetune',
                            'Fine-tune your coverage'
                        )}
                    </span>
                    <div className="flex-1 h-px bg-gray-200 dark:bg-slate-700" />
                </div>

                {/* IDV Slider — only for OD-bearing policies (not LIABILITY/TP-only) */}
                {formData.coverageType !== MOTOR_COVERAGE_TYPES.LIABILITY && (
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                        <IDVSlider
                            idvConfig={formData.idvConfig}
                            onChange={onIDVChange}
                        />
                        {isRecalculating && (
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                                {t(
                                    'motor.customise.updatingPremium',
                                    'Updating premium...'
                                )}
                            </p>
                        )}
                    </div>
                )}

                {/* NCB Selector */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                    <NCBSelector ncbConfig={ncbConfig} onChange={onNCBChange} />
                    {ncbSavings > 0 && (
                        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 dark:bg-green-900/20 rounded-full text-xs font-semibold text-green-700 dark:text-green-400">
                            💰{' '}
                            {t(
                                'motor.customise.ncbSavings',
                                `You save ${fmt(ncbSavings)} with ${ncbConfig.ncbRate}% NCB`
                            )}
                        </div>
                    )}
                </div>

                {/* Recalculate banner — shown when add-on inputs have changed */}
                {inputsDirty && selectedPlan && (
                    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl text-sm">
                        <p className="text-amber-800 dark:text-amber-300 font-medium">
                            {t(
                                'motor.customise.inputsChanged',
                                'Coverage inputs changed — recalculate to see updated premium.'
                            )}
                        </p>
                        <button
                            type="button"
                            onClick={handleRecalculate}
                            disabled={isRecalculating}
                            className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50"
                        >
                            {isRecalculating
                                ? t(
                                      'motor.customise.calculating',
                                      'Calculating...'
                                  )
                                : t(
                                      'motor.customise.recalculate',
                                      'Recalculate Premium'
                                  )}
                        </button>
                    </div>
                )}

                {/* Base Covers — OD/TP tabs */}
                {(odCovers.length > 0 || tpCovers.length > 0) && (
                    <BaseCoversSection
                        odCovers={odCovers}
                        tpCovers={tpCovers}
                        coverageType={formData.coverageType}
                        selectedAddOns={formData.selectedAddOns}
                        onToggle={handleAddOnToggle}
                        addOnInputValues={formData.addOnInputValues}
                        onAddOnInputChange={handleAddOnInputChange}
                        productConfig={productData}
                        formValues={addOnFormValues}
                    />
                )}

                {/* Add-On Covers */}
                {addOnsOnly.length > 0 && (
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                        <AddOnCategoryAccordion
                            addOns={addOnsOnly}
                            selectedAddOns={formData.selectedAddOns}
                            onToggle={handleAddOnToggle}
                            fuelType={formData.vehicleData.fuelType}
                            addOnInputValues={formData.addOnInputValues}
                            onAddOnInputChange={handleAddOnInputChange}
                            productConfig={productData}
                            formValues={addOnFormValues}
                        />
                    </div>
                )}

                {/* Discounts */}
                {discounts.length > 0 && (
                    <DiscountsSection
                        discounts={discounts}
                        selectedAddOns={formData.selectedAddOns}
                        onToggle={handleAddOnToggle}
                        addOnInputValues={formData.addOnInputValues}
                        onAddOnInputChange={handleAddOnInputChange}
                        productConfig={productData}
                        formValues={addOnFormValues}
                    />
                )}
            </div>

            {/* ── Right column: sticky premium summary ── */}
            <div className="sticky top-6 h-fit">
                <PremiumSummaryPanel
                    registrationNumber={formData.vehicleData.registrationNumber}
                    coverageType={formData.coverageType}
                    selectedPackage={formData.selectedPackage}
                    premiumBreakdown={premiumBreakdown}
                    isCalculating={isCalculating || isReviewSaving}
                    canContinue={canContinue}
                    onContinue={handleReviewClick}
                    continueLabel={continueLabel}
                />
            </div>
        </div>
    )
}

export { CustomiseStep }
