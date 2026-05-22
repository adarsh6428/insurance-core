import React, { useState, useCallback } from 'react'

import { SectionLoader } from '@/components/ui/loading'
import { StpRules } from '@/modules/product/components/StpRules'
import { ApplicationTimeline } from '@/modules/product/components/ApplicationTimeline'
import { TermsAndConditions } from '@/modules/product/components/TermsAndConditions'
import type { TimelineEvent } from '@/modules/product/components/ApplicationTimeline'
import type {
    PlanSubTab,
    EditDrawerType,
    IUWQuoteData,
} from '../types/ghiUW.types'
import type { IMemberValidationResult } from '../types/ghi.types'
import type {
    ProductCoverageMap,
    ProductKeywordValue,
    ProductKeyword,
} from '@/services/productConfig/types'
import { GHI_PRODUCT } from '../constants/ghi'
import type { StpRule } from '@/types/stpRules.types'
import { UWPlanSubTabs } from './UWPlanSubTabs'
import { UWPolicyConfigSubTab } from './UWPolicyConfigSubTab'
import { UWDemographySubTab } from './UWDemographySubTab'
import { UWPremiumSidebar } from './UWPremiumSidebar'
import { UWCoversLimitsSubTab } from './UWCoversLimitsSubTab'
import { UWPricingTab } from './UWPricingTab'
import { UWRatesTab } from './UWRatesTab'
import { MemberUWReviewPanel } from './MemberUWReviewPanel'

// =============================================================================
// Types
// =============================================================================

interface UWPlansTabProps {
    quoteData: IUWQuoteData
    isLoadingPlan: boolean
    onOpenEditDrawer: (type: EditDrawerType) => void
    activePlanId: string
    groupId: string | undefined
    keywordValues?: Record<string, ProductKeywordValue[]>
    coverageMap?: ProductCoverageMap[]
    keywords?: ProductKeyword[]
    // UW review state (unified pricing tab)
    loadings: Parameters<typeof UWPricingTab>[0]['loadings']
    onUpdateRate: Parameters<typeof UWPricingTab>[0]['onUpdateRate']
    onUpdateLoadingPremium: Parameters<
        typeof UWPricingTab
    >[0]['onUpdateLoadingPremium']
    onResetLoading: Parameters<typeof UWPricingTab>[0]['onResetLoading']
    coverRateGroups: Parameters<typeof UWPricingTab>[0]['coverRateGroups']
    onUpdateCoverRate: Parameters<typeof UWPricingTab>[0]['onUpdateCoverRate']
    onResetCoverRate: Parameters<typeof UWPricingTab>[0]['onResetCoverRate']
    onUpdateCoverPremium: Parameters<
        typeof UWPricingTab
    >[0]['onUpdateCoverPremium']
    onUpdateDimensionalPremium: Parameters<
        typeof UWPricingTab
    >[0]['onUpdateDimensionalPremium']
    methodPremiums: Parameters<typeof UWPricingTab>[0]['methodPremiums']
    blending: Parameters<typeof UWPricingTab>[0]['blending']
    onUpdateWeight: Parameters<typeof UWPricingTab>[0]['onUpdateWeight']
    onToggleBlending: Parameters<typeof UWPricingTab>[0]['onToggleBlending']
    relationshipPremiums: Parameters<
        typeof UWPricingTab
    >[0]['relationshipPremiums']
    relationshipAgeBands: Parameters<
        typeof UWPricingTab
    >[0]['relationshipAgeBands']
    premiumPipeline: Parameters<typeof UWPricingTab>[0]['premiumPipeline']
    onUpdateMethodPremium: Parameters<
        typeof UWPricingTab
    >[0]['onUpdateMethodPremium']
    onUpdateMethodRiskBase: Parameters<
        typeof UWPricingTab
    >[0]['onUpdateMethodRiskBase']
    addlDiscount: Parameters<typeof UWPricingTab>[0]['addlDiscount']
    onSetAddlDiscount: Parameters<typeof UWPricingTab>[0]['onSetAddlDiscount']
    portfolioPremExclGST: Parameters<
        typeof UWPricingTab
    >[0]['portfolioPremExclGST']
    // STP
    stpRules: StpRule[]
    stpCount: number
    // Timeline
    timelineEvents: TimelineEvent[]
    isLoadingTimeline: boolean
    // T&C
    productId: number
    // Premium sidebar
    netPremiumBeforeTax: number

    taxAmount: number
    premiumWithTax: number
    isDirty: boolean
    isRecalculating: boolean
    onRecalculate: () => Promise<void>
    onResetAllChanges: () => void
    remarks: string
    onRemarksChange: (value: string) => void
    onSubmitAction: (actionCode: string, remarks: string) => Promise<void>
    allowedActions: Array<{ actioncode: string; actionname?: string }>
    // Member validation
    memberValidationResult?: IMemberValidationResult | null
    onMemberWorkflowSubmit?: (
        actionCode: string,
        remarks: string
    ) => Promise<void>
    memberWorkflowActions?: Array<{ actioncode: string; actionname?: string }>
    isMemberWorkflowSubmitting?: boolean
}

// =============================================================================
// Component
// =============================================================================

export const UWPlansTab: React.FC<UWPlansTabProps> = ({
    quoteData,
    isLoadingPlan,
    onOpenEditDrawer,
    activePlanId,
    groupId,
    keywordValues,
    coverageMap,
    keywords,
    loadings,
    onUpdateRate,
    onUpdateLoadingPremium,
    onResetLoading,
    coverRateGroups,
    onUpdateCoverRate,
    onResetCoverRate,
    onUpdateCoverPremium,
    onUpdateDimensionalPremium,
    methodPremiums,
    blending,
    onUpdateWeight,
    onToggleBlending,
    relationshipPremiums,
    relationshipAgeBands,
    premiumPipeline,
    onUpdateMethodPremium,
    onUpdateMethodRiskBase,
    addlDiscount,
    onSetAddlDiscount,
    portfolioPremExclGST,
    stpRules,
    stpCount,
    timelineEvents,
    isLoadingTimeline,
    productId,
    netPremiumBeforeTax,
    taxAmount,
    premiumWithTax,
    isDirty,
    isRecalculating,
    onRecalculate,
    onResetAllChanges,
    remarks,
    onRemarksChange,
    onSubmitAction,
    allowedActions,
    memberValidationResult,
    onMemberWorkflowSubmit,
    memberWorkflowActions,
    isMemberWorkflowSubmitting,
}) => {
    const [activeSubTab, setActiveSubTab] = useState<PlanSubTab>('policyConfig')

    const handleSubTabChange = useCallback((tab: PlanSubTab) => {
        setActiveSubTab(tab)
    }, [])

    const hasMemberValidation = !!memberValidationResult
    const memberFailCount = memberValidationResult
        ? memberValidationResult.hardFailCount +
          memberValidationResult.softFailCount
        : 0

    return (
        <div className="space-y-4">
            {/* Sub-tabs */}
            <UWPlanSubTabs
                activeSubTab={activeSubTab}
                onSubTabChange={handleSubTabChange}
                stpCount={stpCount}
                showMemberValidation={hasMemberValidation}
                memberValidationFailCount={memberFailCount}
            />

            {/* Content + Premium Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Main Content (3/4) */}
                <div className="lg:col-span-3">
                    {isLoadingPlan ? (
                        <SectionLoader size="md" padding="lg" />
                    ) : (
                        <>
                            {activeSubTab === 'policyConfig' && (
                                <UWPolicyConfigSubTab
                                    quoteData={quoteData}
                                    onOpenEditDrawer={onOpenEditDrawer}
                                    keywordValues={keywordValues}
                                />
                            )}

                            {activeSubTab === 'demography' && (
                                <UWDemographySubTab
                                    demography={quoteData.demography}
                                    totalLives={quoteData.totalLives}
                                    onOpenEditDrawer={onOpenEditDrawer}
                                />
                            )}

                            {activeSubTab === 'covers' && (
                                <UWCoversLimitsSubTab
                                    groupId={groupId}
                                    quotationId={activePlanId}
                                    coverageMap={coverageMap}
                                    keywordValues={keywordValues}
                                    keywords={keywords}
                                    onOpenEditDrawer={onOpenEditDrawer}
                                />
                            )}

                            {activeSubTab === 'pricing' && (
                                <UWPricingTab
                                    methodPremiums={methodPremiums}
                                    blending={blending}
                                    activeCalcMethod={quoteData.calcMethod}
                                    totalLives={quoteData.totalLives}
                                    onUpdateWeight={onUpdateWeight}
                                    onToggleBlending={onToggleBlending}
                                    loadings={loadings}
                                    onUpdateRate={onUpdateRate}
                                    onUpdateLoadingPremium={
                                        onUpdateLoadingPremium
                                    }
                                    onResetLoading={onResetLoading}
                                    coverRateGroups={coverRateGroups}
                                    onUpdateCoverRate={onUpdateCoverRate}
                                    onResetCoverRate={onResetCoverRate}
                                    onUpdateCoverPremium={onUpdateCoverPremium}
                                    onUpdateDimensionalPremium={
                                        onUpdateDimensionalPremium
                                    }
                                    relationshipPremiums={relationshipPremiums}
                                    relationshipAgeBands={relationshipAgeBands}
                                    premiumPipeline={premiumPipeline}
                                    onUpdateMethodPremium={
                                        onUpdateMethodPremium
                                    }
                                    onUpdateMethodRiskBase={
                                        onUpdateMethodRiskBase
                                    }
                                    addlDiscount={addlDiscount}
                                    onSetAddlDiscount={onSetAddlDiscount}
                                    portfolioPremExclGST={portfolioPremExclGST}
                                />
                            )}

                            {activeSubTab === 'rates' && (
                                <UWRatesTab
                                    quotationId={activePlanId}
                                    basisOfRating={quoteData.basisOfRating}
                                />
                            )}

                            {activeSubTab === 'stpRules' && (
                                <StpRules
                                    stpRulesList={stpRules}
                                    isLoading={false}
                                    isError={false}
                                    error={null}
                                />
                            )}

                            {activeSubTab === 'memberValidation' &&
                                memberValidationResult && (
                                    <MemberUWReviewPanel
                                        validationResult={
                                            memberValidationResult
                                        }
                                        onSubmitAction={
                                            onMemberWorkflowSubmit ||
                                            onSubmitAction
                                        }
                                        allowedActions={
                                            memberWorkflowActions ||
                                            allowedActions
                                        }
                                        isSubmitting={
                                            isMemberWorkflowSubmitting
                                        }
                                    />
                                )}

                            {activeSubTab === 'timeline' && (
                                <ApplicationTimeline
                                    events={timelineEvents}
                                    isLoading={isLoadingTimeline}
                                />
                            )}

                            {activeSubTab === 'tnc' && activePlanId && (
                                <TermsAndConditions
                                    quotationId={activePlanId}
                                    lob={GHI_PRODUCT.LOB}
                                    sublob={GHI_PRODUCT.SUBLOB}
                                    productId={productId}
                                />
                            )}
                        </>
                    )}
                </div>

                {/* Premium Sidebar (1/4) */}
                <div className="lg:col-span-1">
                    <UWPremiumSidebar
                        netPremiumBeforeTax={netPremiumBeforeTax}
                        taxAmount={taxAmount}
                        premiumWithTax={premiumWithTax}
                        totalLives={quoteData.totalLives}
                        isDirty={isDirty}
                        isRecalculating={isRecalculating}
                        onRecalculate={onRecalculate}
                        onResetAllChanges={onResetAllChanges}
                        remarks={remarks}
                        onRemarksChange={onRemarksChange}
                        onSubmitAction={onSubmitAction}
                        allowedActions={allowedActions}
                    />
                </div>
            </div>
        </div>
    )
}
