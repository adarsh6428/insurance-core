/**
 * GTL UW Review
 *
 * Full-featured multi-plan underwriting review page for Group Term Life.
 * Mirrors GHI UW Review architecture with GTL-specific customizations:
 *  - Rate per mille display
 *  - Total SA / FCL tracking
 *  - Occupation class risk assessment
 *  - Mortality-based pricing methods
 *
 * Layout:
 *  - Header (UWReviewHeader)
 *  - Top tab bar: Overview + per-plan tabs
 *  - Tab content area with appropriate sub-tabs
 *  - Edit drawer overlay
 *  - Comments sidebar
 *  - View quote sidebar
 *  - Plan comparison drawer
 */
import clsx from 'clsx'
import { FileText, Plus, BarChart3, Loader2 } from 'lucide-react'
import React from 'react'

import CommentSection from '@/components/CommentSection'
import { Badge, CountBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { SectionLoader } from '@/components/ui/loading'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfigQuery } from '@/hooks/queries/useProductConfigQuery'

import { UWEditDrawer } from './components/UWEditDrawer'
import { UWOverviewTab } from './components/UWOverviewTab'
import { UWPlansTab } from './components/UWPlansTab'
import { UWReviewHeader } from './components/UWReviewHeader'
import { GTL_PRODUCT } from './constants/gtl'
import { useGTLUWReviewPage } from './hooks/useGTLUWReviewPage'
import { PlanComparisonDrawer } from './NewBusiness/components/PlanComparisonDrawer'
import { PlanDetailPanel } from './NewBusiness/steps/components/PlanDetailPanel'

// =============================================================================
// Constants
// =============================================================================

const WF_STATUS_VARIANT: Record<string, 'warning' | 'success' | 'danger'> = {
    'UW-PENDING': 'warning',
    APPROVED: 'success',
    REJECTED: 'danger',
}

// =============================================================================
// Component
// =============================================================================

export const GTLUWReview = overridable('GTLUWReview', () => {
    const { t } = useTranslation()
    const page = useGTLUWReviewPage()

    const {
        isDecrypting,
        isLoadingQuotations,
        groupIdStr,
        goBack,
        activeTab,
        handleTabChange,
        plans,
        activePlanId,
        handleCompareAll,
        handleClonePlan,
        isCloningPlan,
        planStatusMap,
        planStpCountMap,
        state,
        groupData,
        isLoadingGroupData,
        stpRules,
        stpCount,
        timelineEvents,
        isLoadingTimeline,
        isCommentsOpen,
        setIsCommentsOpen,
        isViewQuoteOpen,
        setIsViewQuoteOpen,
        editDrawerType,
        isEditDrawerOpen,
        openEditDrawer,
        closeEditDrawer,
        handleSaveGroupData,
        isSavingGroupData,
        handleSavePlanInput,
        isSavingPlanInput,
        handleWorkflowSubmit,
        memberValidationResult,
    } = page

    const { data: productConfig } = useProductConfigQuery({
        productId: state.quoteData?.productId ?? null,
        lob: GTL_PRODUCT.LOB,
        sublob: GTL_PRODUCT.SUBLOB,
    })

    // Loading states
    if (isDecrypting || isLoadingQuotations) {
        return <SectionLoader size="lg" padding="lg" />
    }

    if (state.isLoading && plans.length === 0) {
        return <SectionLoader size="lg" padding="lg" />
    }

    if (!state.quoteData && !state.isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t('gtl.uw.notFound', 'Quote data not found.')}
                </p>
            </div>
        )
    }

    const { quoteData } = state
    if (!quoteData) return null

    const isOverview = activeTab === 'overview'

    return (
        <ErrorBoundary label="GTL UW Review">
            <div className="max-w-7xl mx-auto flex flex-col min-h-full">
                {/* Header */}
                <UWReviewHeader
                    quotationGroupId={
                        quoteData.quotationGroupId || quoteData.quotationId
                    }
                    status={quoteData.status}
                    proposerName={quoteData.proposerName}
                    totalLives={quoteData.totalLives}
                    totalSA={quoteData.totalSA}
                    sublob={quoteData.sublob}
                    onBack={goBack}
                    onOpenComments={() => setIsCommentsOpen(true)}
                    onOpenViewQuote={() => setIsViewQuoteOpen(true)}
                />

                {/* Top Tab Bar: Overview + Plan Tabs + Actions */}
                <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] mb-6">
                    <div className="flex items-center gap-1 px-2 overflow-x-auto">
                        {/* Overview Tab */}
                        <button
                            type="button"
                            onClick={() => handleTabChange('overview')}
                            className={clsx(
                                'flex items-center gap-2.5 px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap',
                                isOverview
                                    ? 'border-primary-500 text-primary-600 dark:text-primary-400 dark:border-primary-400'
                                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                            )}
                        >
                            <div
                                className={clsx(
                                    'w-7 h-7 rounded-lg flex items-center justify-center transition-all',
                                    isOverview
                                        ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-sm'
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                )}
                            >
                                <FileText className="w-3.5 h-3.5" />
                            </div>
                            {t('gtl.uw.groupDetail', 'Group Detail')}
                        </button>

                        {/* Plan Tabs */}
                        {plans.map((plan) => {
                            const isActive = activeTab === plan.quotationid
                            const wfStatus = planStatusMap[plan.quotationid]
                            const stpFailCount =
                                planStpCountMap[plan.quotationid] ?? 0

                            return (
                                <button
                                    key={plan.quotationid}
                                    type="button"
                                    onClick={() =>
                                        handleTabChange(plan.quotationid)
                                    }
                                    className={clsx(
                                        'flex items-center gap-2.5 px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap',
                                        isActive
                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400 dark:border-primary-400'
                                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                                    )}
                                >
                                    {plan.planName}
                                    {plan.premiumData && (
                                        <span className="text-xs opacity-70">
                                            {formatCurrency(
                                                plan.premiumData.finalPremium
                                            )}
                                        </span>
                                    )}
                                    {wfStatus && (
                                        <Badge
                                            variant={
                                                WF_STATUS_VARIANT[wfStatus] ??
                                                'default'
                                            }
                                            size="xs"
                                        >
                                            {wfStatus}
                                        </Badge>
                                    )}
                                    {stpFailCount > 0 && (
                                        <CountBadge
                                            count={stpFailCount}
                                            variant="warning"
                                            size="xs"
                                        />
                                    )}
                                </button>
                            )
                        })}

                        {/* Right-aligned actions */}
                        <div className="ml-auto flex items-center gap-2 py-2 pr-2">
                            <Button
                                variant="outline"
                                size="xs"
                                icon={
                                    isCloningPlan ? (
                                        <Loader2 className="animate-spin" />
                                    ) : (
                                        <Plus />
                                    )
                                }
                                onClick={() => handleClonePlan(activePlanId)}
                                disabled={isCloningPlan || !activePlanId}
                            >
                                {t('gtl.uw.clonePlan', 'Clone')}
                            </Button>

                            {plans.length > 1 && (
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    icon={<BarChart3 />}
                                    onClick={handleCompareAll}
                                >
                                    {t('gtl.uw.compareAll', 'Compare All')}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="flex-1">
                    {/* Overview Tab */}
                    {isOverview && (
                        <UWOverviewTab
                            groupData={groupData}
                            isLoadingGroupData={isLoadingGroupData}
                            onOpenEditDrawer={openEditDrawer}
                            groupId={groupIdStr || ''}
                            productId={quoteData.productId}
                            totalSA={quoteData.totalSA}
                            freeCoverLimit={quoteData.freeCoverLimit}
                            occupationClassMix={quoteData.occupationClassMix}
                        />
                    )}

                    {/* Plan Tab */}
                    {!isOverview && activePlanId && (
                        <UWPlansTab
                            quoteData={quoteData}
                            isLoadingPlan={state.isLoading && plans.length > 0}
                            onOpenEditDrawer={openEditDrawer}
                            activePlanId={activePlanId}
                            groupId={groupIdStr}
                            loadings={state.loadings}
                            onUpdateRate={state.updateLoadingRate}
                            onUpdateLoadingPremium={state.updateLoadingPremium}
                            onResetLoading={state.resetLoading}
                            onResetAllLoadings={state.resetAllLoadings}
                            coverRateGroups={state.coverRateGroups}
                            onUpdateCoverRate={state.updateCoverRateEntry}
                            onResetCoverRate={state.resetCoverRateEntry}
                            onUpdateCoverPremium={state.updateCoverGroupPremium}
                            methodPremiums={state.methodPremiums}
                            blending={state.blending}
                            onUpdateWeight={state.updateBlendWeight}
                            onToggleBlending={state.toggleBlending}
                            premiumPipeline={state.premiumPipeline}
                            onUpdateMethodPremium={state.updateMethodPremium}
                            onUpdateMethodRiskBase={state.updateMethodRiskBase}
                            addlDiscount={state.addlDiscount}
                            onSetAddlDiscount={state.setAddlDiscount}
                            portfolioPremExclGST={state.finalPremiumExclTax}
                            stpRules={stpRules}
                            stpCount={stpCount}
                            timelineEvents={timelineEvents}
                            isLoadingTimeline={isLoadingTimeline}
                            productId={quoteData.productId}
                            netPremiumBeforeTax={state.netPremiumBeforeTax}
                            taxAmount={state.taxAmount}
                            premiumWithTax={state.premiumWithTax}
                            ratePerMille={
                                quoteData.inputData?.RATEPERMILLE as
                                    | number
                                    | undefined
                            }
                            totalSA={quoteData.totalSA}
                            isDirty={state.isDirty}
                            isRecalculating={state.isRecalculating}
                            onRecalculate={state.recalculate}
                            onResetAllChanges={state.resetAllChanges}
                            remarks={state.remarks}
                            onRemarksChange={state.setRemarks}
                            onSubmitAction={handleWorkflowSubmit}
                            allowedActions={state.allowedActions}
                            memberValidationResult={memberValidationResult}
                            onMemberWorkflowSubmit={handleWorkflowSubmit}
                            memberWorkflowActions={state.allowedActions}
                        />
                    )}
                </div>

                {/* === Overlays === */}

                {/* Comments Sidebar -- per plan */}
                <InformationSidebar
                    isOpen={isCommentsOpen}
                    onClose={() => setIsCommentsOpen(false)}
                    title={t('gtl.uw.comments', 'Comments')}
                >
                    {activePlanId && (
                        <CommentSection
                            filterParam={{ quotationid: activePlanId }}
                        />
                    )}
                </InformationSidebar>

                {/* View Quote Sidebar -- per plan */}
                <InformationSidebar
                    isOpen={isViewQuoteOpen}
                    onClose={() => setIsViewQuoteOpen(false)}
                    title={t('gtl.uw.viewQuote', 'View Quote')}
                    size="xl"
                >
                    {isViewQuoteOpen && groupIdStr && activePlanId && (
                        <PlanDetailPanel
                            groupId={groupIdStr}
                            quotationId={activePlanId}
                            planName={
                                plans.find(
                                    (p) => p.quotationid === activePlanId
                                )?.planName || ''
                            }
                            onClose={() => setIsViewQuoteOpen(false)}
                        />
                    )}
                </InformationSidebar>

                {/* Edit Drawer */}
                <UWEditDrawer
                    isOpen={isEditDrawerOpen}
                    drawerType={editDrawerType}
                    onClose={closeEditDrawer}
                    productId={quoteData.productId}
                    lob={quoteData.lob}
                    sublob={quoteData.sublob}
                    inputData={quoteData.inputData}
                    demography={quoteData.demography}
                    groupId={groupIdStr}
                    onSaveGroupAttribute={handleSaveGroupData}
                    onSavePlanInput={handleSavePlanInput}
                    isSaving={isSavingGroupData || isSavingPlanInput}
                />

                {/* Plan Comparison Drawer */}
                {plans.length > 1 && <PlanComparisonDrawer />}
            </div>
        </ErrorBoundary>
    )
})
