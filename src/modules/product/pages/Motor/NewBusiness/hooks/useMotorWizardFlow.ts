/**
 * Motor Wizard Flow Hook
 * Step navigation, form state management, save-on-step-advance
 */
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { getTodayApiFormat, formatApiDate } from '@/constants/date'
import { MOTOR_COVERAGE_TYPES, MOTOR_WIZARD_STEPS } from '../../constants/motor'
import type {
    IMotorFormData,
    IMotorRenewalData,
    MotorCoverageType,
} from '../../types/motor.types'

const DEFAULT_FORM_DATA: IMotorFormData = {
    productId: undefined,
    lob: undefined,
    sublob: undefined,
    vehicleData: {
        policyStartDate: getTodayApiFormat(),
        policyEndDate: (() => {
            const d = new Date()
            d.setFullYear(d.getFullYear() + 1)
            d.setDate(d.getDate() - 1)
            return formatApiDate(d)
        })(),
    },
    coverageType: null,
    idvConfig: {
        selectedIDV: 0,
        minIDV: 0,
        maxIDV: 0,
        recommendedIDV: 0,
    },
    ncbConfig: {
        ncbRate: 0,
        hasClaimedLastYear: false,
    },
    selectedAddOns: [],
    addOnInputValues: {},
    selectedPackage: null,
    premiumBreakdown: null,
    proposerData: {},
    nomineeData: {},
}

const STEP_ORDER = [
    MOTOR_WIZARD_STEPS.VEHICLE,
    MOTOR_WIZARD_STEPS.CUSTOMISE,
    MOTOR_WIZARD_STEPS.REVIEW,
] as const

interface IUseMotorWizardFlowReturn {
    currentStep: string
    formData: IMotorFormData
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
    setProposalId: (id: string) => void
    goToStep: (step: string) => void
    goNext: () => void
    goPrev: () => void
    canGoNext: boolean
    isFirstStep: boolean
    isLastStep: boolean
    stepIndex: number
    totalSteps: number
}

const useMotorWizardFlow = (): IUseMotorWizardFlowReturn => {
    const [searchParams, setSearchParams] = useSearchParams()
    const currentStep = searchParams.get('step') ?? MOTOR_WIZARD_STEPS.VEHICLE

    const [formData, setFormData] = useState<IMotorFormData>(DEFAULT_FORM_DATA)

    const stepIndex = useMemo(
        () => STEP_ORDER.indexOf(currentStep as (typeof STEP_ORDER)[number]),
        [currentStep]
    )

    const goToStep = useCallback(
        (step: string) => {
            setSearchParams({ step })
        },
        [setSearchParams]
    )

    const goNext = useCallback(() => {
        const nextIndex = stepIndex + 1
        if (nextIndex < STEP_ORDER.length) {
            goToStep(STEP_ORDER[nextIndex])
        }
    }, [stepIndex, goToStep])

    const goPrev = useCallback(() => {
        const prevIndex = stepIndex - 1
        if (prevIndex >= 0) {
            goToStep(STEP_ORDER[prevIndex])
        }
    }, [stepIndex, goToStep])

    const updateProduct = useCallback(
        (productId: number, lob: string, sublob: string) => {
            setFormData((prev) => ({
                ...prev,
                productId,
                lob,
                sublob,
                coverageType: null,
                vehicleData: {},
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
        (coverageType: MotorCoverageType) => {
            setFormData((prev) => ({ ...prev, coverageType }))
        },
        []
    )

    const updateIDVConfig = useCallback(
        (config: Partial<IMotorFormData['idvConfig']>) => {
            setFormData((prev) => ({
                ...prev,
                idvConfig: { ...prev.idvConfig, ...config },
            }))
        },
        []
    )

    const updateNCBConfig = useCallback(
        (config: Partial<IMotorFormData['ncbConfig']>) => {
            setFormData((prev) => ({
                ...prev,
                ncbConfig: { ...prev.ncbConfig, ...config },
            }))
        },
        []
    )

    const updateRenewalData = useCallback(
        (data: Partial<IMotorRenewalData>) => {
            setFormData((prev) => ({
                ...prev,
                renewalData: {
                    previousPolicyNCB: 0,
                    hasClaimedLastYear: false,
                    ...prev.renewalData,
                    ...data,
                },
            }))
        },
        []
    )

    const toggleAddOn = useCallback((addOnCode: string) => {
        setFormData((prev) => {
            const isSelected = prev.selectedAddOns.includes(addOnCode)
            return {
                ...prev,
                selectedAddOns: isSelected
                    ? prev.selectedAddOns.filter((c) => c !== addOnCode)
                    : [...prev.selectedAddOns, addOnCode],
            }
        })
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
        (data: Partial<IMotorFormData['proposerData']>) => {
            setFormData((prev) => ({
                ...prev,
                proposerData: { ...prev.proposerData, ...data },
            }))
        },
        []
    )

    const updateNomineeData = useCallback(
        (data: Partial<IMotorFormData['nomineeData']>) => {
            setFormData((prev) => ({
                ...prev,
                nomineeData: { ...prev.nomineeData, ...data },
            }))
        },
        []
    )

    const setPremiumBreakdown = useCallback(
        (breakdown: IMotorFormData['premiumBreakdown']) => {
            setFormData((prev) => ({
                ...prev,
                premiumBreakdown: breakdown,
                ...(breakdown?.quotationId
                    ? { quotationId: breakdown.quotationId }
                    : {}),
            }))
        },
        []
    )

    const setProposalId = useCallback((id: string) => {
        setFormData((prev) => ({ ...prev, proposalId: id }))
    }, [])

    // Simple canGoNext validation
    const canGoNext = useMemo(() => {
        if (currentStep === MOTOR_WIZARD_STEPS.VEHICLE) {
            const baseValid = !!(
                formData.productId &&
                formData.vehicleData.registrationNumber &&
                formData.coverageType
            )
            if (!baseValid) return false
            if (formData.vehicleData.isRenewal && formData.renewalData) {
                return !!(
                    formData.renewalData.previousInsurerName &&
                    formData.renewalData.previousYearIDV
                )
            }
            return true
        }
        if (currentStep === MOTOR_WIZARD_STEPS.CUSTOMISE) {
            return (
                formData.coverageType === MOTOR_COVERAGE_TYPES.LIABILITY ||
                formData.idvConfig.selectedIDV > 0
            )
        }
        return true
    }, [currentStep, formData])

    return {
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
        updateProposerData,
        updateNomineeData,
        setPremiumBreakdown,
        setProposalId,
        goToStep,
        goNext,
        goPrev,
        canGoNext,
        isFirstStep: stepIndex === 0,
        isLastStep: stepIndex === STEP_ORDER.length - 1,
        stepIndex,
        totalSteps: STEP_ORDER.length,
    }
}

export { useMotorWizardFlow }
