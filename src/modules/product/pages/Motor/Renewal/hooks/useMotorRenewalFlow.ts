/**
 * Motor Renewal Wizard Flow Hook
 * Extends useMotorWizardFlow with renewal-specific step order and initialisation.
 */
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { getTodayApiFormat, formatApiDate } from '@/constants/date'
import { MOTOR_RENEWAL_STEPS } from '../../constants/motor'
import type {
    IMotorFormData,
    IMotorRenewalData,
    IMotorRenewalPrefill,
    MotorCoverageType,
} from '../../types/motor.types'

const RENEWAL_STEP_ORDER = [
    MOTOR_RENEWAL_STEPS.VEHICLE,
    MOTOR_RENEWAL_STEPS.PREVIOUS_POLICY,
    MOTOR_RENEWAL_STEPS.CUSTOMISE,
    MOTOR_RENEWAL_STEPS.REVIEW,
] as const

const DEFAULT_FORM_DATA: IMotorFormData = {
    productId: undefined,
    lob: undefined,
    sublob: undefined,
    vehicleData: {
        isRenewal: true,
        policyStartDate: getTodayApiFormat(),
        policyEndDate: (() => {
            const d = new Date()
            d.setFullYear(d.getFullYear() + 1)
            d.setDate(d.getDate() - 1)
            return formatApiDate(d)
        })(),
    },
    coverageType: null,
    idvConfig: { selectedIDV: 0, minIDV: 0, maxIDV: 0, recommendedIDV: 0 },
    ncbConfig: { ncbRate: 0, hasClaimedLastYear: false },
    selectedAddOns: [],
    addOnInputValues: {},
    selectedPackage: null,
    premiumBreakdown: null,
    proposerData: {},
    nomineeData: {},
    isRenewalJourney: true,
    renewalData: { previousPolicyNCB: 0, hasClaimedLastYear: false },
}

export interface IUseMotorRenewalFlowReturn {
    currentStep: string
    formData: IMotorFormData
    initializeFromPolicy: (prefill: IMotorRenewalPrefill) => void
    updateProduct: (productId: number, lob: string, sublob: string) => void
    updateVehicleData: (data: Partial<IMotorFormData['vehicleData']>) => void
    updateCoverageType: (coverageType: MotorCoverageType) => void
    updateIDVConfig: (config: Partial<IMotorFormData['idvConfig']>) => void
    updateNCBConfig: (config: Partial<IMotorFormData['ncbConfig']>) => void
    updateRenewalData: (data: Partial<IMotorRenewalData>) => void
    toggleAddOn: (addOnCode: string) => void
    updateAddOnInput: (
        addOnCode: string,
        keyword: string,
        value: string
    ) => void
    setSelectedAddOns: (addOnCodes: string[]) => void
    setAddOnInputValues: (
        values: Record<string, Record<string, string>>
    ) => void
    updateSelectedPackage: (packageId: string | null) => void
    updateProposerData: (data: Partial<IMotorFormData['proposerData']>) => void
    updateNomineeData: (data: Partial<IMotorFormData['nomineeData']>) => void
    setPremiumBreakdown: (breakdown: IMotorFormData['premiumBreakdown']) => void
    goToStep: (step: string) => void
    goNext: () => void
    goPrev: () => void
    canGoNext: boolean
    stepIndex: number
}

export const useMotorRenewalFlow = (): IUseMotorRenewalFlowReturn => {
    const [searchParams, setSearchParams] = useSearchParams()
    const currentStep = searchParams.get('step') ?? MOTOR_RENEWAL_STEPS.VEHICLE

    const [formData, setFormData] = useState<IMotorFormData>(DEFAULT_FORM_DATA)

    const stepIndex = useMemo(
        () =>
            RENEWAL_STEP_ORDER.indexOf(
                currentStep as (typeof RENEWAL_STEP_ORDER)[number]
            ),
        [currentStep]
    )

    const goToStep = useCallback(
        (step: string) => setSearchParams({ step }),
        [setSearchParams]
    )

    const goNext = useCallback(() => {
        const nextIndex = stepIndex + 1
        if (nextIndex < RENEWAL_STEP_ORDER.length) {
            goToStep(RENEWAL_STEP_ORDER[nextIndex])
        }
    }, [stepIndex, goToStep])

    const goPrev = useCallback(() => {
        const prevIndex = stepIndex - 1
        if (prevIndex >= 0) goToStep(RENEWAL_STEP_ORDER[prevIndex])
    }, [stepIndex, goToStep])

    const initializeFromPolicy = useCallback(
        (prefill: IMotorRenewalPrefill) => {
            setFormData((prev) => ({
                ...prev,
                vehicleData: {
                    ...prev.vehicleData,
                    ...prefill.vehicleData,
                    isRenewal: true,
                },
                coverageType: prefill.coverageType,
                renewalData: prefill.renewalData,
                idvConfig: prefill.idvConfig,
                ncbConfig: prefill.ncbConfig,
                proposerData: prefill.proposerData,
                nomineeData: prefill.nomineeData ?? prev.nomineeData,
            }))
        },
        []
    )

    const updateProduct = useCallback(
        (productId: number, lob: string, sublob: string) => {
            setFormData((prev) => ({
                ...prev,
                productId,
                lob,
                sublob,
                coverageType: prev.coverageType,
                vehicleData: { ...prev.vehicleData, isRenewal: true },
            }))
        },
        []
    )

    const updateVehicleData = useCallback(
        (data: Partial<IMotorFormData['vehicleData']>) => {
            setFormData((prev) => {
                const merged = { ...prev.vehicleData, ...data }
                if (data.policyStartDate !== undefined) {
                    const start = new Date(data.policyStartDate)
                    if (!isNaN(start.getTime())) {
                        const end = new Date(start)
                        end.setFullYear(end.getFullYear() + 1)
                        end.setDate(end.getDate() - 1)
                        merged.policyEndDate = formatApiDate(end)
                    }
                }
                return { ...prev, vehicleData: merged }
            })
        },
        []
    )

    const updateCoverageType = useCallback(
        (coverageType: MotorCoverageType) =>
            setFormData((prev) => ({ ...prev, coverageType })),
        []
    )

    const updateIDVConfig = useCallback(
        (config: Partial<IMotorFormData['idvConfig']>) =>
            setFormData((prev) => ({
                ...prev,
                idvConfig: { ...prev.idvConfig, ...config },
            })),
        []
    )

    const updateNCBConfig = useCallback(
        (config: Partial<IMotorFormData['ncbConfig']>) =>
            setFormData((prev) => ({
                ...prev,
                ncbConfig: { ...prev.ncbConfig, ...config },
            })),
        []
    )

    const updateRenewalData = useCallback(
        (data: Partial<IMotorRenewalData>) =>
            setFormData((prev) => ({
                ...prev,
                renewalData: {
                    previousPolicyNCB: 0,
                    hasClaimedLastYear: false,
                    ...prev.renewalData,
                    ...data,
                },
                // Sync NCB to ncbConfig when renewal NCB changes
                ...(data.previousPolicyNCB !== undefined && {
                    ncbConfig: {
                        ...prev.ncbConfig,
                        ncbRate: data.previousPolicyNCB,
                    },
                }),
            })),
        []
    )

    const toggleAddOn = useCallback((addOnCode: string) => {
        setFormData((prev) => ({
            ...prev,
            selectedAddOns: prev.selectedAddOns.includes(addOnCode)
                ? prev.selectedAddOns.filter((c) => c !== addOnCode)
                : [...prev.selectedAddOns, addOnCode],
        }))
    }, [])

    const updateAddOnInput = useCallback(
        (addOnCode: string, keyword: string, value: string) => {
            setFormData((prev) => ({
                ...prev,
                addOnInputValues: {
                    ...prev.addOnInputValues,
                    [addOnCode]: {
                        ...prev.addOnInputValues[addOnCode],
                        [keyword]: value,
                    },
                },
            }))
        },
        []
    )

    const setSelectedAddOns = useCallback((addOnCodes: string[]) => {
        setFormData((prev) => ({ ...prev, selectedAddOns: addOnCodes }))
    }, [])

    const setAddOnInputValues = useCallback(
        (values: Record<string, Record<string, string>>) => {
            if (Object.keys(values).length === 0) return
            setFormData((prev) => ({
                ...prev,
                addOnInputValues: { ...prev.addOnInputValues, ...values },
            }))
        },
        []
    )

    const updateSelectedPackage = useCallback((packageId: string | null) => {
        setFormData((prev) => ({ ...prev, selectedPackage: packageId }))
    }, [])

    const updateProposerData = useCallback(
        (data: Partial<IMotorFormData['proposerData']>) =>
            setFormData((prev) => ({
                ...prev,
                proposerData: { ...prev.proposerData, ...data },
            })),
        []
    )

    const updateNomineeData = useCallback(
        (data: Partial<IMotorFormData['nomineeData']>) =>
            setFormData((prev) => ({
                ...prev,
                nomineeData: { ...prev.nomineeData, ...data },
            })),
        []
    )

    const setPremiumBreakdown = useCallback(
        (breakdown: IMotorFormData['premiumBreakdown']) =>
            setFormData((prev) => ({ ...prev, premiumBreakdown: breakdown })),
        []
    )

    const canGoNext = useMemo(() => {
        if (currentStep === MOTOR_RENEWAL_STEPS.VEHICLE) {
            return !!(
                formData.productId &&
                formData.vehicleData.registrationNumber &&
                formData.coverageType
            )
        }
        if (currentStep === MOTOR_RENEWAL_STEPS.PREVIOUS_POLICY) {
            return !!(
                formData.renewalData?.previousInsurerName &&
                formData.renewalData?.previousPolicyExpiry &&
                formData.renewalData?.previousYearIDV
            )
        }
        if (currentStep === MOTOR_RENEWAL_STEPS.CUSTOMISE) {
            return formData.idvConfig.selectedIDV > 0
        }
        return true
    }, [currentStep, formData])

    return {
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
        updateProposerData,
        updateNomineeData,
        setPremiumBreakdown,
        goToStep,
        goNext,
        goPrev,
        canGoNext,
        stepIndex,
    }
}
