import React from 'react'
import { DollarSign, AlertTriangle } from 'lucide-react'

import { SectionCard } from '@/components/ui/SectionCard'
import type {
    IUWLoadingItem,
    IUWCoverRateGroup,
    IUWMethodPremium,
    IUWBlendingConfig,
    IUWRelationshipPremium,
    IUWRelationshipAgeBand,
    IUWPremiumPipelineStep,
    PricingMethod,
} from '../types/ghiUW.types'
import { UWPricingRateSheet } from './UWPricingRateSheet'

// =============================================================================
// Types
// =============================================================================

interface UWPricingTabProps {
    methodPremiums: IUWMethodPremium[]
    blending: IUWBlendingConfig
    activeCalcMethod: string
    totalLives: number
    onUpdateWeight: (method: PricingMethod, weight: number) => void
    onToggleBlending: (enabled: boolean) => void
    loadings: IUWLoadingItem[]
    onUpdateRate: (rateKey: string, newRate: number) => void
    onUpdateLoadingPremium: (premKeyword: string, newPremium: number) => void
    onResetLoading: (rateKey: string) => void
    coverRateGroups: IUWCoverRateGroup[]
    onUpdateCoverRate: (compositeKey: string, newValue: number) => void
    onResetCoverRate: (compositeKey: string) => void
    onUpdateCoverPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void
    onUpdateDimensionalPremium: (
        coverCode: string,
        dimKey: string,
        newPremium: number
    ) => void
    relationshipPremiums: IUWRelationshipPremium[]
    relationshipAgeBands: IUWRelationshipAgeBand[]
    premiumPipeline: IUWPremiumPipelineStep[]
    // Method comparison matrix
    onUpdateMethodPremium: (method: PricingMethod, newPremium: number) => void
    onUpdateMethodRiskBase: (method: PricingMethod, newValue: number) => void
    addlDiscount: number
    onSetAddlDiscount: (value: number) => void
    portfolioPremExclGST: number
}

// =============================================================================
// Component
// =============================================================================

export const UWPricingTab: React.FC<UWPricingTabProps> = (props) => {
    const { methodPremiums, coverRateGroups } = props

    const hasAnyData = methodPremiums.some((m) => m.isAvailable)

    if (!hasAnyData && coverRateGroups.length === 0) {
        return (
            <SectionCard icon={AlertTriangle} title="Pricing">
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                        <DollarSign className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-sm">
                        No pricing data available. Calculate the premium first
                        to see pricing methods, cover rates, and the premium
                        pipeline.
                    </p>
                </div>
            </SectionCard>
        )
    }

    return (
        <UWPricingRateSheet
            methodPremiums={props.methodPremiums}
            totalLives={props.totalLives}
            activeCalcMethod={props.activeCalcMethod}
            relationshipPremiums={props.relationshipPremiums}
            relationshipAgeBands={props.relationshipAgeBands}
            loadings={props.loadings}
            onUpdateRate={props.onUpdateRate}
            onUpdateLoadingPremium={props.onUpdateLoadingPremium}
            onResetLoading={props.onResetLoading}
            coverRateGroups={props.coverRateGroups}
            onUpdateCoverRate={props.onUpdateCoverRate}
            onResetCoverRate={props.onResetCoverRate}
            onUpdateCoverPremium={props.onUpdateCoverPremium}
            onUpdateDimensionalPremium={props.onUpdateDimensionalPremium}
            premiumPipeline={props.premiumPipeline}
            blending={props.blending}
            onUpdateWeight={props.onUpdateWeight}
            onToggleBlending={props.onToggleBlending}
            onUpdateMethodPremium={props.onUpdateMethodPremium}
            onUpdateMethodRiskBase={props.onUpdateMethodRiskBase}
            addlDiscount={props.addlDiscount}
            onSetAddlDiscount={props.onSetAddlDiscount}
            portfolioPremExclGST={props.portfolioPremExclGST}
        />
    )
}
