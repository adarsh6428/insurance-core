/**
 * usePlanComparison - Builds comparison data for selected GTL plan variants
 *
 * Creates rows for coverage toggles, rider toggles, premium breakdown,
 * and rate per mille comparison. Marks cells as "different" when values
 * don't match across all selected plans.
 *
 * GTL-specific dimensions (vs GHI):
 * - Rate per mille comparison
 * - Rider premium breakdown (ADB, ATPD, CI, TI, WOP, Spouse, Children)
 * - SA type comparison (Flat, Graded, Salary Multiple)
 * - Total SA and total lives
 */
import { useMemo, useCallback } from 'react'

import { formatCurrency } from '@/constants/currency'

import { useGTLStore } from '../../store/gtlStore'
import type {
    IGTLPlanVariant,
    IGTLPlanComparisonRow,
} from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

interface IUsePlanComparisonReturn {
    comparisonRows: IGTLPlanComparisonRow[]
    selectedPlans: IGTLPlanVariant[]
    isOpen: boolean
    openComparison: () => void
    closeComparison: () => void
}

// ============================================================================
// Helpers
// ============================================================================

/** Derive coverage codes and labels from the plans themselves */
function deriveCoverageSections(
    plans: IGTLPlanVariant[]
): Array<{ code: string; name: string }> {
    const codeSet = new Map<string, string>()

    for (const plan of plans) {
        for (const code of Object.keys(plan.coverageSections)) {
            if (!codeSet.has(code)) codeSet.set(code, code)
        }
        for (const key of Object.keys(plan.coverageValues)) {
            if (key.endsWith('_FLAG')) {
                const code = key.replace('_FLAG', '')
                if (!codeSet.has(code)) codeSet.set(code, code)
            }
        }
        // From rider premiums
        for (const rp of plan.premiumData?.riderPremiums || []) {
            if (!codeSet.has(rp.riderCode)) {
                codeSet.set(rp.riderCode, rp.riderName)
            }
        }
    }

    return Array.from(codeSet.entries()).map(([code, name]) => ({ code, name }))
}

// ============================================================================
// Hook
// ============================================================================

export function usePlanComparison(): IUsePlanComparisonReturn {
    const {
        planVariants,
        comparisonPlanIds,
        isComparisonOpen,
        setComparisonOpen,
    } = useGTLStore()

    const selectedPlans = useMemo(
        () =>
            planVariants.filter((p) =>
                comparisonPlanIds.includes(p.quotationid)
            ),
        [planVariants, comparisonPlanIds]
    )

    const comparisonRows = useMemo<IGTLPlanComparisonRow[]>(() => {
        if (selectedPlans.length < 2) return []
        const rows: IGTLPlanComparisonRow[] = []

        const coverageSections = deriveCoverageSections(selectedPlans)

        // ── Coverage toggle rows ──
        for (const section of coverageSections) {
            const values: IGTLPlanComparisonRow['values'] = {}
            const enabledStates: boolean[] = []

            for (const plan of selectedPlans) {
                const isEnabled =
                    plan.coverageSections[section.code]?.enabled ||
                    plan.coverageValues[`${section.code}_FLAG`] === 'Y'
                enabledStates.push(isEnabled)
                values[plan.quotationid] = {
                    value: isEnabled,
                    displayValue: isEnabled ? '\u2713' : '\u2717',
                    isDifferent: false,
                }
            }

            const allSame = enabledStates.every((v) => v === enabledStates[0])
            if (!allSame) {
                for (const plan of selectedPlans) {
                    values[plan.quotationid].isDifferent = true
                }
            }

            rows.push({
                label: section.name,
                category: 'coverage',
                coverageCode: section.code,
                values,
            })
        }

        // ── SA Type row ──
        {
            const values: IGTLPlanComparisonRow['values'] = {}
            const saTypes: string[] = []

            for (const plan of selectedPlans) {
                const saType = plan.saType || 'FLAT'
                saTypes.push(saType)
                values[plan.quotationid] = {
                    value: saType,
                    displayValue: saType,
                    isDifferent: false,
                }
            }

            const allSame = saTypes.every((v) => v === saTypes[0])
            if (!allSame) {
                for (const plan of selectedPlans) {
                    values[plan.quotationid].isDifferent = true
                }
            }

            rows.push({ label: 'SA Type', category: 'config', values })
        }

        // ── Total SA row ──
        {
            const values: IGTLPlanComparisonRow['values'] = {}
            const amounts: number[] = []

            for (const plan of selectedPlans) {
                const sa = plan.premiumData?.totalSA ?? 0
                amounts.push(sa)
                values[plan.quotationid] = {
                    value: sa,
                    displayValue: sa > 0 ? formatCurrency(sa) : '-',
                    isDifferent: false,
                }
            }

            const allSame = amounts.every((v) => v === amounts[0])
            if (!allSame) {
                for (const plan of selectedPlans) {
                    values[plan.quotationid].isDifferent = true
                }
            }

            rows.push({
                label: 'Total Sum Assured',
                category: 'config',
                values,
            })
        }

        // ── Total Lives row ──
        {
            const values: IGTLPlanComparisonRow['values'] = {}
            const counts: number[] = []

            for (const plan of selectedPlans) {
                const lives = plan.premiumData?.totalLives ?? 0
                counts.push(lives)
                values[plan.quotationid] = {
                    value: lives,
                    displayValue: lives > 0 ? String(lives) : '-',
                    isDifferent: false,
                }
            }

            const allSame = counts.every((v) => v === counts[0])
            if (!allSame) {
                for (const plan of selectedPlans) {
                    values[plan.quotationid].isDifferent = true
                }
            }

            rows.push({ label: 'Total Lives', category: 'config', values })
        }

        // ── Rate Per Mille row ──
        {
            const values: IGTLPlanComparisonRow['values'] = {}
            const rates: number[] = []

            for (const plan of selectedPlans) {
                const rate = plan.premiumData?.ratePerMille ?? 0
                rates.push(rate)
                values[plan.quotationid] = {
                    value: rate,
                    displayValue:
                        rate > 0 ? `${rate.toFixed(2)} per mille` : '-',
                    isDifferent: false,
                }
            }

            const allSame = rates.every((v) => v === rates[0])
            if (!allSame) {
                for (const plan of selectedPlans) {
                    values[plan.quotationid].isDifferent = true
                }
            }

            rows.push({ label: 'Rate per Mille', category: 'premium', values })
        }

        // ── Premium rows ──
        const premiumFields: Array<{
            label: string
            key: keyof NonNullable<IGTLPlanVariant['premiumData']>
        }> = [
            { label: 'Base Premium', key: 'basePremium' },
            { label: 'Total Rider Premium', key: 'totalRiderPremium' },
            { label: 'Net Premium', key: 'netPremium' },
            { label: 'GST', key: 'gstAmount' },
            { label: 'Total Premium', key: 'finalPremium' },
        ]

        for (const field of premiumFields) {
            const values: IGTLPlanComparisonRow['values'] = {}
            const amounts: number[] = []

            for (const plan of selectedPlans) {
                const amount = plan.premiumData?.[field.key] ?? 0
                amounts.push(amount as number)
                values[plan.quotationid] = {
                    value: amount,
                    displayValue: plan.premiumData
                        ? formatCurrency(amount as number)
                        : '-',
                    isDifferent: false,
                }
            }

            const allSame = amounts.every((v) => v === amounts[0])
            if (!allSame) {
                for (const plan of selectedPlans) {
                    values[plan.quotationid].isDifferent = true
                }
            }

            rows.push({ label: field.label, category: 'premium', values })
        }

        // ── Rider-wise premium rows ──
        if (selectedPlans.some((p) => p.premiumData?.riderPremiums?.length)) {
            const allRiderCodes = new Set<string>()
            for (const plan of selectedPlans) {
                for (const rp of plan.premiumData?.riderPremiums || []) {
                    allRiderCodes.add(rp.riderCode)
                }
            }

            for (const code of allRiderCodes) {
                const values: IGTLPlanComparisonRow['values'] = {}
                const amounts: number[] = []

                for (const plan of selectedPlans) {
                    const rp = plan.premiumData?.riderPremiums?.find(
                        (r) => r.riderCode === code
                    )
                    const amount = rp?.premium ?? 0
                    amounts.push(amount)
                    values[plan.quotationid] = {
                        value: amount,
                        displayValue: amount > 0 ? formatCurrency(amount) : '-',
                        isDifferent: false,
                    }
                }

                const allSame = amounts.every((v) => v === amounts[0])
                if (!allSame) {
                    for (const plan of selectedPlans) {
                        values[plan.quotationid].isDifferent = true
                    }
                }

                const rpInfo = selectedPlans
                    .flatMap((p) => p.premiumData?.riderPremiums || [])
                    .find((rp) => rp.riderCode === code)

                rows.push({
                    label: rpInfo?.riderName || code,
                    category: 'rider',
                    coverageCode: code,
                    values,
                })
            }
        }

        return rows
    }, [selectedPlans])

    const openComparison = useCallback(
        () => setComparisonOpen(true),
        [setComparisonOpen]
    )
    const closeComparison = useCallback(
        () => setComparisonOpen(false),
        [setComparisonOpen]
    )

    return {
        comparisonRows,
        selectedPlans,
        isOpen: isComparisonOpen,
        openComparison,
        closeComparison,
    }
}
