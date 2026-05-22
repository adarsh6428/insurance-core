/**
 * useHealthEndorsementCreate
 * Wizard state, premium calculation, and submission for health endorsement create.
 */
import { useState } from 'react'

import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'

import type { HealthEndorsementType } from '../../types/health.types'
import { DEMO_CREATE_POLICY } from '../constants/healthEndorsementCreate.constants'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface IHealthPremiumBreakdownLine {
    label: string
    amount: number
    isDiscount?: boolean
}

export interface IHealthEndorsementPremiumResult {
    additionalPremium: number
    refundPremium: number
    breakdown: IHealthPremiumBreakdownLine[]
    currentTotalPremium: number
    newTotalPremium: number
}

// ─── Premium Calculation (simulates API) ─────────────────────────────────────

/**
 * Compute pro-rata remaining factor from policy dates.
 * e.g., if 200 days remain out of 365, factor = 200/365 ≈ 0.5479
 */
function computeRemainingFactor(): number {
    const today = new Date()
    const expiry = new Date(DEMO_CREATE_POLICY.expiryDate)
    const inception = new Date(DEMO_CREATE_POLICY.inceptionDate)
    const totalDays = Math.max(
        1,
        (expiry.getTime() - inception.getTime()) / (1000 * 60 * 60 * 24)
    )
    const remainDays = Math.max(
        0,
        (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    )
    return Math.round((remainDays / totalDays) * 10000) / 10000
}

/** Split GST into CGST + SGST (9% each) */
function gstBreakdown(
    base: number
): [IHealthPremiumBreakdownLine, IHealthPremiumBreakdownLine] {
    const cgst = Math.round(base * 0.09)
    const sgst = Math.round(base * 0.09)
    return [
        { label: 'CGST @ 9%', amount: cgst },
        { label: 'SGST @ 9%', amount: sgst },
    ]
}
function gstRefundBreakdown(
    base: number
): [IHealthPremiumBreakdownLine, IHealthPremiumBreakdownLine] {
    const cgst = Math.round(base * 0.09)
    const sgst = Math.round(base * 0.09)
    return [
        { label: 'CGST refund @ 9%', amount: cgst, isDiscount: true },
        { label: 'SGST refund @ 9%', amount: sgst, isDiscount: true },
    ]
}

/**
 * Per-member annual premium derived from policy data:
 * basePremium / memberCount gives per-member cost.
 */
function perMemberAnnualPremium(): number {
    return Math.round(
        DEMO_CREATE_POLICY.basePremium / DEMO_CREATE_POLICY.memberCount
    )
}

export async function calculateHealthEndorsementPremium(
    type: HealthEndorsementType,
    formValues: Record<string, unknown>
): Promise<IHealthEndorsementPremiumResult> {
    await new Promise((resolve) => setTimeout(resolve, 1500))

    const { totalPremium, sumInsured, basePremium } = DEMO_CREATE_POLICY
    const remainingFactor = computeRemainingFactor()
    const remainingDays = Math.round(remainingFactor * 365)

    const noImpact: IHealthEndorsementPremiumResult = {
        additionalPremium: 0,
        refundPremium: 0,
        breakdown: [],
        currentTotalPremium: totalPremium,
        newTotalPremium: totalPremium,
    }

    switch (type) {
        case 'MEMBER_ADDITION': {
            const memberPrem = perMemberAnnualPremium()
            const proRata = Math.round(memberPrem * remainingFactor)
            const [cgst, sgst] = gstBreakdown(proRata)
            const gstTotal = cgst.amount + sgst.amount
            const total = proRata + gstTotal
            return {
                additionalPremium: total,
                refundPremium: 0,
                breakdown: [
                    {
                        label: `Base premium (new member, ${remainingDays} days)`,
                        amount: proRata,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + total,
            }
        }
        case 'MEMBER_DELETION': {
            const memberPrem = perMemberAnnualPremium()
            const proRata = Math.round(memberPrem * remainingFactor)
            const [cgst, sgst] = gstRefundBreakdown(proRata)
            const gstTotal = cgst.amount + sgst.amount
            const total = proRata + gstTotal
            return {
                additionalPremium: 0,
                refundPremium: total,
                breakdown: [
                    {
                        label: `Pro-rata refund (member removal, ${remainingDays} days)`,
                        amount: proRata,
                        isDiscount: true,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium - total,
            }
        }
        case 'SUM_INSURED_ENHANCEMENT': {
            const newSI = Number(formValues.newSumInsured ?? 0)
            // Rate: basePremium / sumInsured gives premium rate per ₹1 SI
            const premRate = basePremium / sumInsured
            const delta = Math.round(
                (newSI - sumInsured) * premRate * remainingFactor
            )
            const [cgst, sgst] = gstBreakdown(delta)
            const gstTotal = cgst.amount + sgst.amount
            const total = delta + gstTotal
            return {
                additionalPremium: total > 0 ? total : 0,
                refundPremium: 0,
                breakdown: [
                    {
                        label: `SI Enhancement (₹${(sumInsured / 100000).toFixed(0)}L → ₹${(newSI / 100000).toFixed(0)}L, ${remainingDays} days)`,
                        amount: delta,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + total,
            }
        }
        case 'SUM_INSURED_REDUCTION': {
            const newSI = Number(formValues.newSumInsured ?? 0)
            const premRate = basePremium / sumInsured
            const delta = Math.round(
                (sumInsured - newSI) * premRate * remainingFactor
            )
            const [cgst, sgst] = gstRefundBreakdown(delta)
            const gstTotal = cgst.amount + sgst.amount
            const total = delta + gstTotal
            return {
                additionalPremium: 0,
                refundPremium: total,
                breakdown: [
                    {
                        label: `SI Reduction (₹${(sumInsured / 100000).toFixed(0)}L → ₹${(newSI / 100000).toFixed(0)}L, ${remainingDays} days)`,
                        amount: delta,
                        isDiscount: true,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium - total,
            }
        }
        case 'PLAN_UPGRADE': {
            // Gold→Platinum differential: ~27% uplift on base premium
            const uplift = Math.round(basePremium * 0.27 * remainingFactor)
            const [cgst, sgst] = gstBreakdown(uplift)
            const gstTotal = cgst.amount + sgst.amount
            const total = uplift + gstTotal
            return {
                additionalPremium: total,
                refundPremium: 0,
                breakdown: [
                    {
                        label: `Plan upgrade differential (Gold → Platinum, ${remainingDays} days)`,
                        amount: uplift,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + total,
            }
        }
        case 'PLAN_DOWNGRADE': {
            // Gold→Silver differential: ~18% reduction on base premium
            const reduction = Math.round(basePremium * 0.18 * remainingFactor)
            const [cgst, sgst] = gstRefundBreakdown(reduction)
            const gstTotal = cgst.amount + sgst.amount
            const total = reduction + gstTotal
            return {
                additionalPremium: 0,
                refundPremium: total,
                breakdown: [
                    {
                        label: `Plan downgrade refund (Gold → Silver, ${remainingDays} days)`,
                        amount: reduction,
                        isDiscount: true,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium - total,
            }
        }
        case 'ROOM_CATEGORY_CHANGE': {
            // Room upgrade loading: ~12% of base
            const roomLoading = Math.round(basePremium * 0.12 * remainingFactor)
            const [cgst, sgst] = gstBreakdown(roomLoading)
            const gstTotal = cgst.amount + sgst.amount
            const total = roomLoading + gstTotal
            return {
                additionalPremium: total,
                refundPremium: 0,
                breakdown: [
                    {
                        label: `Room category upgrade loading (${remainingDays} days)`,
                        amount: roomLoading,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + total,
            }
        }
        case 'ZONE_CHANGE': {
            // Zone B→A upgrade: ~15% uplift on base
            const zoneUplift = Math.round(basePremium * 0.15 * remainingFactor)
            const [cgst, sgst] = gstBreakdown(zoneUplift)
            const gstTotal = cgst.amount + sgst.amount
            const total = zoneUplift + gstTotal
            return {
                additionalPremium: total,
                refundPremium: 0,
                breakdown: [
                    {
                        label: `Zone upgrade premium (Zone B → Zone A, ${remainingDays} days)`,
                        amount: zoneUplift,
                    },
                    cgst,
                    sgst,
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + total,
            }
        }
        default:
            return noImpact
    }
}

// ─── Generate Endorsement Ref ────────────────────────────────────────────────

function generateRef(): string {
    const seq = String(Math.floor(Math.random() * 99999) + 1).padStart(5, '0')
    return `HLTE/2026/${seq}`
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export interface IUseHealthEndorsementCreateReturn {
    wizardStep: number
    setWizardStep: (step: number) => void
    selectedType: HealthEndorsementType | null
    setSelectedType: (type: HealthEndorsementType | null) => void
    premiumResult: IHealthEndorsementPremiumResult | null
    isPremiumCalculating: boolean
    handleCalculatePremium: (
        type: HealthEndorsementType,
        values: Record<string, unknown>
    ) => Promise<void>
    handleSubmitEndorsement: () => Promise<void>
    isSubmitting: boolean
    resetWizard: () => void
    submittedRef: string | null
}

export function useHealthEndorsementCreate(): IUseHealthEndorsementCreateReturn {
    const [wizardStep, setWizardStep] = useState(1)
    const [selectedType, setSelectedType] =
        useState<HealthEndorsementType | null>(null)
    const [premiumResult, setPremiumResult] =
        useState<IHealthEndorsementPremiumResult | null>(null)
    const [isPremiumCalculating, setIsPremiumCalculating] = useState(false)
    const [submittedRef, setSubmittedRef] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleCalculatePremium = async (
        type: HealthEndorsementType,
        values: Record<string, unknown>
    ) => {
        setIsPremiumCalculating(true)
        try {
            const result = await calculateHealthEndorsementPremium(type, values)
            setPremiumResult(result)
        } catch (err) {
            logger.error('Premium calculation failed', String(err))
            toast.error('Failed to calculate premium impact')
        } finally {
            setIsPremiumCalculating(false)
        }
    }

    const handleSubmitEndorsement = async () => {
        setIsSubmitting(true)
        // Simulate API submission delay
        await new Promise((resolve) => setTimeout(resolve, 2000))
        const ref = generateRef()
        setSubmittedRef(ref)
        setIsSubmitting(false)
        toast.success(`Endorsement ${ref} submitted successfully`)
    }

    const resetWizard = () => {
        setWizardStep(1)
        setSelectedType(null)
        setPremiumResult(null)
        setSubmittedRef(null)
    }

    return {
        wizardStep,
        setWizardStep,
        selectedType,
        setSelectedType,
        premiumResult,
        isPremiumCalculating,
        handleCalculatePremium,
        handleSubmitEndorsement,
        isSubmitting,
        resetWizard,
        submittedRef,
    }
}
