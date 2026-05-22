import React, { useState, useCallback } from 'react'

import { SectionLoader } from '@/components/ui/loading'
import type { StpRule } from '@/types/stpRules.types'
import { ApplicationTimeline } from '@modules/product/components/ApplicationTimeline/ApplicationTimeline'
import type { TimelineEvent } from '@modules/product/components/ApplicationTimeline/ApplicationTimeline'
import { StpRules } from '@modules/product/components/StpRules/StpRules'
import { TermsAndConditions } from '@modules/product/components/TermsAndConditions/TermsAndConditions'

import { GTL_PRODUCT } from '../constants/gtl'
import type { IGTLMemberValidationResult } from '../types/gtl.types'
import type {
    GTLPlanSubTab,
    GTLEditDrawerType,
    IGTLUWQuoteData,
    IGTLUWLoadingItem,
    IGTLUWCoverRateGroup,
    IGTLUWMethodPremium,
    IGTLUWBlendingConfig,
    IGTLUWPremiumPipelineStep,
    GTLPricingMethod,
} from '../types/gtlUW.types'

import { MemberUWReviewPanel } from './MemberUWReviewPanel'
import { UWCoversLimitsSubTab } from './UWCoversLimitsSubTab'
import { UWMembersSubTab } from './UWMembersSubTab'
import { UWPolicyConfigSubTab } from './UWPolicyConfigSubTab'
import { UWPremiumSidebar } from './UWPremiumSidebar'
import { UWPricingTab } from './UWPricingTab'
import { UWRatesTab } from './UWRatesTab'

// =============================================================================
// Types
// =============================================================================

interface IUWPlansTabProps {
    quoteData: IGTLUWQuoteData
    isLoadingPlan: boolean
    onOpenEditDrawer: (type: GTLEditDrawerType) => void
    activePlanId: string
    groupId: string | undefined
    // Pricing
    loadings: IGTLUWLoadingItem[]
    onUpdateRate: (rateKey: string, newRate: number) => void
    onUpdateLoadingPremium: (premKeyword: string, newPremium: number) => void
    onResetLoading: (rateKey: string) => void
    onResetAllLoadings: () => void
    coverRateGroups: IGTLUWCoverRateGroup[]
    onUpdateCoverRate: (compositeKey: string, newValue: number) => void
    onResetCoverRate: (compositeKey: string) => void
    onUpdateCoverPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void
    methodPremiums: IGTLUWMethodPremium[]
    blending: IGTLUWBlendingConfig
    onUpdateWeight: (method: GTLPricingMethod, weight: number) => void
    onToggleBlending: (enabled: boolean) => void
    premiumPipeline: IGTLUWPremiumPipelineStep[]
    onUpdateMethodPremium: (
        method: GTLPricingMethod,
        newPremium: number
    ) => void
    onUpdateMethodRiskBase: (method: GTLPricingMethod, newValue: number) => void
    addlDiscount: number
    onSetAddlDiscount: (value: number) => void
    portfolioPremExclGST: number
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
    ratePerMille?: number
    totalSA?: number
    isDirty: boolean
    isRecalculating: boolean
    onRecalculate: () => Promise<void>
    onResetAllChanges: () => void
    remarks: string
    onRemarksChange: (value: string) => void
    onSubmitAction: (actionCode: string, remarks: string) => Promise<void>
    allowedActions: Array<{ actioncode: string; actionname?: string }>
    // Member validation
    memberValidationResult?: IGTLMemberValidationResult | null
    onMemberWorkflowSubmit?: (
        actionCode: string,
        remarks: string
    ) => Promise<void>
    memberWorkflowActions?: Array<{ actioncode: string; actionname?: string }>
    isMemberWorkflowSubmitting?: boolean
}

// =============================================================================
// Constants
// =============================================================================

const PLAN_SUB_TABS: Array<{ key: GTLPlanSubTab; label: string }> = [
    { key: 'policyConfig', label: 'Summary' },
    { key: 'members', label: 'Members' },
    { key: 'covers', label: 'Covers & Limits' },
    { key: 'pricing', label: 'Pricing' },
    { key: 'rates', label: 'Endorsement Rates' },
    { key: 'stpRules', label: 'STP Rules' },
    { key: 'memberValidation', label: 'Member Validation' },
    { key: 'timeline', label: 'Timeline' },
    { key: 'tnc', label: 'T&C' },
]

// =============================================================================
// Component
// =============================================================================

export const UWPlansTab: React.FC<IUWPlansTabProps> = ({
    quoteData,
    isLoadingPlan,
    onOpenEditDrawer,
    activePlanId,
    groupId,
    loadings,
    onUpdateRate,
    onUpdateLoadingPremium,
    onResetLoading,
    onResetAllLoadings,
    coverRateGroups,
    onUpdateCoverRate,
    onResetCoverRate,
    onUpdateCoverPremium,
    methodPremiums,
    blending,
    onUpdateWeight,
    onToggleBlending,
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
    ratePerMille,
    totalSA,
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
    const [activeSubTab, setActiveSubTab] =
        useState<GTLPlanSubTab>('policyConfig')

    const handleSubTabChange = useCallback((tab: GTLPlanSubTab) => {
        setActiveSubTab(tab)
    }, [])

    const hasMemberValidation = !!memberValidationResult
    const memberFailCount = memberValidationResult
        ? memberValidationResult.hardFailCount +
          memberValidationResult.softFailCount
        : 0

    // Filter tabs: only show memberValidation if data exists
    const visibleTabs = PLAN_SUB_TABS.filter(
        (tab) => tab.key !== 'memberValidation' || hasMemberValidation
    )

    return (
        <div className="space-y-4">
            {/* Sub-tabs */}
            <div className="flex items-center gap-1 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl px-2 py-1 overflow-x-auto border border-slate-200/60 dark:border-slate-700/60">
                {visibleTabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleSubTabChange(tab.key)}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                            activeSubTab === tab.key
                                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
                        }`}
                    >
                        {tab.label}
                        {tab.key === 'stpRules' && stpCount > 0 && (
                            <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                {stpCount}
                            </span>
                        )}
                        {tab.key === 'memberValidation' &&
                            memberFailCount > 0 && (
                                <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                    {memberFailCount}
                                </span>
                            )}
                    </button>
                ))}
            </div>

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
                                />
                            )}

                            {activeSubTab === 'members' && (
                                <UWMembersSubTab groupId={groupId || ''} />
                            )}

                            {activeSubTab === 'covers' && (
                                <UWCoversLimitsSubTab
                                    quoteData={quoteData}
                                    onOpenEditDrawer={onOpenEditDrawer}
                                />
                            )}

                            {activeSubTab === 'pricing' && (
                                <UWPricingTab
                                    methodPremiums={methodPremiums}
                                    blending={blending}
                                    totalLives={quoteData.totalLives}
                                    onUpdateWeight={onUpdateWeight}
                                    onToggleBlending={onToggleBlending}
                                    loadings={loadings}
                                    onUpdateRate={onUpdateRate}
                                    onUpdateLoadingPremium={
                                        onUpdateLoadingPremium
                                    }
                                    onResetLoading={onResetLoading}
                                    onResetAllLoadings={onResetAllLoadings}
                                    coverRateGroups={coverRateGroups}
                                    onUpdateCoverRate={onUpdateCoverRate}
                                    onResetCoverRate={onResetCoverRate}
                                    onUpdateCoverPremium={onUpdateCoverPremium}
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
                                    outputData={quoteData.outputData}
                                    totalSA={quoteData.totalSA}
                                    businessType={quoteData.businessType}
                                />
                            )}

                            {activeSubTab === 'rates' && (
                                <UWRatesTab quotationId={activePlanId} />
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
                                    lob={GTL_PRODUCT.LOB}
                                    sublob={GTL_PRODUCT.SUBLOB}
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
                        ratePerMille={ratePerMille}
                        totalSA={totalSA}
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
