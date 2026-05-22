/**
 * CoverageConfigStep - Main coverage configuration step for GTL Quote Wizard
 *
 * Grid view (plan cards) + Detail view (tabbed editor) for managing
 * up to 10 plan variants. Integrates DemographyTable, RiderConfigPanel,
 * PremiumResult, NominationForm, CoverageDetailDisplay, and more.
 *
 * This replaces/enhances the existing PlansManagerStep functionality.
 */
import {
    Plus,
    LayoutGrid,
    BarChart3,
    ShieldCheck,
    Shield,
    AlertCircle,
} from 'lucide-react'
import React, { useState, useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { useTranslation } from '@/i18n'

import {
    GTL_PLAN_LIMITS,
    GTL_SA_TYPES,
    GTL_RIDER_CODES,
    GTL_RIDER_LABELS,
} from '../../constants/gtl'
import { useGTLStore } from '../../store/gtlStore'
import type {
    IGTLPlanVariant,
    IGTLSTPRule,
    IGTLDemographyRow,
    IGTLRiderConfig,
    IGTLFormData,
    IGTLMemberRecord,
} from '../../types/gtl.types'
import { useClaimsExperience } from '../hooks/useClaimsExperience'

import { PlanCard } from './components/PlanCard'
import { PlanDetailPanel } from './components/PlanDetailPanel'
import { RiderConfigPanel } from './components/RiderConfigPanel'
import { SATypeSelector } from './components/SATypeSelector'
import { SmartClaimsUploadPanel } from './components/SmartClaimsUploadPanel'
import { SmartMemberUploadPanel } from './components/SmartMemberUploadPanel'

// ============================================================================
// Types
// ============================================================================

interface ICoverageConfigStepProps {
    formData: IGTLFormData
    updateFormData: (updates: Partial<IGTLFormData>) => void
    onCalculatePlan?: (planId: string) => void
    onClonePlan?: (planId: string) => void
    onDeletePlan?: (planId: string) => void
    onSubmitPlan?: (planId: string) => void
    onAddPlan?: () => void
    isCalculating?: boolean
    readOnly?: boolean
    /** Controlled plan detail tab index (0-3) from wizard flow */
    planDetailTab?: number
    /** Callback when plan detail tab changes */
    onPlanDetailTabChange?: (tab: number) => void
}

/** Maps tab index to DetailTab key */
const DETAIL_TAB_KEYS: DetailTab[] = ['coverage', 'members', 'claims']

type ViewMode = 'grid' | 'detail'
type DetailTab = 'coverage' | 'members' | 'claims'

// ============================================================================
// Helper: Initialize default rider configs
// ============================================================================

const createDefaultRiderConfigs = (): Record<string, IGTLRiderConfig> => {
    const configs: Record<string, IGTLRiderConfig> = {}
    const riderCodes = [
        GTL_RIDER_CODES.ADB,
        GTL_RIDER_CODES.ATPD,
        GTL_RIDER_CODES.CI,
        GTL_RIDER_CODES.TI,
        GTL_RIDER_CODES.WOP,
        GTL_RIDER_CODES.SPOUSE_COVER,
        GTL_RIDER_CODES.CHILD_EDU,
    ]
    for (const code of riderCodes) {
        configs[code] = {
            code,
            name: GTL_RIDER_LABELS[code] || code,
            enabled: false,
            linkedToBase:
                code === GTL_RIDER_CODES.ADB || code === GTL_RIDER_CODES.ATPD,
        }
    }
    return configs
}

// ============================================================================
// Plan Grid View
// ============================================================================

interface IPlanGridViewProps {
    plans: IGTLPlanVariant[]
    comparisonPlanIds: string[]
    isAnyOperationInProgress: boolean
    onView: (planId: string) => void
    onEdit: (planId: string) => void
    onCalculate: (planId: string) => void
    onClone: (planId: string) => void
    onDelete: (planId: string) => void
    onToggleComparison: (planId: string) => void
    onSubmit: (planId: string) => void
    onViewSTPRules: (planId: string) => void
    onGoToUW?: (planId: string) => void
    onAdd: () => void
    readOnly?: boolean
}

const PlanGridView: React.FC<IPlanGridViewProps> = ({
    plans,
    comparisonPlanIds,
    isAnyOperationInProgress,
    onView,
    onEdit,
    onCalculate,
    onClone,
    onDelete,
    onToggleComparison,
    onSubmit,
    onViewSTPRules,
    onGoToUW,
    onAdd,
    readOnly,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            {/* Grid header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {t('gtl.wizard.plans.planVariants', 'Plan Variants')}
                    </h3>
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                        {plans.length} / {GTL_PLAN_LIMITS.MAX_PLANS}
                    </span>
                </div>
                {!readOnly && (
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus />}
                        onClick={onAdd}
                        disabled={
                            plans.length >= GTL_PLAN_LIMITS.MAX_PLANS ||
                            isAnyOperationInProgress
                        }
                    >
                        {t('gtl.wizard.plans.addPlan', 'Add Plan')}
                    </Button>
                )}
            </div>

            {/* Plan cards grid */}
            {plans.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-xl">
                    <LayoutGrid className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                        {t('gtl.wizard.plans.noPlan', 'No plans created yet.')}
                    </p>
                    {!readOnly && (
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus />}
                            onClick={onAdd}
                        >
                            {t(
                                'gtl.wizard.plans.createFirst',
                                'Create First Plan'
                            )}
                        </Button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {plans.map((plan) => (
                        <PlanCard
                            key={plan.quotationid}
                            plan={plan}
                            isSelected={comparisonPlanIds.includes(
                                plan.quotationid
                            )}
                            isAnyOperationInProgress={isAnyOperationInProgress}
                            onView={onView}
                            onEdit={onEdit}
                            onCalculate={onCalculate}
                            onClone={onClone}
                            onDelete={onDelete}
                            onToggleComparison={onToggleComparison}
                            onSubmit={onSubmit}
                            onViewSTPRules={onViewSTPRules}
                            onGoToUW={onGoToUW}
                            readOnly={readOnly}
                        />
                    ))}
                </div>
            )}

            {/* Comparison footer */}
            {comparisonPlanIds.length >= 2 && (
                <div className="flex items-center justify-center pt-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {comparisonPlanIds.length}{' '}
                        {t(
                            'gtl.wizard.plans.selectedForCompare',
                            'plans selected for comparison'
                        )}
                    </span>
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Detail Tab Content Renderer
// ============================================================================

interface IDetailTabContentProps {
    tab: DetailTab
    plan: IGTLPlanVariant
    formData: IGTLFormData
    updateFormData: (updates: Partial<IGTLFormData>) => void
    onUpdatePlanVariant: (updates: Partial<IGTLPlanVariant>) => void
    onCalculate?: () => void
    isCalculating?: boolean
    readOnly?: boolean
}

const DetailTabContent: React.FC<IDetailTabContentProps> = ({
    tab,
    plan,
    formData,
    updateFormData,
    onUpdatePlanVariant,
    onCalculate,
    isCalculating,
    readOnly,
}) => {
    const { t } = useTranslation()

    const handleDemographyChange = useCallback(
        (rows: IGTLDemographyRow[]) => {
            onUpdatePlanVariant({ planDemography: rows, isDirty: true })
            updateFormData({ demography: rows })
        },
        [onUpdatePlanVariant, updateFormData]
    )

    const handleRiderToggle = useCallback(
        (code: string, enabled: boolean) => {
            const currentConfigs = plan.riderConfigs
            const existing = currentConfigs[code] || {
                code,
                name: GTL_RIDER_LABELS[code] || code,
                enabled: false,
                linkedToBase: false,
            }
            const updated = {
                ...currentConfigs,
                [code]: { ...existing, enabled },
            }
            onUpdatePlanVariant({ riderConfigs: updated, isDirty: true })
        },
        [plan.riderConfigs, onUpdatePlanVariant]
    )

    const handleRiderConfigChange = useCallback(
        (code: string, updates: Partial<IGTLRiderConfig>) => {
            const currentConfigs = plan.riderConfigs
            const existing = currentConfigs[code]
            if (!existing) return
            const updated = {
                ...currentConfigs,
                [code]: { ...existing, ...updates },
            }
            onUpdatePlanVariant({ riderConfigs: updated, isDirty: true })
        },
        [plan.riderConfigs, onUpdatePlanVariant]
    )

    const handleSATypeChange = useCallback(
        (saType: string) => {
            onUpdatePlanVariant({ saType, isDirty: true })
        },
        [onUpdatePlanVariant]
    )

    const baseSA = useMemo(() => {
        const demo = plan.planDemography || []
        if (demo.length === 0) return 0
        return demo.reduce((max, r) => Math.max(max, r.sumAssured), 0)
    }, [plan.planDemography])

    const totalLives = useMemo(() => {
        return (
            plan.planDemography?.reduce(
                (sum, r) => sum + r.countOfMembers,
                0
            ) ?? 0
        )
    }, [plan.planDemography])

    // Claims experience hook for claims tab
    const tabularRate = plan.premiumData?.ratePerMille || 1.8
    const {
        experienceData,
        buhlmannResult: hookBuhlmann,
        analytics,
    } = useClaimsExperience(tabularRate)

    switch (tab) {
        case 'coverage':
            return (
                <div className="space-y-6">
                    {/* ── Base Cover Section ── */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                    {t(
                                        'gtl.wizard.plans.baseCover',
                                        'Base Cover'
                                    )}
                                </h4>
                            </div>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                {t('gtl.wizard.plans.active', 'Active')}
                            </span>
                        </div>

                        {/* Base cover info card */}
                        <div className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
                                    <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                            {t(
                                                'gtl.wizard.plans.baseCoverName',
                                                'Group Term Life'
                                            )}
                                        </span>
                                        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                                            {GTL_RIDER_CODES.BASE}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                        {t(
                                            'gtl.wizard.plans.baseCoverDesc',
                                            'Lump sum benefit payable to nominee(s) on death of the insured member during the policy term.'
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* SA Type Selector */}
                            <SATypeSelector
                                saType={plan.saType || GTL_SA_TYPES.FLAT}
                                onSATypeChange={handleSATypeChange}
                                flatAmount={baseSA}
                                onFlatAmountChange={(amount) => {
                                    const rows = (
                                        plan.planDemography || []
                                    ).map((r) => ({ ...r, sumAssured: amount }))
                                    handleDemographyChange(rows)
                                }}
                                salaryMultiplier={plan.saMultiplier}
                                onSalaryMultiplierChange={(m) =>
                                    onUpdatePlanVariant({
                                        saMultiplier: m,
                                        isDirty: true,
                                    })
                                }
                                designationMappings={plan.designationMappings}
                                onDesignationMappingsChange={(mappings) =>
                                    onUpdatePlanVariant({
                                        designationMappings: mappings,
                                        isDirty: true,
                                    })
                                }
                                totalMembers={totalLives}
                                readOnly={readOnly}
                            />
                        </div>
                    </div>

                    {/* ── Riders & Add-ons Section ── */}
                    <RiderConfigPanel
                        riderConfigs={
                            plan.riderConfigs || createDefaultRiderConfigs()
                        }
                        onRiderToggle={handleRiderToggle}
                        onRiderConfigChange={handleRiderConfigChange}
                        baseSumAssured={baseSA}
                        readOnly={readOnly}
                    />
                </div>
            )

        case 'members':
            return (
                <SmartMemberUploadPanel
                    groupId={(formData.quotationgroupid as string) || ''}
                    quotationId={plan.quotationid}
                    planConfig={{
                        saType: plan.saType || GTL_SA_TYPES.FLAT,
                        flatAmount: baseSA,
                        salaryMultiplier: plan.saMultiplier,
                        designationMappings: plan.designationMappings,
                    }}
                    existingMembers={formData.members}
                    onMembersUploaded={(members, demography) => {
                        updateFormData({
                            members: members as unknown as IGTLMemberRecord[],
                        })
                        if (demography) {
                            onUpdatePlanVariant({
                                planDemography: demography,
                                isDirty: true,
                            })
                        }
                    }}
                    readOnly={readOnly}
                />
            )

        case 'claims':
            return (
                <SmartClaimsUploadPanel
                    onClaimsUploaded={(data) => {
                        onUpdatePlanVariant({
                            claimsExperience: data,
                            isDirty: true,
                        })
                    }}
                    existingClaimsData={plan.claimsExperience || experienceData}
                    analytics={analytics}
                    buhlmannResult={plan.buhlmannResult || hookBuhlmann}
                    readOnly={readOnly}
                />
            )

        default:
            return null
    }
}

// ============================================================================
// CoverageConfigStep Main Component
// ============================================================================

export const CoverageConfigStep: React.FC<ICoverageConfigStepProps> = ({
    formData,
    updateFormData,
    onCalculatePlan,
    onClonePlan,
    onDeletePlan,
    onSubmitPlan,
    onAddPlan,
    isCalculating,
    readOnly,
    planDetailTab,
    onPlanDetailTabChange,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const {
        planVariants,
        activePlanId,
        setActivePlanId,
        comparisonPlanIds,
        toggleComparisonPlan,
        setIsEditingPlan,
        isEditingPlan,
        updatePlanVariant,
        setComparisonOpen,
    } = useGTLStore()

    const [viewMode, setViewMode] = useState<ViewMode>(
        isEditingPlan ? 'detail' : 'grid'
    )

    // STP rules viewer state
    const [stpRulesViewPlanId, setStpRulesViewPlanId] = useState<string | null>(
        null
    )

    const handleViewSTPRules = useCallback((planId: string) => {
        setStpRulesViewPlanId(planId)
    }, [])

    const stpRulesViewPlan = stpRulesViewPlanId
        ? planVariants.find((p) => p.quotationid === stpRulesViewPlanId)
        : null

    // Sync viewMode with isEditingPlan from store (e.g. when wizard goBack sets it to false)
    useEffect(() => {
        if (!isEditingPlan && viewMode === 'detail') {
            setViewMode('grid')
        }
    }, [isEditingPlan]) // eslint-disable-line react-hooks/exhaustive-deps

    const activePlan = useMemo(
        () => planVariants.find((p) => p.quotationid === activePlanId),
        [planVariants, activePlanId]
    )

    const handleEdit = useCallback(
        (planId: string) => {
            setActivePlanId(planId)
            setIsEditingPlan(true)
            setViewMode('detail')
        },
        [setActivePlanId, setIsEditingPlan]
    )

    const handleView = useCallback(
        (planId: string) => {
            setActivePlanId(planId)
            setViewMode('detail')
        },
        [setActivePlanId]
    )

    const handleBackToGrid = useCallback(() => {
        setIsEditingPlan(false)
        setViewMode('grid')
    }, [setIsEditingPlan])

    const handleCalculate = useCallback(
        (planId: string) => {
            onCalculatePlan?.(planId)
        },
        [onCalculatePlan]
    )

    const handleCompare = useCallback(() => {
        if (comparisonPlanIds.length >= 2) {
            setComparisonOpen(true)
        }
    }, [comparisonPlanIds, setComparisonOpen])

    const handleUpdatePlanVariant = useCallback(
        (updates: Partial<IGTLPlanVariant>) => {
            if (activePlanId) {
                updatePlanVariant(activePlanId, updates)
            }
        },
        [activePlanId, updatePlanVariant]
    )

    const handleGoToUW = useCallback(() => {
        const groupId = (formData.quotationgroupid as string) || ''
        if (!groupId) return
        navigate(`/product/gtl/uw/${groupId}`)
    }, [formData.quotationgroupid, navigate])

    return (
        <div className="p-6 space-y-6">
            {/* View mode controls (grid mode only) */}
            {viewMode === 'grid' && comparisonPlanIds.length >= 2 && (
                <div className="flex items-center justify-end">
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<BarChart3 />}
                        onClick={handleCompare}
                        className="text-primary-700! dark:text-primary-300! bg-primary-50! dark:bg-primary-900/20! hover:bg-primary-100! dark:hover:bg-primary-900/30!"
                    >
                        {t('gtl.wizard.plans.compare', 'Compare')} (
                        {comparisonPlanIds.length})
                    </Button>
                </div>
            )}

            {/* Grid view */}
            {viewMode === 'grid' && (
                <PlanGridView
                    plans={planVariants}
                    comparisonPlanIds={comparisonPlanIds}
                    isAnyOperationInProgress={!!isCalculating}
                    onView={handleView}
                    onEdit={handleEdit}
                    onCalculate={handleCalculate}
                    onClone={(planId) => onClonePlan?.(planId)}
                    onDelete={(planId) => onDeletePlan?.(planId)}
                    onToggleComparison={toggleComparisonPlan}
                    onSubmit={(planId) => onSubmitPlan?.(planId)}
                    onViewSTPRules={handleViewSTPRules}
                    onGoToUW={handleGoToUW}
                    onAdd={() => onAddPlan?.()}
                    readOnly={readOnly}
                />
            )}

            {/* Detail view */}
            {viewMode === 'detail' && activePlan && (
                <PlanDetailPanel
                    plan={activePlan}
                    onBack={handleBackToGrid}
                    onPlanNameChange={(name) =>
                        handleUpdatePlanVariant({ planName: name })
                    }
                    onSATypeChange={(saType) =>
                        handleUpdatePlanVariant({ saType, isDirty: true })
                    }
                    readOnly={readOnly}
                    activeTab={
                        planDetailTab != null
                            ? DETAIL_TAB_KEYS[planDetailTab]
                            : undefined
                    }
                    onTabChange={
                        onPlanDetailTabChange
                            ? (tab) => {
                                  const idx = DETAIL_TAB_KEYS.indexOf(tab)
                                  if (idx >= 0) onPlanDetailTabChange(idx)
                              }
                            : undefined
                    }
                    renderTabContent={(tab) => (
                        <DetailTabContent
                            tab={tab}
                            plan={activePlan}
                            formData={formData}
                            updateFormData={updateFormData}
                            onUpdatePlanVariant={handleUpdatePlanVariant}
                            onCalculate={
                                onCalculatePlan
                                    ? () =>
                                          onCalculatePlan(
                                              activePlan.quotationid
                                          )
                                    : undefined
                            }
                            isCalculating={isCalculating}
                            readOnly={readOnly}
                        />
                    )}
                />
            )}

            {/* STP Rules Viewer Sidebar */}
            <InformationSidebar
                isOpen={!!stpRulesViewPlanId}
                onClose={() => setStpRulesViewPlanId(null)}
                title={`STP Rules - ${stpRulesViewPlan?.planName || ''}`}
            >
                <div className="p-4 space-y-3">
                    {stpRulesViewPlan?.stpFailedRules &&
                    stpRulesViewPlan.stpFailedRules.length > 0 ? (
                        stpRulesViewPlan.stpFailedRules.map(
                            (rule: IGTLSTPRule, index: number) => (
                                <div
                                    key={`${rule.code}-${index}`}
                                    className="rounded-lg border border-red-200 dark:border-red-800/40 bg-red-50/50 dark:bg-red-900/10 p-3"
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                                            {rule.code}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                                        {rule.message}
                                    </p>
                                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                                        {rule.ruleGroup} / {rule.ruleSet}
                                    </p>
                                </div>
                            )
                        )
                    ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                            {t(
                                'gtl.wizard.plans.noSTPRules',
                                'No failed STP rules.'
                            )}
                        </p>
                    )}
                </div>
            </InformationSidebar>
        </div>
    )
}
