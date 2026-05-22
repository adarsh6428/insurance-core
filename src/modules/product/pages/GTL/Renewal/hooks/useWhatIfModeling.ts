/**
 * useWhatIfModeling - Manages what-if scenario modeling for GTL renewal
 *
 * Supports up to 3 custom scenarios (+ 1 base), each with adjustable parameters:
 * lives %, SA multiplier, rate per mille, occupation mix.
 * Provides mock premium recalculation per scenario.
 */
import { useState, useCallback, useMemo, useRef } from 'react'

import { formatAmount } from '@/utils/formatters'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

export interface IGTLWhatIfScenario {
    id: string
    label: string
    isBase: boolean
    livesChangePercent: number
    saMultiplierPercent: number
    ratePerMille: number
    occupationMixShift: number
    calculatedPremium: number | null
    calculatedLives: number | null
    calculatedSA: number | null
    isCalculating: boolean
}

interface IGTLWhatIfComparisonRow {
    parameter: string
    values: Array<{ scenarioId: string; value: string }>
}

interface IUseWhatIfModelingParams {
    basePremium: number
    baseLives: number
    baseTotalSA: number
    baseRatePerMille: number
}

interface IUseWhatIfModelingReturn {
    scenarios: IGTLWhatIfScenario[]
    comparisonData: IGTLWhatIfComparisonRow[]
    addScenario: () => void
    removeScenario: (scenarioId: string) => void
    updateScenario: (
        scenarioId: string,
        updates: Partial<IGTLWhatIfScenario>
    ) => void
    calculateScenario: (scenarioId: string) => Promise<void>
    canAddScenario: boolean
}

// ============================================================================
// Constants
// ============================================================================

const MAX_SCENARIOS = 4

function createBaseScenario(
    basePremium: number,
    baseLives: number,
    baseTotalSA: number,
    baseRatePerMille: number
): IGTLWhatIfScenario {
    return {
        id: 'base',
        label: 'Current (Base)',
        isBase: true,
        livesChangePercent: 0,
        saMultiplierPercent: 0,
        ratePerMille: baseRatePerMille,
        occupationMixShift: 0,
        calculatedPremium: basePremium,
        calculatedLives: baseLives,
        calculatedSA: baseTotalSA,
        isCalculating: false,
    }
}

// ============================================================================
// Mock Calculation
// ============================================================================

function mockCalculateGTLPremium(
    _basePremium: number,
    baseLives: number,
    baseTotalSA: number,
    _baseRatePerMille: number,
    scenario: IGTLWhatIfScenario
): { premium: number; lives: number; totalSA: number } {
    const livesMultiplier = 1 + scenario.livesChangePercent / 100
    const saMultiplier = 1 + scenario.saMultiplierPercent / 100
    const adjustedLives = Math.round(baseLives * livesMultiplier)
    const adjustedSA = Math.round(baseTotalSA * saMultiplier * livesMultiplier)

    // Premium = (Total SA / 1000) * rate per mille
    let rateAdjusted = scenario.ratePerMille

    // Occupation mix shift: positive = more hazardous, increases rate
    if (scenario.occupationMixShift !== 0) {
        rateAdjusted *= 1 + scenario.occupationMixShift * 0.003
    }

    const premium = Math.round((adjustedSA / 1000) * rateAdjusted)

    return { premium, lives: adjustedLives, totalSA: adjustedSA }
}

// ============================================================================
// Hook
// ============================================================================

export function useWhatIfModeling(
    params: IUseWhatIfModelingParams
): IUseWhatIfModelingReturn {
    const scenarioCounterRef = useRef(0)
    const [scenarios, setScenarios] = useState<IGTLWhatIfScenario[]>([
        createBaseScenario(
            params.basePremium,
            params.baseLives,
            params.baseTotalSA,
            params.baseRatePerMille
        ),
    ])

    const canAddScenario = scenarios.length < MAX_SCENARIOS

    const addScenario = useCallback(() => {
        if (!canAddScenario) return
        scenarioCounterRef.current += 1
        const newScenario: IGTLWhatIfScenario = {
            id: `scenario-${scenarioCounterRef.current}`,
            label: `Scenario ${scenarioCounterRef.current}`,
            isBase: false,
            livesChangePercent: 5,
            saMultiplierPercent: 0,
            ratePerMille: params.baseRatePerMille,
            occupationMixShift: 0,
            calculatedPremium: null,
            calculatedLives: null,
            calculatedSA: null,
            isCalculating: false,
        }
        setScenarios((prev) => [...prev, newScenario])
    }, [canAddScenario, params.baseRatePerMille])

    const removeScenario = useCallback((scenarioId: string) => {
        setScenarios((prev) =>
            prev.filter((s) => s.id !== scenarioId || s.isBase)
        )
    }, [])

    const updateScenario = useCallback(
        (scenarioId: string, updates: Partial<IGTLWhatIfScenario>) => {
            setScenarios((prev) =>
                prev.map((s) =>
                    s.id === scenarioId
                        ? {
                              ...s,
                              ...updates,
                              calculatedPremium: null,
                              calculatedLives: null,
                              calculatedSA: null,
                          }
                        : s
                )
            )
        },
        []
    )

    const calculateScenario = useCallback(
        async (scenarioId: string) => {
            setScenarios((prev) =>
                prev.map((s) =>
                    s.id === scenarioId ? { ...s, isCalculating: true } : s
                )
            )

            try {
                // Simulate API delay
                await new Promise((resolve) => setTimeout(resolve, 800))

                setScenarios((prev) =>
                    prev.map((s) => {
                        if (s.id !== scenarioId) return s
                        const result = mockCalculateGTLPremium(
                            params.basePremium,
                            params.baseLives,
                            params.baseTotalSA,
                            params.baseRatePerMille,
                            s
                        )
                        return {
                            ...s,
                            calculatedPremium: result.premium,
                            calculatedLives: result.lives,
                            calculatedSA: result.totalSA,
                            isCalculating: false,
                        }
                    })
                )
            } catch (error) {
                logger.error(
                    'useWhatIfModeling',
                    `Calculation failed for ${scenarioId}`,
                    error
                )
                setScenarios((prev) =>
                    prev.map((s) =>
                        s.id === scenarioId ? { ...s, isCalculating: false } : s
                    )
                )
            }
        },
        [
            params.basePremium,
            params.baseLives,
            params.baseTotalSA,
            params.baseRatePerMille,
        ]
    )

    const comparisonData = useMemo<IGTLWhatIfComparisonRow[]>(() => {
        const calculated = scenarios.filter((s) => s.calculatedPremium !== null)
        if (calculated.length < 2) return []

        return [
            {
                parameter: 'Lives',
                values: calculated.map((s) => ({
                    scenarioId: s.id,
                    value: String(s.calculatedLives ?? '-'),
                })),
            },
            {
                parameter: 'Total SA',
                values: calculated.map((s) => ({
                    scenarioId: s.id,
                    value: formatAmount(s.calculatedSA ?? 0),
                })),
            },
            {
                parameter: 'Rate per Mille',
                values: calculated.map((s) => ({
                    scenarioId: s.id,
                    value: `${s.ratePerMille.toFixed(2)}`,
                })),
            },
            {
                parameter: 'Annual Premium',
                values: calculated.map((s) => ({
                    scenarioId: s.id,
                    value: formatAmount(s.calculatedPremium ?? 0),
                })),
            },
        ]
    }, [scenarios])

    return {
        scenarios,
        comparisonData,
        addScenario,
        removeScenario,
        updateScenario,
        calculateScenario,
        canAddScenario,
    }
}
