/**
 * useBrokerPipeline Hook
 *
 * Loads pipeline data across quotation stages and computes funnel metrics.
 * Falls back to mock data for development.
 */
import { useState, useEffect, useMemo } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

type PipelineStage = 'QUOTE' | 'PROPOSAL' | 'UNDER_REVIEW' | 'POLICY'

interface IPipelineEntry {
    entryId: string
    clientName: string
    stage: PipelineStage
    premium: number
    lives: number
    lastUpdated: string
    agentName: string
    probability: number
}

interface IFunnelStage {
    stage: PipelineStage
    label: string
    count: number
    value: number
    conversionRate: number | null
}

interface IUseBrokerPipelineReturn {
    entries: IPipelineEntry[]
    filteredEntries: IPipelineEntry[]
    funnelStages: IFunnelStage[]
    stageFilter: PipelineStage | ''
    isLoading: boolean
    error: string | null
    setStageFilter: (stage: PipelineStage | '') => void
}

// ============================================================================
// Constants
// ============================================================================

const STAGE_ORDER: PipelineStage[] = [
    'QUOTE',
    'PROPOSAL',
    'UNDER_REVIEW',
    'POLICY',
]

const STAGE_LABELS: Record<PipelineStage, string> = {
    QUOTE: 'Quotes',
    PROPOSAL: 'Proposals',
    UNDER_REVIEW: 'Under Review',
    POLICY: 'Policies',
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_PIPELINE: IPipelineEntry[] = [
    {
        entryId: 'PL-001',
        clientName: 'Horizon Textiles',
        stage: 'QUOTE',
        premium: 1800000,
        lives: 120,
        lastUpdated: '2026-02-20',
        agentName: 'Rahul Singh',
        probability: 30,
    },
    {
        entryId: 'PL-002',
        clientName: 'Peak Software',
        stage: 'QUOTE',
        premium: 2400000,
        lives: 200,
        lastUpdated: '2026-02-18',
        agentName: 'Amit Patel',
        probability: 25,
    },
    {
        entryId: 'PL-003',
        clientName: 'Sunrise Retail',
        stage: 'QUOTE',
        premium: 950000,
        lives: 75,
        lastUpdated: '2026-02-15',
        agentName: 'Rahul Singh',
        probability: 40,
    },
    {
        entryId: 'PL-004',
        clientName: 'OceanView Hotels',
        stage: 'PROPOSAL',
        premium: 3200000,
        lives: 280,
        lastUpdated: '2026-02-19',
        agentName: 'Neha Gupta',
        probability: 55,
    },
    {
        entryId: 'PL-005',
        clientName: 'FastTrack Courier',
        stage: 'PROPOSAL',
        premium: 1500000,
        lives: 130,
        lastUpdated: '2026-02-17',
        agentName: 'Amit Patel',
        probability: 60,
    },
    {
        entryId: 'PL-006',
        clientName: 'GreenField Agro',
        stage: 'PROPOSAL',
        premium: 2100000,
        lives: 175,
        lastUpdated: '2026-02-14',
        agentName: 'Neha Gupta',
        probability: 50,
    },
    {
        entryId: 'PL-007',
        clientName: 'CityMall Retail',
        stage: 'UNDER_REVIEW',
        premium: 4100000,
        lives: 340,
        lastUpdated: '2026-02-21',
        agentName: 'Rahul Singh',
        probability: 75,
    },
    {
        entryId: 'PL-008',
        clientName: 'NexGen Pharma',
        stage: 'UNDER_REVIEW',
        premium: 2800000,
        lives: 230,
        lastUpdated: '2026-02-16',
        agentName: 'Neha Gupta',
        probability: 80,
    },
    {
        entryId: 'PL-009',
        clientName: 'TechStar Solutions',
        stage: 'POLICY',
        premium: 2300000,
        lives: 186,
        lastUpdated: '2026-02-10',
        agentName: 'Amit Patel',
        probability: 100,
    },
    {
        entryId: 'PL-010',
        clientName: 'Acme Corporation',
        stage: 'POLICY',
        premium: 4850000,
        lives: 342,
        lastUpdated: '2026-01-15',
        agentName: 'Rahul Singh',
        probability: 100,
    },
    {
        entryId: 'PL-011',
        clientName: 'BlueSky Logistics',
        stage: 'POLICY',
        premium: 1850000,
        lives: 148,
        lastUpdated: '2026-01-20',
        agentName: 'Neha Gupta',
        probability: 100,
    },
    {
        entryId: 'PL-012',
        clientName: 'NovaTech Enterprises',
        stage: 'QUOTE',
        premium: 3400000,
        lives: 275,
        lastUpdated: '2026-02-22',
        agentName: 'Amit Patel',
        probability: 35,
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useBrokerPipeline(): IUseBrokerPipelineReturn {
    const [entries, setEntries] = useState<IPipelineEntry[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [stageFilter, setStageFilter] = useState<PipelineStage | ''>('')

    useEffect(() => {
        let cancelled = false

        async function loadPipeline() {
            setIsLoading(true)
            setError(null)

            try {
                // TODO: Replace with actual API call when pipeline endpoint is available
                await new Promise((resolve) => setTimeout(resolve, 500))

                if (!cancelled) {
                    logger.info(
                        'useBrokerPipeline',
                        'Using mock pipeline data for development'
                    )
                    setEntries(MOCK_PIPELINE)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useBrokerPipeline',
                        'Failed to load pipeline, using mock',
                        err
                    )
                    setEntries(MOCK_PIPELINE)
                    setError(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadPipeline()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredEntries = useMemo(() => {
        if (!stageFilter) return entries
        return entries.filter((e) => e.stage === stageFilter)
    }, [entries, stageFilter])

    const funnelStages = useMemo<IFunnelStage[]>(() => {
        const stageCounts: Record<
            PipelineStage,
            { count: number; value: number }
        > = {
            QUOTE: { count: 0, value: 0 },
            PROPOSAL: { count: 0, value: 0 },
            UNDER_REVIEW: { count: 0, value: 0 },
            POLICY: { count: 0, value: 0 },
        }

        for (const entry of entries) {
            stageCounts[entry.stage].count += 1
            stageCounts[entry.stage].value += entry.premium
        }

        return STAGE_ORDER.map((stage, idx) => {
            const prev = idx > 0 ? stageCounts[STAGE_ORDER[idx - 1]] : null
            const conversionRate =
                prev && prev.count > 0
                    ? Math.round((stageCounts[stage].count / prev.count) * 100)
                    : null

            return {
                stage,
                label: STAGE_LABELS[stage],
                count: stageCounts[stage].count,
                value: stageCounts[stage].value,
                conversionRate,
            }
        })
    }, [entries])

    return {
        entries,
        filteredEntries,
        funnelStages,
        stageFilter,
        isLoading,
        error,
        setStageFilter,
    }
}

export type { IPipelineEntry, IFunnelStage, PipelineStage }
export { STAGE_LABELS }
