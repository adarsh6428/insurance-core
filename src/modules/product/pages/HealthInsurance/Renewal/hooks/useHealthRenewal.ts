/**
 * useHealthRenewal — Flow state management for Health Insurance Renewal wizard
 */
import { useState, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { logger } from '@/utils/logger'
import { RENEWAL_STEP_ORDER } from '../constants'
import {
    DEMO_RENEWAL_CHANGES,
    DEMO_PREMIUM_COMPARISON,
    DEMO_AVAILABLE_ADDONS,
} from '../data/renewalDemoData'
import { DEMO_HEALTH_POLICY } from '../../data/policyDetailDemoData'
import type {
    RenewalStepKey,
    IRenewalFormData,
    IRenewalChange,
    IRenewalPremiumComparison,
} from '../types'
import type {
    IHealthInsuredMember,
    IHealthCoverItem,
} from '../../types/health.types'

function buildInitialFormData(): IRenewalFormData {
    const policy = DEMO_HEALTH_POLICY
    return {
        sourcePolicy: policy,
        planTier: policy.planTier,
        sumInsured: policy.sumInsured,
        zone: policy.zone,
        roomCategory: policy.roomCategory,
        members: policy.insuredMembers.map((m) => ({
            ...m,
            // Age forward by 1 year for renewal
            age: m.age + 1,
        })),
        covers: [
            ...policy.covers.map((c) => ({ ...c })),
            ...DEMO_AVAILABLE_ADDONS,
        ],
        premiumComparison: null,
        paymentMode: null,
        paymentRef: '',
        isSubmitted: false,
        renewedPolicyNumber: null,
    }
}

export function useHealthRenewal() {
    const [searchParams, setSearchParams] = useSearchParams()
    const [formData, setFormData] =
        useState<IRenewalFormData>(buildInitialFormData)
    const [isPremiumCalculating, setIsPremiumCalculating] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // ── Step Navigation ──────────────────────────────────────────────────────
    const currentStep =
        (searchParams.get('step') as RenewalStepKey) || RENEWAL_STEP_ORDER[0]
    const currentStepIndex = RENEWAL_STEP_ORDER.indexOf(currentStep)

    const goToStep = useCallback(
        (step: RenewalStepKey) => {
            setSearchParams({ step }, { replace: true })
            window.scrollTo({ top: 0, behavior: 'smooth' })
        },
        [setSearchParams]
    )

    const goNext = useCallback(() => {
        const nextIndex = currentStepIndex + 1
        if (nextIndex < RENEWAL_STEP_ORDER.length) {
            goToStep(RENEWAL_STEP_ORDER[nextIndex])
        }
    }, [currentStepIndex, goToStep])

    const goPrev = useCallback(() => {
        const prevIndex = currentStepIndex - 1
        if (prevIndex >= 0) {
            goToStep(RENEWAL_STEP_ORDER[prevIndex])
        }
    }, [currentStepIndex, goToStep])

    // ── Form Updates ─────────────────────────────────────────────────────────
    const updateFormData = useCallback((updates: Partial<IRenewalFormData>) => {
        setFormData((prev) => ({ ...prev, ...updates }))
    }, [])

    // ── Member Operations ────────────────────────────────────────────────────
    const addMember = useCallback((member: IHealthInsuredMember) => {
        setFormData((prev) => ({
            ...prev,
            members: [...prev.members, member],
        }))
    }, [])

    const removeMember = useCallback((memberId: string) => {
        setFormData((prev) => ({
            ...prev,
            members: prev.members.filter((m) => m.memberId !== memberId),
        }))
    }, [])

    const updateMember = useCallback(
        (memberId: string, updates: Partial<IHealthInsuredMember>) => {
            setFormData((prev) => ({
                ...prev,
                members: prev.members.map((m) =>
                    m.memberId === memberId ? { ...m, ...updates } : m
                ),
            }))
        },
        []
    )

    // ── Coverage Operations ──────────────────────────────────────────────────
    const toggleCoverage = useCallback((code: string) => {
        setFormData((prev) => ({
            ...prev,
            covers: prev.covers.map((c) =>
                c.code === code
                    ? ({
                          ...c,
                          status: c.status === 'ACTIVE' ? 'EXCLUDED' : 'ACTIVE',
                      } as IHealthCoverItem & {
                          isNew?: boolean
                          isRemoved?: boolean
                      })
                    : c
            ),
        }))
    }, [])

    // ── Premium Calculation ──────────────────────────────────────────────────
    const calculatePremium = useCallback(async () => {
        setIsPremiumCalculating(true)
        try {
            // Simulate API call
            await new Promise((resolve) => setTimeout(resolve, 1500))

            // In production, this would call ValidateAndCalculate API
            // For demo, adjust based on member count and active covers
            const activeCovers = formData.covers.filter(
                (c) => c.status === 'ACTIVE'
            )
            const addonDelta = activeCovers
                .filter((c) => c.category !== 'BASE')
                .reduce((sum, c) => sum + c.premium, 0)

            const comparison: IRenewalPremiumComparison = {
                ...DEMO_PREMIUM_COMPARISON,
                renewalTotal: DEMO_PREMIUM_COMPARISON.renewalTotal + addonDelta,
                difference: DEMO_PREMIUM_COMPARISON.difference + addonDelta,
                differencePercent: Number(
                    (
                        ((DEMO_PREMIUM_COMPARISON.difference + addonDelta) /
                            DEMO_PREMIUM_COMPARISON.currentTotal) *
                        100
                    ).toFixed(1)
                ),
            }

            updateFormData({ premiumComparison: comparison })
            logger.info('useHealthRenewal', 'Premium calculated', {
                total: comparison.renewalTotal,
            })
        } finally {
            setIsPremiumCalculating(false)
        }
    }, [formData.covers, updateFormData])

    // ── Submit Renewal ───────────────────────────────────────────────────────
    const submitRenewal = useCallback(async () => {
        setIsSubmitting(true)
        try {
            // Simulate API call
            await new Promise((resolve) => setTimeout(resolve, 2000))

            const newPolicyNumber = `POL${(2047 + Math.floor(Math.random() * 100)).toString().padStart(12, '0')}`
            updateFormData({
                isSubmitted: true,
                renewedPolicyNumber: newPolicyNumber,
            })
            logger.info('useHealthRenewal', 'Renewal submitted', {
                newPolicyNumber,
            })
        } finally {
            setIsSubmitting(false)
        }
    }, [updateFormData])

    // ── Derived Data ─────────────────────────────────────────────────────────
    const renewalChanges: IRenewalChange[] = useMemo(
        () => DEMO_RENEWAL_CHANGES,
        []
    )

    const canGoNext = useMemo(() => {
        switch (currentStep) {
            case 'policy_summary':
                return true
            case 'members_review':
                return formData.members.length > 0
            case 'coverage':
                return formData.covers.some(
                    (c) => c.category === 'BASE' && c.status === 'ACTIVE'
                )
            case 'premium_review':
                return formData.premiumComparison !== null
            case 'payment':
                return formData.paymentMode !== null
            default:
                return false
        }
    }, [currentStep, formData])

    return {
        // Step
        currentStep,
        currentStepIndex,
        goToStep,
        goNext,
        goPrev,
        canGoNext,
        // Data
        formData,
        updateFormData,
        renewalChanges,
        // Members
        addMember,
        removeMember,
        updateMember,
        // Coverage
        toggleCoverage,
        // Premium
        calculatePremium,
        isPremiumCalculating,
        // Submit
        submitRenewal,
        isSubmitting,
    }
}
