/**
 * useWhatIfModeling - Manages what-if scenario modeling for renewal negotiations
 *
 * Supports up to 4 scenarios (1 base + 3 custom), each with adjustable parameters.
 * Provides mock premium calculation per scenario.
 */
import { useState, useCallback, useMemo, useRef } from 'react'
import { logger } from '@/utils/logger'
import { formatAmount } from '@/utils/formatters'

// ============================================================================
// Types
// ============================================================================

export interface IWhatIfScenario {
    id: string
    label: string
    isBase: boolean
    coPayPercent: number
    roomRentLimit: number
    deductible: number
    sumInsured: number
    calculatedPremium: number | null
    isCalculating: boolean
}

interface IWhatIfComparisonRow {
    parameter: string
    values: Array<{ scenarioId: string; value: string }>
}

interface IUseWhatIfModelingParams {
    basePremium: number
    baseSumInsured: number
}

interface IUseWhatIfModelingReturn {
    scenarios: IWhatIfScenario[]
    comparisonData: IWhatIfComparisonRow[]
    addScenario: () => void
    removeScenario: (scenarioId: string) => void
    updateScenario: (
        scenarioId: string,
        updates: Partial<IWhatIfScenario>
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
    baseSI: number
): IWhatIfScenario {
    return {
        id: 'base',
        label: 'Current (Base)',
        isBase: true,
        coPayPercent: 0,
        roomRentLimit: 0,
        deductible: 0,
        sumInsured: baseSI,
        calculatedPremium: basePremium,
        isCalculating: false,
    }
}

// ============================================================================
// Mock Calculation
// ============================================================================

function mockCalculatePremium(
    basePremium: number,
    baseSI: number,
    scenario: IWhatIfScenario
): number {
    let adjustedPremium = basePremium

    // Co-pay reduces premium
    if (scenario.coPayPercent > 0) {
        adjustedPremium *= 1 - scenario.coPayPercent * 0.007
    }

    // Room rent limit reduces premium
    if (scenario.roomRentLimit > 0) {
        const roomRentFactor = Math.min(scenario.roomRentLimit / 10000, 1)
        adjustedPremium *= 1 - roomRentFactor * 0.05
    }

    // Deductible reduces premium
    if (scenario.deductible > 0) {
        const deductibleFactor = Math.min(scenario.deductible / 50000, 1)
        adjustedPremium *= 1 - deductibleFactor * 0.12
    }

    // SI change adjusts premium proportionally
    if (scenario.sumInsured !== baseSI && baseSI > 0) {
        const siRatio = scenario.sumInsured / baseSI
        adjustedPremium *= Math.pow(siRatio, 0.85)
    }

    return Math.round(adjustedPremium)
}

// ============================================================================
// Hook
// ============================================================================

export function useWhatIfModeling(
    params: IUseWhatIfModelingParams
): IUseWhatIfModelingReturn {
    const scenarioCounterRef = useRef(0)
    const [scenarios, setScenarios] = useState<IWhatIfScenario[]>([
        createBaseScenario(params.basePremium, params.baseSumInsured),
    ])

    const canAddScenario = scenarios.length < MAX_SCENARIOS

    const addScenario = useCallback(() => {
        if (!canAddScenario) return
        scenarioCounterRef.current += 1
        const newScenario: IWhatIfScenario = {
            id: `scenario-${scenarioCounterRef.current}`,
            label: `Scenario ${scenarioCounterRef.current}`,
            isBase: false,
            coPayPercent: 10,
            roomRentLimit: 5000,
            deductible: 10000,
            sumInsured: params.baseSumInsured,
            calculatedPremium: null,
            isCalculating: false,
        }
        setScenarios((prev) => [...prev, newScenario])
    }, [canAddScenario, params.baseSumInsured])

    const removeScenario = useCallback((scenarioId: string) => {
        setScenarios((prev) =>
            prev.filter((s) => s.id !== scenarioId || s.isBase)
        )
    }, [])

    const updateScenario = useCallback(
        (scenarioId: string, updates: Partial<IWhatIfScenario>) => {
            setScenarios((prev) =>
                prev.map((s) =>
                    s.id === scenarioId
                        ? { ...s, ...updates, calculatedPremium: null }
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
                        const premium = mockCalculatePremium(
                            params.basePremium,
                            params.baseSumInsured,
                            s
                        )
                        return {
                            ...s,
                            calculatedPremium: premium,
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
        [params.basePremium, params.baseSumInsured]
    )

    const comparisonData = useMemo<IWhatIfComparisonRow[]>(() => {
        const calculatedScenarios = scenarios.filter(
            (s) => s.calculatedPremium !== null
        )
        if (calculatedScenarios.length < 2) return []

        const rows: IWhatIfComparisonRow[] = [
            {
                parameter: 'Co-pay %',
                values: calculatedScenarios.map((s) => ({
                    scenarioId: s.id,
                    value: `${s.coPayPercent}%`,
                })),
            },
            {
                parameter: 'Room Rent Limit',
                values: calculatedScenarios.map((s) => ({
                    scenarioId: s.id,
                    value:
                        s.roomRentLimit > 0
                            ? formatAmount(s.roomRentLimit)
                            : 'No limit',
                })),
            },
            {
                parameter: 'Deductible',
                values: calculatedScenarios.map((s) => ({
                    scenarioId: s.id,
                    value:
                        s.deductible > 0 ? formatAmount(s.deductible) : 'None',
                })),
            },
            {
                parameter: 'Sum Insured',
                values: calculatedScenarios.map((s) => ({
                    scenarioId: s.id,
                    value: formatAmount(s.sumInsured),
                })),
            },
            {
                parameter: 'Premium',
                values: calculatedScenarios.map((s) => ({
                    scenarioId: s.id,
                    value: formatAmount(s.calculatedPremium ?? 0),
                })),
            },
        ]

        return rows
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
