/**
 * useBrokerPipeline Hook (GTL)
 *
 * Pipeline funnel data with stage counts and values.
 * Uses mock data for development.
 */
import { useState, useEffect, useMemo } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLPipelineDeal {
    dealId: string
    companyName: string
    contactPerson: string
    totalLives: number
    estimatedPremium: number
    stage: string
    lastActivity: string
    probability: number
}

interface IGTLPipelineStage {
    key: string
    label: string
    count: number
    totalValue: number
    deals: IGTLPipelineDeal[]
}

interface IUseBrokerPipelineReturn {
    stages: IGTLPipelineStage[]
    totalDeals: number
    totalValue: number
    conversionRate: number
    isLoading: boolean
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_DEALS: IGTLPipelineDeal[] = [
    {
        dealId: 'D-001',
        companyName: 'NextGen Fintech Ltd.',
        contactPerson: 'Rahul Kapoor',
        totalLives: 120,
        estimatedPremium: 850000,
        stage: 'PROSPECT',
        lastActivity: '2026-02-20',
        probability: 20,
    },
    {
        dealId: 'D-002',
        companyName: 'SkyHigh Logistics Pvt. Ltd.',
        contactPerson: 'Priya Nair',
        totalLives: 350,
        estimatedPremium: 2100000,
        stage: 'PROSPECT',
        lastActivity: '2026-02-18',
        probability: 15,
    },
    {
        dealId: 'D-003',
        companyName: 'MediCare Hospitals Chain',
        contactPerson: 'Dr. Suresh Kumar',
        totalLives: 800,
        estimatedPremium: 5200000,
        stage: 'QUOTED',
        lastActivity: '2026-02-15',
        probability: 40,
    },
    {
        dealId: 'D-004',
        companyName: 'AutoDrive India Pvt. Ltd.',
        contactPerson: 'Amit Shah',
        totalLives: 450,
        estimatedPremium: 3150000,
        stage: 'QUOTED',
        lastActivity: '2026-02-12',
        probability: 35,
    },
    {
        dealId: 'D-005',
        companyName: 'FreshMart Retail Ltd.',
        contactPerson: 'Kavita Desai',
        totalLives: 600,
        estimatedPremium: 4200000,
        stage: 'QUOTED',
        lastActivity: '2026-02-10',
        probability: 45,
    },
    {
        dealId: 'D-006',
        companyName: 'BuildRight Constructions',
        contactPerson: 'Ravi Iyer',
        totalLives: 200,
        estimatedPremium: 1500000,
        stage: 'NEGOTIATION',
        lastActivity: '2026-02-08',
        probability: 60,
    },
    {
        dealId: 'D-007',
        companyName: 'EduFuture Academy Pvt. Ltd.',
        contactPerson: 'Neha Gupta',
        totalLives: 150,
        estimatedPremium: 900000,
        stage: 'NEGOTIATION',
        lastActivity: '2026-02-05',
        probability: 70,
    },
    {
        dealId: 'D-008',
        companyName: 'PowerGrid Solar Ltd.',
        contactPerson: 'Manoj Sinha',
        totalLives: 500,
        estimatedPremium: 3500000,
        stage: 'WON',
        lastActivity: '2026-01-30',
        probability: 100,
    },
    {
        dealId: 'D-009',
        companyName: 'AquaPure Water Solutions',
        contactPerson: 'Deepak Patel',
        totalLives: 90,
        estimatedPremium: 630000,
        stage: 'WON',
        lastActivity: '2026-01-25',
        probability: 100,
    },
    {
        dealId: 'D-010',
        companyName: 'Metro Transport Services',
        contactPerson: 'Sanjay Verma',
        totalLives: 700,
        estimatedPremium: 4900000,
        stage: 'LOST',
        lastActivity: '2026-01-15',
        probability: 0,
    },
]

const STAGE_LABELS: Record<string, string> = {
    PROSPECT: 'Prospect',
    QUOTED: 'Quoted',
    NEGOTIATION: 'Negotiation',
    WON: 'Won',
    LOST: 'Lost',
}

const STAGE_ORDER = ['PROSPECT', 'QUOTED', 'NEGOTIATION', 'WON', 'LOST']

// ============================================================================
// Hook
// ============================================================================

export function useBrokerPipeline(): IUseBrokerPipelineReturn {
    const [deals, setDeals] = useState<IGTLPipelineDeal[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        let cancelled = false

        async function load() {
            setIsLoading(true)
            try {
                await new Promise((resolve) => setTimeout(resolve, 600))
                if (!cancelled) {
                    logger.info(
                        'useBrokerPipeline [GTL]',
                        'Using mock pipeline data for development'
                    )
                    setDeals(MOCK_DEALS)
                }
            } catch (err) {
                logger.error(
                    'useBrokerPipeline [GTL]',
                    'Failed to load pipeline data',
                    err
                )
                if (!cancelled) setDeals(MOCK_DEALS)
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [])

    const stages = useMemo<IGTLPipelineStage[]>(() => {
        return STAGE_ORDER.map((key) => {
            const stageDeals = deals.filter((d) => d.stage === key)
            return {
                key,
                label: STAGE_LABELS[key] || key,
                count: stageDeals.length,
                totalValue: stageDeals.reduce(
                    (sum, d) => sum + d.estimatedPremium,
                    0
                ),
                deals: stageDeals,
            }
        })
    }, [deals])

    const totalDeals = deals.length
    const totalValue = deals.reduce((sum, d) => sum + d.estimatedPremium, 0)
    const wonDeals = deals.filter((d) => d.stage === 'WON').length
    const closedDeals = deals.filter(
        (d) => d.stage === 'WON' || d.stage === 'LOST'
    ).length
    const conversionRate =
        closedDeals > 0 ? Math.round((wonDeals / closedDeals) * 100) : 0

    return { stages, totalDeals, totalValue, conversionRate, isLoading }
}

export type { IGTLPipelineDeal, IGTLPipelineStage }
