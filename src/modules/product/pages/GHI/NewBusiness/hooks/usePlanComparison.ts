/**
 * usePlanComparison - Builds comparison data for selected plans
 *
 * Creates rows for coverage toggles, key limits, and premium breakdown.
 * Marks cells as "different" when values don't match across all selected plans.
 *
 * NOTE: Does NOT require ProductConfigProvider — derives coverage info from
 * plan data itself. This allows usage in GHIGroupDetail and GHIUWReview
 * which are outside the wizard's provider.
 */
import { useMemo, useCallback } from 'react'

import { formatCurrency } from '@/constants/currency'
import { useGHIStore } from '../../store/ghiStore'
import type {
    IGHIPlanVariant,
    IGHIPlanComparisonRow,
} from '../../types/ghi.types'

import { buildCoverageListFromVariant } from '../utils/coverageDetail'
import type { ICoverageItem, ILimitSummary } from '../utils/coverageDetail'

/** Rich coverage detail for comparison cards */
export interface ICoverageComparisonCard {
    code: string
    name: string
    /** Per-plan details keyed by quotationid */
    planDetails: Record<
        string,
        {
            enabled: boolean
            values: Record<string, unknown>
            limits: ILimitSummary[]
            limitType?: string
            flatAmount?: number
            percentOfSI?: number
            applicability?: string
            premium?: number
        }
    >
    /** Whether any plan differs from others */
    hasDifference: boolean
}

interface IUsePlanComparisonReturn {
    comparisonRows: IGHIPlanComparisonRow[]
    coverageCards: ICoverageComparisonCard[]
    selectedPlans: IGHIPlanVariant[]
    isOpen: boolean
    openComparison: () => void
    closeComparison: () => void
}

/** Derive coverage codes and labels from the plans themselves */
function deriveCoverageSections(
    plans: IGHIPlanVariant[]
): Array<{ code: string; name: string }> {
    const codeSet = new Map<string, string>()

    for (const plan of plans) {
        // From coverageSections (populated during wizard edit)
        for (const code of Object.keys(plan.coverageSections)) {
            if (!codeSet.has(code)) {
                codeSet.set(code, code)
            }
        }
        // From _FLAG keys in coverageValues (populated from server data)
        for (const key of Object.keys(plan.coverageValues)) {
            if (key.endsWith('_FLAG')) {
                const code = key.replace('_FLAG', '')
                if (!codeSet.has(code)) {
                    codeSet.set(code, code)
                }
            }
        }
        // From coveragePremiums (populated after calculation)
        for (const cp of plan.premiumData?.coveragePremiums || []) {
            if (!codeSet.has(cp.coverageCode)) {
                codeSet.set(cp.coverageCode, cp.coverageName)
            }
        }
    }

    return Array.from(codeSet.entries()).map(([code, name]) => ({ code, name }))
}

/** Check if config values differ across plans for a given coverage */
function hasConfigDifference(
    planCoverages: Array<{
        enabled: boolean
        values: Record<string, unknown>
        limits: ILimitSummary[]
    }>
): boolean {
    if (planCoverages.length < 2) return false

    // Check enabled state
    const enabledStates = planCoverages.map((p) => p.enabled)
    if (!enabledStates.every((v) => v === enabledStates[0])) return true

    // Collect all value keys across plans
    const allKeys = new Set<string>()
    for (const pc of planCoverages) {
        for (const key of Object.keys(pc.values)) {
            allKeys.add(key)
        }
    }

    // Check if any value key differs
    for (const key of allKeys) {
        const vals = planCoverages.map((pc) => String(pc.values[key] ?? ''))
        if (!vals.every((v) => v === vals[0])) return true
    }

    // Check if limit structures differ (number of limit entries or limit types)
    const limitCounts = planCoverages.map((pc) => pc.limits.length)
    if (!limitCounts.every((v) => v === limitCounts[0])) return true

    for (let i = 0; i < planCoverages[0].limits.length; i++) {
        const typeStrings = planCoverages.map((pc) =>
            pc.limits[i] ? pc.limits[i].limitTypes.join(',') : ''
        )
        if (!typeStrings.every((v) => v === typeStrings[0])) return true

        const ruleCounts = planCoverages.map((pc) =>
            pc.limits[i] ? pc.limits[i].rules.length : 0
        )
        if (!ruleCounts.every((v) => v === ruleCounts[0])) return true
    }

    return false
}

export function usePlanComparison(): IUsePlanComparisonReturn {
    const {
        planVariants,
        comparisonPlanIds,
        isComparisonOpen,
        setComparisonOpen,
    } = useGHIStore()

    const selectedPlans = useMemo(
        () =>
            planVariants.filter((p) =>
                comparisonPlanIds.includes(p.quotationid)
            ),
        [planVariants, comparisonPlanIds]
    )

    const comparisonRows = useMemo<IGHIPlanComparisonRow[]>(() => {
        if (selectedPlans.length < 2) return []
        const rows: IGHIPlanComparisonRow[] = []

        // Derive coverage sections from plan data (no ProductConfig needed)
        const coverageSections = deriveCoverageSections(selectedPlans)

        // ── Coverage toggle rows ──
        for (const section of coverageSections) {
            const values: IGHIPlanComparisonRow['values'] = {}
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

        // ── Premium rows ──
        const premiumFields: Array<{
            label: string
            key: keyof NonNullable<IGHIPlanVariant['premiumData']>
        }> = [
            { label: 'Base Premium', key: 'basePremium' },
            { label: 'Net Premium', key: 'netPremium' },
            { label: 'GST', key: 'gstAmount' },
            { label: 'Total Premium', key: 'finalPremium' },
        ]

        for (const field of premiumFields) {
            const values: IGHIPlanComparisonRow['values'] = {}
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

            rows.push({
                label: field.label,
                category: 'premium',
                values,
            })
        }

        // ── Coverage-wise premium rows ──
        if (
            selectedPlans.some((p) => p.premiumData?.coveragePremiums?.length)
        ) {
            const allCoverageCodes = new Set<string>()
            for (const plan of selectedPlans) {
                for (const cp of plan.premiumData?.coveragePremiums || []) {
                    allCoverageCodes.add(cp.coverageCode)
                }
            }

            for (const code of allCoverageCodes) {
                const values: IGHIPlanComparisonRow['values'] = {}
                const amounts: number[] = []

                for (const plan of selectedPlans) {
                    const cp = plan.premiumData?.coveragePremiums?.find(
                        (c) => c.coverageCode === code
                    )
                    const amount = cp?.premium ?? 0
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

                // Use coverage name from premium data or section name
                const sectionInfo = coverageSections.find(
                    (s) => s.code === code
                )
                const cpInfo = selectedPlans
                    .flatMap((p) => p.premiumData?.coveragePremiums || [])
                    .find((cp) => cp.coverageCode === code)

                rows.push({
                    label: cpInfo?.coverageName || sectionInfo?.name || code,
                    category: 'premium',
                    coverageCode: code,
                    values,
                })
            }
        }

        return rows
    }, [selectedPlans])

    // ── Coverage comparison cards with full detail ──
    const coverageCards = useMemo<ICoverageComparisonCard[]>(() => {
        if (selectedPlans.length < 2) return []

        const coverageSections = deriveCoverageSections(selectedPlans)

        // Build full coverage lists per plan (reuse shared builder)
        const planCoverageMaps = new Map<string, Map<string, ICoverageItem>>()
        for (const plan of selectedPlans) {
            const items = buildCoverageListFromVariant(plan)
            const itemMap = new Map<string, ICoverageItem>()
            for (const item of items) {
                itemMap.set(item.code, item)
            }
            planCoverageMaps.set(plan.quotationid, itemMap)
        }

        const cards: ICoverageComparisonCard[] = []

        for (const section of coverageSections) {
            const planDetails: ICoverageComparisonCard['planDetails'] = {}
            const planCoveragesForDiff: Array<{
                enabled: boolean
                values: Record<string, unknown>
                limits: ILimitSummary[]
            }> = []

            for (const plan of selectedPlans) {
                const covItem = planCoverageMaps
                    .get(plan.quotationid)
                    ?.get(section.code)
                const isEnabled =
                    covItem?.enabled ??
                    (plan.coverageSections[section.code]?.enabled ||
                        plan.coverageValues[`${section.code}_FLAG`] === 'Y')

                const values = covItem?.values ?? {}
                const limits = covItem?.limits ?? []

                // Extract flat limit details for quick-view badges (backward compat)
                const limitTypeKey = `LIM_${section.code}_LIMITTYPE`
                const flatAmountKey = `LIM_${section.code}_FLATAMOUNT`
                const percentSIKey = `LIM_${section.code}_PERCENTSI`
                const applicabilityKey = `${section.code}_APPLICABILITY`

                const limitType = plan.coverageValues[limitTypeKey] as
                    | string
                    | undefined
                const flatAmountRaw = plan.coverageValues[flatAmountKey]
                const flatAmount = flatAmountRaw
                    ? parseFloat(String(flatAmountRaw))
                    : undefined
                const percentSIRaw = plan.coverageValues[percentSIKey]
                const percentOfSI = percentSIRaw
                    ? parseFloat(String(percentSIRaw))
                    : undefined
                const applicability = plan.coverageValues[applicabilityKey] as
                    | string
                    | undefined
                const cp = plan.premiumData?.coveragePremiums?.find(
                    (c) => c.coverageCode === section.code
                )

                planDetails[plan.quotationid] = {
                    enabled: isEnabled,
                    values,
                    limits,
                    limitType: limitType || undefined,
                    flatAmount:
                        flatAmount && !isNaN(flatAmount)
                            ? flatAmount
                            : undefined,
                    percentOfSI:
                        percentOfSI && !isNaN(percentOfSI)
                            ? percentOfSI
                            : undefined,
                    applicability: applicability || undefined,
                    premium: cp?.premium,
                }

                planCoveragesForDiff.push({
                    enabled: isEnabled,
                    values,
                    limits,
                })
            }

            cards.push({
                code: section.code,
                name: section.name,
                planDetails,
                hasDifference: hasConfigDifference(planCoveragesForDiff),
            })
        }

        return cards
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
        coverageCards,
        selectedPlans,
        isOpen: isComparisonOpen,
        openComparison,
        closeComparison,
    }
}
