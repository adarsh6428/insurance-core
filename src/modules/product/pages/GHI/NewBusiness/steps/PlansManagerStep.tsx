/**
 * PlansManagerStep - Step 4: Multi-plan management
 *
 * Two-view component:
 * - Grid View: Plan cards grid + Add Plan card + Compare button
 * - Edit View: Back button + plan name + Risk Page tabs + Coverage tabs + premium result + internal tab nav
 *
 * Edit view tabs:
 *   0: Policy Config (POLICYCONFIG + FAMILYCONFIG + SICONFIG)
 *   1: Demography
 *   2-4: Coverage tabs (Adjustments, Maternity, Add-ons)
 */
import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import {
    Plus,
    ArrowLeft,
    ArrowRight,
    Calculator,
    Loader2,
    Layers,
    ChevronLeft,
    ChevronRight,
    Settings,
    Users,
    Shield,
    BarChart3,
    AlertCircle,
    FileText,
    FileSpreadsheet,
    Briefcase,
    Upload,
    Info,
    Eye,
    RefreshCw,
    CheckCircle2,
    XCircle,
} from 'lucide-react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { storage } from '@/hooks/useStorage'
import { toast } from '@/utils/toast'
import { logger } from '@/utils'
import {
    computeMemberCounts,
    MEMBER_COUNT_KEYWORDS,
} from '../../services/ghiMemberCountUtils'
import { MemberUploadDrawer } from '../../MemberDataUpload/components/MemberUploadDrawer'
import { ClaimsUploadDrawer } from '../../ClaimsDataUpload/components/ClaimsUploadDrawer'
import { usePlansManager } from '../hooks/usePlansManager'
import { CoverageConfigStep } from './CoverageConfigStep'
import { PlanCard } from './components/PlanCard'
import { PlanPremiumResult } from './components/PlanPremiumResult'
import { SectionLoader } from '@/components/ui/loading'
import { PlanComparisonDrawer } from '../components/PlanComparisonDrawer'
import { useGHIStore } from '../../store/ghiStore'
import {
    GHI_PLAN_LIMITS,
    GHI_COVERAGE_GROUPS,
    GHI_PLAN_STATUS,
    GHI_PLAN_STATUS_COLORS,
    GHI_PLAN_STATUS_LABELS,
} from '../../constants/ghi'
import {
    DynamicSectionRenderer,
    Section,
    QuoteActionsModal,
} from '@modules/product/pages/NewBusiness/Shared/components'
import type {
    SubmitQuoteResponse,
    WorkflowFinalStatus,
    QuoteAction,
} from '@modules/product/pages/NewBusiness/Shared/components'
import { DemographyTable } from './components/DemographyTable'
import { PlanDetailPanel } from './components/PlanDetailPanel'
import InformationSidebar from '@/components/ui/InformationSidebar'
import type {
    IGHIFormData,
    IDemographyRow,
    IGHISTPRule,
    IGHIPlanVariant,
    IMemberValidationRule,
} from '../../types/ghi.types'
import type { TransformedMemberRecord } from '../../types/ghiMemberUpload.types'
import type {
    TransformedClaimsRecord,
    IClaimsUploadSummary,
} from '../../types/ghiClaimsUpload.types'

interface PlansManagerStepProps {
    formData: IGHIFormData
    updateFormData: (updates: Partial<IGHIFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    activeSubStep?: number
    onSubStepChange?: (subStep: number) => void
    onNavigateToReview?: () => void
    onNavigateToPayment?: () => void
}

const TOTAL_COVERAGE_TABS = Object.keys(GHI_COVERAGE_GROUPS).length
const RISK_PAGE_TABS = 2
const TOTAL_EDIT_TABS = RISK_PAGE_TABS + TOTAL_COVERAGE_TABS

const EDIT_TAB_LABELS = [
    'Policy Config',
    'Demography',
    ...Object.values(GHI_COVERAGE_GROUPS).map((g) => g.label),
]

const formatDateShort = (iso: string): string => {
    try {
        return new Date(iso).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return iso
    }
}

/** Group rules by validationCode for the sidebar accordion display */
interface IGroupedRule {
    validationCode: string
    message: string
    ruleGroup: 'SOFTMEMBERDATAVALIDATION' | 'HARDMEMBERDATAVALIDATION'
    serials: string[]
}

function groupValidationRules(rules: IMemberValidationRule[]): IGroupedRule[] {
    const map = new Map<string, IGroupedRule>()
    for (const rule of rules) {
        const key = `${rule.ruleGroup}::${rule.validationCode}`
        const existing = map.get(key)
        if (existing) {
            if (
                rule.serialNo !== 'UNKNOWN' &&
                !existing.serials.includes(rule.serialNo)
            ) {
                existing.serials.push(rule.serialNo)
            }
        } else {
            map.set(key, {
                validationCode: rule.validationCode,
                message: rule.message,
                ruleGroup: rule.ruleGroup,
                serials: rule.serialNo !== 'UNKNOWN' ? [rule.serialNo] : [],
            })
        }
    }
    // Hard rules first, then soft
    return Array.from(map.values()).sort((a, b) => {
        if (a.ruleGroup === b.ruleGroup) return 0
        return a.ruleGroup === 'HARDMEMBERDATAVALIDATION' ? -1 : 1
    })
}

const MAX_VISIBLE_SERIALS = 20

/** Single accordion row for a grouped validation rule */
const ValidationRuleRow: React.FC<{ group: IGroupedRule }> = ({ group }) => {
    const { t } = useTranslation()
    const [expanded, setExpanded] = useState(false)
    const isHard = group.ruleGroup === 'HARDMEMBERDATAVALIDATION'
    const borderColor = isHard ? 'border-l-red-500' : 'border-l-amber-500'
    const visibleSerials = group.serials.slice(0, MAX_VISIBLE_SERIALS)
    const overflowCount = group.serials.length - MAX_VISIBLE_SERIALS

    return (
        <div
            className={clsx(
                'border rounded-lg overflow-hidden border-l-[3px]',
                borderColor,
                'border-gray-200 dark:border-slate-700'
            )}
        >
            <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors"
            >
                <ChevronRight
                    className={clsx(
                        'w-3.5 h-3.5 text-gray-400 transition-transform flex-shrink-0',
                        expanded && 'rotate-90'
                    )}
                />
                <span
                    className={clsx(
                        'text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0',
                        isHard
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    )}
                >
                    {isHard
                        ? t('ghi.memberValidation.severityHard', 'Hard')
                        : t('ghi.memberValidation.severitySoft', 'Soft')}
                </span>
                <span className="text-[11px] font-mono text-gray-600 dark:text-gray-400 flex-shrink-0">
                    {group.validationCode}
                </span>
                <span className="text-xs text-gray-700 dark:text-gray-300 truncate min-w-0">
                    {group.message}
                </span>
                {group.serials.length > 0 && (
                    <span className="ml-auto text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 flex-shrink-0">
                        {group.serials.length}{' '}
                        {t('ghi.memberValidation.members', 'members')}
                    </span>
                )}
            </button>
            {expanded && (
                <div className="px-3 pb-3 pt-1 border-t border-gray-100 dark:border-slate-700">
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                        {group.message}
                    </p>
                    {group.serials.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {visibleSerials.map((s) => (
                                <span
                                    key={s}
                                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400"
                                >
                                    #{s}
                                </span>
                            ))}
                            {overflowCount > 0 && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-200 dark:bg-slate-600 text-gray-600 dark:text-gray-400">
                                    +{overflowCount}{' '}
                                    {t('ghi.memberValidation.more', 'more')}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

/** Extracted sidebar component for member validation results */
const MemberValidationSidebar: React.FC<{
    planId: string | null
    plans: IGHIPlanVariant[]
    onClose: () => void
}> = ({ planId, plans, onClose }) => {
    const { t } = useTranslation()
    const valPlan = planId ? plans.find((p) => p.quotationid === planId) : null
    const valResult = valPlan?.memberValidationResult

    const groupedRules = useMemo(
        () => (valResult ? groupValidationRules(valResult.rules) : []),
        [valResult]
    )

    const uniqueRuleCount = groupedRules.length

    return (
        <InformationSidebar
            isOpen={!!planId}
            onClose={onClose}
            title={t(
                'ghi.memberValidation.sidebarTitle',
                'Member Validation — {{name}}',
                { name: valPlan?.planName || '' }
            )}
            size="xl"
        >
            <div className="p-4 space-y-4">
                {valResult ? (
                    <>
                        {/* Header zone */}
                        <div className="flex items-center gap-3">
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
                                    valResult.overallResult
                                        ? 'bg-green-100 dark:bg-green-900/30'
                                        : 'bg-red-100 dark:bg-red-900/30'
                                )}
                            >
                                {valResult.overallResult ? (
                                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                                ) : (
                                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                                )}
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    {valResult.overallResult
                                        ? t(
                                              'ghi.memberValidation.allPassed',
                                              'All Passed'
                                          )
                                        : t(
                                              'ghi.memberValidation.validationFailed',
                                              'Validation Failed'
                                          )}
                                </p>
                                <p className="text-[11px] text-gray-400 dark:text-gray-500">
                                    {formatDateShort(valResult.validatedAt)}
                                </p>
                            </div>
                        </div>

                        {/* Stat cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div className="rounded-lg border border-gray-200 dark:border-slate-700 p-2.5 text-center">
                                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                    {uniqueRuleCount}
                                </p>
                                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                                    {t(
                                        'ghi.memberValidation.totalRules',
                                        'Total Rules'
                                    )}
                                </p>
                            </div>
                            <div className="rounded-lg border border-gray-200 dark:border-slate-700 p-2.5 text-center">
                                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                    {valResult.failedMemberSerials.length}
                                </p>
                                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                                    {t(
                                        'ghi.memberValidation.affectedMembers',
                                        'Affected Members'
                                    )}
                                </p>
                            </div>
                            <div className="rounded-lg border border-red-200 dark:border-red-800/40 bg-red-50/50 dark:bg-red-900/10 p-2.5 text-center">
                                <p className="text-lg font-bold text-red-600 dark:text-red-400">
                                    {valResult.hardFailCount}
                                </p>
                                <p className="text-[10px] text-red-600 dark:text-red-400">
                                    {t(
                                        'ghi.memberValidation.hardErrors',
                                        'Hard Errors'
                                    )}
                                </p>
                            </div>
                            <div className="rounded-lg border border-amber-200 dark:border-amber-800/40 bg-amber-50/50 dark:bg-amber-900/10 p-2.5 text-center">
                                <p className="text-lg font-bold text-amber-600 dark:text-amber-400">
                                    {valResult.softFailCount}
                                </p>
                                <p className="text-[10px] text-amber-600 dark:text-amber-400">
                                    {t(
                                        'ghi.memberValidation.softWarnings',
                                        'Soft Warnings'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Grouped rules accordion */}
                        {groupedRules.length > 0 ? (
                            <div className="space-y-2">
                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                                    {t(
                                        'ghi.memberValidation.failedRules',
                                        'Failed Rules'
                                    )}
                                </p>
                                {groupedRules.map((group) => (
                                    <ValidationRuleRow
                                        key={`${group.ruleGroup}-${group.validationCode}`}
                                        group={group}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-green-600 dark:text-green-400 text-center py-8">
                                {t(
                                    'ghi.memberValidation.allRulesPassed',
                                    'All validation rules passed.'
                                )}
                            </p>
                        )}
                    </>
                ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                        {t(
                            'ghi.memberValidation.noResults',
                            'No validation results available.'
                        )}
                    </p>
                )}
            </div>
        </InformationSidebar>
    )
}

export const PlansManagerStep: React.FC<PlansManagerStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly,
    activeSubStep: _activeSubStep,
    onSubStepChange: _onSubStepChange,
    onNavigateToReview,
    onNavigateToPayment,
}) => {
    const formContext = useFormContext()
    const resolvedFormData = formData ??
        (formContext?.getValues() as unknown as IGHIFormData) ?? {
            demography: [],
            coverageSections: {},
            repeaters: {},
        }
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<IGHIFormData>) => {
            if (updateFormData) {
                updateFormData(updates)
            } else if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormData, formContext]
    )
    const { t } = useTranslation()
    const { getCoverageSections } = useProductConfig()
    const hasInitialized = useRef(false)

    const manager = usePlansManager({
        formData: resolvedFormData,
        updateFormData: resolvedUpdateFormData,
        readOnly,
    })
    const managerRef = useRef(manager)
    managerRef.current = manager
    const totalCoversCount = getCoverageSections().length

    // Inline plan name editing
    const [editingName, setEditingName] = useState<string | null>(null)
    const [nameValue, setNameValue] = useState('')

    // Internal edit tab state (0 = Policy Config, 1 = Demography, 2-6 = Coverage tabs)
    const [editTab, setEditTab] = useState(0)

    // Initialization state
    const [isInitializing, setIsInitializing] = useState(true)

    // STP rules viewer state
    const [stpRulesViewPlanId, setStpRulesViewPlanId] = useState<string | null>(
        null
    )

    // View plan detail sidebar state
    const [viewPlanId, setViewPlanId] = useState<string | null>(null)

    // Member upload drawer state
    const [isMemberUploadOpen, setIsMemberUploadOpen] = useState(false)
    const [memberDrawerMode, setMemberDrawerMode] = useState<'upload' | 'view'>(
        'upload'
    )

    // Claims upload drawer state
    const [isClaimsUploadOpen, setIsClaimsUploadOpen] = useState(false)
    const [claimsDrawerMode, setClaimsDrawerMode] = useState<'upload' | 'view'>(
        'upload'
    )

    // Workflow actions modal state
    const [submitResponse, setSubmitResponse] =
        useState<SubmitQuoteResponse | null>(null)
    const [submittedPlanId, setSubmittedPlanId] = useState<string | null>(null)
    const [isActionsModalOpen, setIsActionsModalOpen] = useState(false)

    // Member validation results sidebar state
    const [validationResultsPlanId, setValidationResultsPlanId] = useState<
        string | null
    >(null)

    // Refresh state
    const [isRefreshing, setIsRefreshing] = useState(false)

    // Compute SI levels for DemographyTable
    const siLevels = useMemo(() => {
        const siRaw = (formData as Record<string, unknown>).PR_SI
        if (siRaw != null && siRaw !== '') {
            const parsed = String(siRaw)
                .split(',')
                .map((s) => parseFloat(s.trim()))
                .filter((n) => !isNaN(n) && n > 0)
            if (parsed.length > 0) return parsed.sort((a, b) => a - b)
        }
        if (formData.demography && formData.demography.length > 0) {
            const uniqueSI = new Set(
                formData.demography.map((r) => r.sumInsured)
            )
            const sorted = Array.from(uniqueSI).sort((a, b) => a - b)
            if (sorted.length > 0) return sorted
        }
        return []
    }, [(formData as Record<string, unknown>).PR_SI, formData.demography])

    // Initialize plans on mount with smart auto-edit
    useEffect(() => {
        if (hasInitialized.current) return
        const selectedConfig =
            storage.getData<Record<string, string>>('selectedConfig')
        const groupId =
            (formData.quotationgroupid as string) ||
            selectedConfig?.quotationgroupid ||
            ''
        if (groupId) {
            hasInitialized.current = true
            const store = useGHIStore.getState()

            if (store.planVariants.length > 0) {
                // Light refresh: plans already in store (back-navigation), just sync server data
                manager
                    .refreshPlanData(groupId)
                    .catch(() => {
                        /* refreshPlanData already logs internally */
                    })
                    .finally(() => setIsInitializing(false))
            } else {
                // Full initialization: first visit or browser refresh
                manager
                    .initializePlans(groupId)
                    .then(() => {
                        const latestStore = useGHIStore.getState()
                        if (
                            latestStore.planVariants.length > 0 &&
                            !latestStore.isEditingPlan
                        ) {
                            if (latestStore.planVariants.length === 1) {
                                const plan = latestStore.planVariants[0]
                                if (
                                    plan.status === GHI_PLAN_STATUS.DRAFT &&
                                    plan.enabledCoversCount === 0
                                ) {
                                    latestStore.setActivePlanId(
                                        plan.quotationid
                                    )
                                    latestStore.setIsEditingPlan(true)
                                }
                            }
                        }
                        setIsInitializing(false)
                    })
                    .catch(() => setIsInitializing(false))
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.quotationgroupid])

    // Unmount cleanup: save data if editing
    useEffect(() => {
        return () => {
            const store = useGHIStore.getState()
            if (store.isEditingPlan && store.activePlanId) {
                managerRef.current.handleExitEdit()
            }
        }
    }, [])

    const activePlan = manager.plans.find(
        (p) => p.quotationid === manager.activePlanId
    )

    // STP rules for the viewer sidebar
    const stpRulesViewPlan = stpRulesViewPlanId
        ? manager.plans.find((p) => p.quotationid === stpRulesViewPlanId)
        : null

    // View plan detail
    const viewPlan = viewPlanId
        ? manager.plans.find((p) => p.quotationid === viewPlanId)
        : null
    const formValues = formData as unknown as Record<string, string>
    const groupId =
        formValues.quotationgroupid ||
        storage.getData<Record<string, string>>('selectedConfig')
            ?.quotationgroupid ||
        ''

    // Total lives for group summary banner
    const totalLives = useMemo(() => {
        if (!formData.demography?.length) return 0
        return formData.demography.reduce(
            (sum, row) => sum + (row.countOfMembers || 0),
            0
        )
    }, [formData.demography])

    const handleStartRename = useCallback(
        (planId: string, currentName: string) => {
            setEditingName(planId)
            setNameValue(currentName)
        },
        []
    )

    const handleFinishRename = useCallback(() => {
        if (editingName && nameValue.trim()) {
            manager.handleRenamePlan(editingName, nameValue.trim())
        }
        setEditingName(null)
    }, [editingName, nameValue, manager])

    // Wrap handleEditPlan to reset editTab when entering edit view
    const handleEditPlanWithReset = useCallback(
        (planId: string) => {
            setEditTab(0)
            manager.handleEditPlan(planId)
        },
        [manager]
    )

    // ── Field change handler for DynamicSectionRenderer ──
    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            resolvedUpdateFormData({
                [keyword]: value,
            } as Partial<IGHIFormData>)
        },
        [resolvedUpdateFormData]
    )

    const handleDemographyChange = useCallback(
        (rows: IDemographyRow[]) => {
            resolvedUpdateFormData({ demography: rows })
        },
        [resolvedUpdateFormData]
    )

    // ── Member upload complete handler ──
    const handleMemberUploadComplete = useCallback(
        (members: TransformedMemberRecord[], demography?: IDemographyRow[]) => {
            const counts = computeMemberCounts(members)
            const updates: Partial<IGHIFormData> = {
                ...counts,
                _memberDataUploaded: true,
            } as Partial<IGHIFormData>

            if (demography?.length) {
                updates.demography = demography
            }

            resolvedUpdateFormData(updates)
            setIsMemberUploadOpen(false)
            toast.success(`Saved ${members.length} member records`)
        },
        [resolvedUpdateFormData]
    )

    // ── Member remove complete handler ──
    const handleMemberRemoveComplete = useCallback(() => {
        const clearCounts: Record<string, unknown> = {}
        for (const kw of MEMBER_COUNT_KEYWORDS) {
            clearCounts[kw] = ''
        }
        resolvedUpdateFormData({
            ...clearCounts,
            _memberDataUploaded: false,
        } as Partial<IGHIFormData>)
        setIsMemberUploadOpen(false)
        toast.success('Member data removed')
    }, [updateFormData])

    // ── Claims upload complete handler ──
    const handleClaimsUploadComplete = useCallback(
        (_claims: TransformedClaimsRecord[], summary: IClaimsUploadSummary) => {
            resolvedUpdateFormData({
                _claimsDataUploaded: true,
            } as Partial<IGHIFormData>)
            setIsClaimsUploadOpen(false)
            toast.success(`Saved ${summary.totalClaims} claims records`)
        },
        [resolvedUpdateFormData]
    )

    // ── Claims remove complete handler ──
    const handleClaimsRemoveComplete = useCallback(() => {
        resolvedUpdateFormData({
            _claimsDataUploaded: false,
        } as Partial<IGHIFormData>)
        setIsClaimsUploadOpen(false)
        toast.success('Claims data removed')
    }, [resolvedUpdateFormData])

    // Uploaded member count for badge display
    const uploadedMemberCount = useMemo(() => {
        if (!(formData as Record<string, unknown>)._memberDataUploaded) return 0
        const fv = formData as Record<string, unknown>
        return (
            (parseInt(String(fv.NO_EMPLOYEES || 0)) || 0) +
            (parseInt(String(fv.TOTAL_DEP || 0)) || 0)
        )
    }, [
        (formData as Record<string, unknown>)._memberDataUploaded,
        (formData as Record<string, unknown>).NO_EMPLOYEES,
        (formData as Record<string, unknown>).TOTAL_DEP,
    ])

    // FAMILYCONFIG fields to disable when member data has been uploaded
    const memberCountDisabledFields = useMemo(
        () =>
            (formData as Record<string, unknown>)._memberDataUploaded
                ? MEMBER_COUNT_KEYWORDS
                : undefined,
        [(formData as Record<string, unknown>)._memberDataUploaded]
    )

    // ── Internal tab navigation handlers ──

    const handleSaveCurrentTab = useCallback(async () => {
        if (!manager.activePlanId) return

        try {
            if (editTab < RISK_PAGE_TABS) {
                // Only save RISKPAGE when demography data exists (avoids partial attribute save)
                if (formData.demography && formData.demography.length > 0) {
                    await manager.savePlanRiskPage(manager.activePlanId)
                }
            } else {
                await manager.savePlanCoverage(manager.activePlanId)
            }
        } catch (error) {
            logger.warn('GHI', 'Failed to save tab data', error)
        }
    }, [manager, editTab, formData.demography])

    const handleNextTab = useCallback(async () => {
        await handleSaveCurrentTab()
        setEditTab((prev) => Math.min(prev + 1, TOTAL_EDIT_TABS - 1))
    }, [handleSaveCurrentTab])

    const handlePrevTab = useCallback(async () => {
        if (editTab > 0) {
            await handleSaveCurrentTab()
            setEditTab((prev) => prev - 1)
        } else {
            await manager.handleExitEdit()
        }
    }, [handleSaveCurrentTab, editTab, manager])

    const handleSaveAndContinueToReview = useCallback(async () => {
        await manager.handleExitEdit()
        onNavigateToReview?.()
    }, [manager, onNavigateToReview])

    const handleBackToPlansFromEdit = useCallback(async () => {
        await manager.handleExitEdit()
        setEditTab(0)
    }, [manager])

    const handleViewSTPRules = useCallback((planId: string) => {
        setStpRulesViewPlanId(planId)
    }, [])

    // ── Workflow actions handlers ──

    const handleSubmitAndShowActions = useCallback(
        async (planId: string) => {
            const response = await manager.handleSubmitPlan(planId)
            if (!response) return

            // Only open workflow modal if there are actions to take
            const hasWorkflowActions = response.workflowresponse?.some(
                (wf) => wf.allowedactions && wf.allowedactions.length > 0
            )
            if (!hasWorkflowActions) return

            const mapped: SubmitQuoteResponse = {
                quotationid: response.quotationid || planId,
                proposalid: response.proposalid || null,
                wfrequestid:
                    response.wfrequestid ||
                    response.workflowresponse?.[0]?.wfrequestid ||
                    0,
                wfstatus: response.wfstatus,
                allowedactionresponse: null,
                workflowresponse: response.workflowresponse?.map((wf) => ({
                    wfrequestid: wf.wfrequestid,
                    wfrequestmaster: wf.wfrequestmaster,
                    allowedactions: wf.allowedactions,
                })),
                stpevaluationresponse:
                    response.stpevaluationresponse as SubmitQuoteResponse['stpevaluationresponse'],
            }

            setSubmittedPlanId(planId)
            setSubmitResponse(mapped)
            setIsActionsModalOpen(true)
        },
        [manager]
    )

    const handleTakeAction = useCallback(
        (planId: string) => {
            const plan = manager.plans.find((p) => p.quotationid === planId)
            if (!plan || !plan.allowedActions?.length) return

            const mapped: SubmitQuoteResponse = {
                quotationid: planId,
                proposalid: null,
                wfrequestid: plan.wfrequestid || 0,
                wfstatus: plan.wfstatus,
                allowedactionresponse: null,
                workflowresponse: plan.wfrequestid
                    ? [
                          {
                              wfrequestid: plan.wfrequestid,
                              allowedactions: plan.allowedActions.map((a) => ({
                                  wfreqallowedactionid: 0,
                                  wfrequestflowid: 0,
                                  actioncode: a.actioncode,
                                  actionname: a.actionname,
                              })),
                          },
                      ]
                    : undefined,
            }

            setSubmittedPlanId(planId)
            setSubmitResponse(mapped)
            setIsActionsModalOpen(true)
        },
        [manager.plans]
    )

    const handleWorkflowActionSelect = useCallback(
        async (
            action: QuoteAction,
            wfRequestId?: number,
            comment?: string
        ): Promise<WorkflowFinalStatus> => {
            if (!submittedPlanId) return 'IN_PROGRESS'
            const status = await manager.handlePlanWorkflowAction(
                submittedPlanId,
                action,
                wfRequestId || 0,
                comment
            )
            if (status === 'COMPLETE' || status === 'REJECTED') {
                setIsActionsModalOpen(false)
                setSubmitResponse(null)
                setSubmittedPlanId(null)
            }
            return status
        },
        [submittedPlanId, manager]
    )

    // ── Refresh handler ──
    const handleRefresh = useCallback(async () => {
        if (!groupId) return
        setIsRefreshing(true)
        try {
            await manager.refreshPlanData(groupId)
        } catch (error) {
            logger.error('GHI', 'Failed to refresh plan data', error)
            toast.error(
                t('ghi.plans.refreshFailed', 'Failed to refresh plan data')
            )
        } finally {
            setIsRefreshing(false)
        }
    }, [groupId, manager, t])

    // Computed: does any plan have member data uploaded?
    const hasMemberData = !!(formData as Record<string, unknown>)
        ._memberDataUploaded

    // Computed: is claims data uploaded?
    const hasClaimsData = !!(formData as Record<string, unknown>)
        ._claimsDataUploaded

    // Computed: is any plan already finalized?
    const hasAnyFinalizedPlan = manager.plans.some(
        (p) => p.isFinalized || p.status === GHI_PLAN_STATUS.FINALIZED
    )

    // ── Finalize + auto-navigate to Payment ──
    const handleFinalizePlanAndNavigate = useCallback(
        async (planId: string) => {
            await manager.handleFinalizePlan(planId)
            // Check store: if plan is now FINALIZED, navigate directly to Payment
            const updatedPlan = useGHIStore
                .getState()
                .planVariants.find((p) => p.quotationid === planId)
            if (updatedPlan?.status === GHI_PLAN_STATUS.FINALIZED) {
                onNavigateToPayment?.()
            }
        },
        [manager, onNavigateToPayment]
    )

    const handleReferralComplete = useCallback(() => {
        setIsActionsModalOpen(false)
        setSubmitResponse(null)
        setSubmittedPlanId(null)
        if (groupId) {
            manager.refreshPlanData(groupId)
        }
    }, [groupId, manager])

    // ── Loading state ──
    if (isInitializing || manager.isLoading) {
        return <SectionLoader size="md" />
    }

    // ── Edit View ──
    if (manager.isEditing && activePlan) {
        const isLastTab = editTab >= TOTAL_EDIT_TABS - 1
        const isRiskPageTab = editTab < RISK_PAGE_TABS
        const coverageTabIndex = isRiskPageTab ? 0 : editTab - RISK_PAGE_TABS

        return (
            <div className="space-y-4">
                {/* Edit view header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleBackToPlansFromEdit}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('ghi.plans.backToPlans', 'Back to Plans')}
                        </button>

                        {/* Plan name (inline editable) */}
                        {editingName === activePlan.quotationid ? (
                            <input
                                type="text"
                                value={nameValue}
                                onChange={(e) => setNameValue(e.target.value)}
                                onBlur={handleFinishRename}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleFinishRename()
                                    if (e.key === 'Escape') setEditingName(null)
                                }}
                                autoFocus
                                className="text-lg font-semibold bg-transparent border-b-2 border-primary-500 outline-none text-gray-900 dark:text-gray-100 px-1"
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() =>
                                    handleStartRename(
                                        activePlan.quotationid,
                                        activePlan.planName
                                    )
                                }
                                className="text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                title={t(
                                    'ghi.plans.clickToRename',
                                    'Click to rename'
                                )}
                            >
                                {activePlan.planName}
                            </button>
                        )}

                        {/* Status badge */}
                        <span
                            className={clsx(
                                'inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                GHI_PLAN_STATUS_COLORS[activePlan.status] ||
                                    GHI_PLAN_STATUS_COLORS.DRAFT
                            )}
                        >
                            {GHI_PLAN_STATUS_LABELS[activePlan.status] ||
                                activePlan.status}
                        </span>

                        {/* Coverage count */}
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            {activePlan.enabledCoversCount}/{totalCoversCount}{' '}
                            {t('ghi.plans.covers', 'covers')}
                        </span>
                    </div>

                    {/* Save & Calculate button */}
                    {!readOnly && (
                        <button
                            type="button"
                            onClick={manager.handleSaveAndCalculate}
                            disabled={manager.isAnyOperationInProgress}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-medium text-sm transition-colors disabled:opacity-50"
                        >
                            {activePlan.isCalculating ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Calculator className="w-4 h-4" />
                            )}
                            {t(
                                'ghi.plans.saveAndCalculate',
                                'Save & Calculate Premium'
                            )}
                        </button>
                    )}
                </div>

                {/* Group reference in edit view */}
                {groupId && (
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 px-1">
                        <span className="flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" />
                            {t('ghi.groupDetail.group', 'Group')}:{' '}
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                                {groupId}
                            </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            {formValues.PROPOSERNAME ||
                                formValues.CLIENTNAME ||
                                '-'}
                        </span>
                    </div>
                )}

                {/* Edit tab bar */}
                <div className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-slate-700">
                    {EDIT_TAB_LABELS.map((label, index) => {
                        let displayLabel = label
                        if (index === 0)
                            displayLabel = t('ghi.plans.policyConfigTab', label)
                        else if (index === 1)
                            displayLabel = t('ghi.plans.demographyTab', label)
                        return (
                            <button
                                key={label}
                                type="button"
                                onClick={() => setEditTab(index)}
                                className={clsx(
                                    'px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors',
                                    editTab === index
                                        ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                )}
                            >
                                {displayLabel}
                            </button>
                        )
                    })}
                </div>

                {/* Tab content */}
                {editTab === 0 && (
                    <div className="space-y-4">
                        <Section
                            icon={<Settings className="w-5 h-5" />}
                            title={t(
                                'ghi.policySetup.policyConfig',
                                'Policy Configuration'
                            )}
                            subtitle={t(
                                'ghi.policySetup.policyConfigSub',
                                'Core policy settings for this plan'
                            )}
                            action={
                                groupId ? (
                                    <div className="flex items-center gap-2">
                                        {(formData as Record<string, unknown>)
                                            ._memberDataUploaded ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMemberDrawerMode('view')
                                                    setIsMemberUploadOpen(true)
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                                {t(
                                                    'ghi.memberUpload.viewMemberData',
                                                    'View Member Data'
                                                )}
                                                {uploadedMemberCount > 0 && (
                                                    <span className="ml-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200">
                                                        {uploadedMemberCount}
                                                    </span>
                                                )}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMemberDrawerMode(
                                                        'upload'
                                                    )
                                                    setIsMemberUploadOpen(true)
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                                            >
                                                <Upload className="w-3.5 h-3.5" />
                                                {t(
                                                    'ghi.memberUpload.uploadMemberData',
                                                    'Upload Member Data'
                                                )}
                                            </button>
                                        )}
                                        {hasClaimsData ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setClaimsDrawerMode('view')
                                                    setIsClaimsUploadOpen(true)
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                                            >
                                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                                {t(
                                                    'ghi.claimsUpload.viewClaimsData',
                                                    'View Claims Data'
                                                )}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setClaimsDrawerMode(
                                                        'upload'
                                                    )
                                                    setIsClaimsUploadOpen(true)
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors"
                                            >
                                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                                {t(
                                                    'ghi.claimsUpload.uploadClaimsData',
                                                    'Upload Claims Data'
                                                )}
                                            </button>
                                        )}
                                    </div>
                                ) : undefined
                            }
                        >
                            <DynamicSectionRenderer
                                sections={['POLICYCONFIG']}
                                values={
                                    formData as unknown as Record<
                                        string,
                                        string
                                    >
                                }
                                onChange={handleFieldChange}
                                columns={3}
                                errorFields={errorFields}
                                readOnly={readOnly}
                            />
                        </Section>

                        <Section
                            icon={<Users className="w-5 h-5" />}
                            title={t(
                                'ghi.policySetup.familyConfig',
                                'Family Structure'
                            )}
                            subtitle={t(
                                'ghi.policySetup.familyConfigSub',
                                'Family definition and member composition'
                            )}
                        >
                            <DynamicSectionRenderer
                                sections={['FAMILYCONFIG']}
                                values={
                                    formData as unknown as Record<
                                        string,
                                        string
                                    >
                                }
                                onChange={handleFieldChange}
                                columns={3}
                                errorFields={errorFields}
                                readOnly={readOnly}
                                disabledFields={memberCountDisabledFields}
                            />
                        </Section>

                        <Section
                            icon={<Shield className="w-5 h-5" />}
                            title={t(
                                'ghi.policySetup.siConfig',
                                'Sum Insured Configuration'
                            )}
                        >
                            <DynamicSectionRenderer
                                sections={['SICONFIG']}
                                values={
                                    formData as unknown as Record<
                                        string,
                                        string
                                    >
                                }
                                onChange={handleFieldChange}
                                columns={3}
                                errorFields={errorFields}
                                readOnly={readOnly}
                            />
                        </Section>
                    </div>
                )}

                {editTab === 1 && (
                    <Section
                        icon={<BarChart3 className="w-5 h-5" />}
                        title={t(
                            'ghi.policySetup.demography',
                            'Demography Details'
                        )}
                        action={
                            groupId ? (
                                (formData as Record<string, unknown>)
                                    ._memberDataUploaded ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMemberDrawerMode('view')
                                            setIsMemberUploadOpen(true)
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                                    >
                                        <Eye className="w-3.5 h-3.5" />
                                        {t(
                                            'ghi.memberUpload.viewMemberData',
                                            'View Member Data'
                                        )}
                                        {uploadedMemberCount > 0 && (
                                            <span className="ml-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200">
                                                {uploadedMemberCount}
                                            </span>
                                        )}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMemberDrawerMode('upload')
                                            setIsMemberUploadOpen(true)
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                                    >
                                        <Upload className="w-3.5 h-3.5" />
                                        {t(
                                            'ghi.memberUpload.smartUpload',
                                            'Smart Member Upload'
                                        )}
                                    </button>
                                )
                            ) : undefined
                        }
                    >
                        {!!(formData as Record<string, unknown>)
                            ._memberDataUploaded && (
                            <div className="flex items-center gap-2 px-3 py-2 mb-3 text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                                {t(
                                    'ghi.memberUpload.demographyLocked',
                                    'Demography auto-generated from member data. Re-upload to modify.'
                                )}
                            </div>
                        )}
                        {siLevels.length === 0 ? (
                            <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'ghi.policySetup.selectSI',
                                    'Please select Sum Insured values in Policy Config tab first.'
                                )}
                            </div>
                        ) : (
                            <DemographyTable
                                rows={formData.demography || []}
                                siLevels={siLevels}
                                onChange={handleDemographyChange}
                                readOnly={
                                    readOnly ||
                                    !!(formData as Record<string, unknown>)
                                        ._memberDataUploaded
                                }
                            />
                        )}
                    </Section>
                )}

                {editTab >= RISK_PAGE_TABS && (
                    <CoverageConfigStep
                        formData={formData}
                        updateFormData={updateFormData}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        activeSubStep={coverageTabIndex}
                        onSubStepChange={(subStep) =>
                            setEditTab(subStep + RISK_PAGE_TABS)
                        }
                    />
                )}

                {/* Premium result (inline after calculation) */}
                {activePlan.premiumData && (
                    <PlanPremiumResult
                        premium={activePlan.premiumData}
                        lastCalculatedAt={activePlan.lastCalculatedAt}
                        isDirty={activePlan.isDirty}
                        stpResult={activePlan.stpResult}
                        stpFailedRules={activePlan.stpFailedRules}
                        onViewSTPRules={() =>
                            handleViewSTPRules(activePlan.quotationid)
                        }
                    />
                )}

                {/* Internal tab navigation footer */}
                {!readOnly && (
                    <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={handleBackToPlansFromEdit}
                            className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('ghi.plans.backToPlans', 'Back to Plans')}
                        </button>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handlePrevTab}
                                className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                {t('ghi.plans.previousTab', 'Previous')}
                            </button>

                            {isLastTab ? (
                                <button
                                    type="button"
                                    onClick={handleSaveAndContinueToReview}
                                    disabled={manager.isAnyOperationInProgress}
                                    className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white transition-colors disabled:opacity-50"
                                >
                                    {t(
                                        'ghi.plans.saveAndContinue',
                                        'Save & Continue to Review'
                                    )}
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleNextTab}
                                    className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white transition-colors"
                                >
                                    {t('ghi.plans.nextTab', 'Next')}
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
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
                                (rule: IGHISTPRule, index: number) => (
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
                                    'ghi.plans.noSTPRules',
                                    'No failed STP rules.'
                                )}
                            </p>
                        )}
                    </div>
                </InformationSidebar>

                {/* Member Upload Drawer (Edit View) */}
                <MemberUploadDrawer
                    isOpen={isMemberUploadOpen}
                    onClose={() => setIsMemberUploadOpen(false)}
                    groupId={groupId}
                    mode={memberDrawerMode}
                    onSaveComplete={handleMemberUploadComplete}
                    onRemoveComplete={handleMemberRemoveComplete}
                    readOnly={readOnly}
                />

                {/* Claims Upload Drawer (Edit View) */}
                <ClaimsUploadDrawer
                    isOpen={isClaimsUploadOpen}
                    onClose={() => setIsClaimsUploadOpen(false)}
                    groupId={groupId}
                    mode={claimsDrawerMode}
                    onSaveComplete={handleClaimsUploadComplete}
                    onRemoveComplete={handleClaimsRemoveComplete}
                    readOnly={readOnly}
                />
            </div>
        )
    }

    // ── Grid View ──
    return (
        <div className="space-y-4">
            {/* Group summary banner */}
            {groupId && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 text-sm">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-500 dark:text-gray-400">
                            {t('ghi.groupDetail.group', 'Group')}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                            {groupId}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-500 dark:text-gray-400">
                            {t('ghi.groupDetail.proposer', 'Proposer')}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                            {formValues.PROPOSERNAME ||
                                formValues.CLIENTNAME ||
                                '-'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <Briefcase className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-500 dark:text-gray-400">
                            {t('ghi.groupDetail.businessType', 'Type')}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                            {formValues.TYPEOFBUSINESS || '-'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-500 dark:text-gray-400">
                            {t('ghi.groupDetail.lives', 'Lives')}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                            {totalLives || '-'}
                        </span>
                    </div>
                </div>
            )}

            {/* Grid header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <Layers className="w-5 h-5 text-primary-500" />
                        {t('ghi.plans.title', 'Plans')}
                        <span className="text-sm font-normal text-gray-400">
                            ({manager.plans.length})
                        </span>
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {t(
                            'ghi.plans.description',
                            'Create and configure plan options with different coverage combinations.'
                        )}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {/* Refresh workflow status */}
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        title={t(
                            'ghi.plans.refreshStatus',
                            'Refresh workflow status'
                        )}
                        className="inline-flex items-center gap-1.5 p-1.5 text-sm rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
                    >
                        <RefreshCw
                            className={clsx(
                                'w-4 h-4',
                                isRefreshing && 'animate-spin'
                            )}
                        />
                    </button>

                    {/* Upload / View Member Data */}
                    {groupId &&
                        ((formData as Record<string, unknown>)
                            ._memberDataUploaded ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setMemberDrawerMode('view')
                                    setIsMemberUploadOpen(true)
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                            >
                                <Eye className="w-4 h-4" />
                                {t(
                                    'ghi.memberUpload.viewMemberData',
                                    'View Member Data'
                                )}
                                {uploadedMemberCount > 0 && (
                                    <span className="ml-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200">
                                        {uploadedMemberCount}
                                    </span>
                                )}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setMemberDrawerMode('upload')
                                    setIsMemberUploadOpen(true)
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                            >
                                <Upload className="w-4 h-4" />
                                {t(
                                    'ghi.memberUpload.uploadMemberData',
                                    'Upload Member Data'
                                )}
                            </button>
                        ))}

                    {/* Upload / View Claims Data */}
                    {groupId &&
                        (hasClaimsData ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setClaimsDrawerMode('view')
                                    setIsClaimsUploadOpen(true)
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                            >
                                <FileSpreadsheet className="w-4 h-4" />
                                {t(
                                    'ghi.claimsUpload.viewClaimsData',
                                    'View Claims Data'
                                )}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setClaimsDrawerMode('upload')
                                    setIsClaimsUploadOpen(true)
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors"
                            >
                                <FileSpreadsheet className="w-4 h-4" />
                                {t(
                                    'ghi.claimsUpload.uploadClaimsData',
                                    'Upload Claims Data'
                                )}
                            </button>
                        ))}

                    {/* Calculate All */}
                    {manager.plans.length > 1 && !readOnly && (
                        <button
                            type="button"
                            onClick={manager.handleCalculateAll}
                            disabled={manager.isAnyOperationInProgress}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600 disabled:opacity-50 transition-colors"
                        >
                            <Calculator className="w-4 h-4" />
                            {t('ghi.plans.calculateAll', 'Calculate All')}
                        </button>
                    )}

                    {/* Add Plan */}
                    {manager.plans.length < GHI_PLAN_LIMITS.MAX_PLANS &&
                        !readOnly && (
                            <button
                                type="button"
                                onClick={manager.handleAddPlan}
                                disabled={manager.isAnyOperationInProgress}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white disabled:opacity-50 transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                {t('ghi.plans.addPlan', 'Add Plan')}
                            </button>
                        )}
                </div>
            </div>

            {/* Plan cards grid */}
            {manager.plans.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {manager.plans.map((plan) => (
                        <PlanCard
                            key={plan.quotationid}
                            plan={plan}
                            isSelected={manager.selectedForComparison.includes(
                                plan.quotationid
                            )}
                            totalCoversCount={totalCoversCount}
                            isAnyOperationInProgress={
                                manager.isAnyOperationInProgress
                            }
                            onView={setViewPlanId}
                            onEdit={handleEditPlanWithReset}
                            onCalculate={manager.handleCalculatePlan}
                            onClone={manager.handleClonePlan}
                            onDelete={manager.handleDeletePlan}
                            onToggleComparison={manager.toggleComparison}
                            onSubmit={handleSubmitAndShowActions}
                            onTakeAction={handleTakeAction}
                            onProceed={manager.handleProceedPlan}
                            onValidateMembers={manager.handleValidateMembers}
                            onFinalize={handleFinalizePlanAndNavigate}
                            onViewValidationResults={setValidationResultsPlanId}
                            onViewSTPRules={handleViewSTPRules}
                            onRename={handleStartRename}
                            editingName={editingName}
                            nameValue={nameValue}
                            onNameValueChange={setNameValue}
                            onFinishRename={handleFinishRename}
                            readOnly={readOnly}
                            hasMemberData={hasMemberData}
                            hasAnyFinalizedPlan={hasAnyFinalizedPlan}
                        />
                    ))}

                    {/* Add plan card (placeholder) */}
                    {manager.plans.length < GHI_PLAN_LIMITS.MAX_PLANS &&
                        !readOnly && (
                            <button
                                type="button"
                                onClick={manager.handleAddPlan}
                                disabled={manager.isAnyOperationInProgress}
                                className={clsx(
                                    'flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8',
                                    'border-gray-200 dark:border-slate-700',
                                    'text-gray-400 dark:text-gray-500',
                                    'hover:border-primary-300 dark:hover:border-primary-600',
                                    'hover:text-primary-500 dark:hover:text-primary-400',
                                    'transition-colors disabled:opacity-50 min-h-[200px]'
                                )}
                            >
                                <Plus className="w-8 h-8 mb-2" />
                                <span className="text-sm font-medium">
                                    {t('ghi.plans.addNewPlan', 'Add New Plan')}
                                </span>
                                <span className="text-xs mt-1 opacity-70">
                                    {t(
                                        'ghi.plans.addNewPlanSubtitle',
                                        'Compare different coverage options'
                                    )}
                                </span>
                            </button>
                        )}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Layers className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t(
                            'ghi.plans.noPlans',
                            'No plans created yet. Click "Add Plan" to get started.'
                        )}
                    </p>
                </div>
            )}

            {/* Compare button (floating) */}
            {manager.canCompare && (
                <div className="sticky bottom-4 flex justify-center">
                    <button
                        type="button"
                        onClick={() =>
                            useGHIStore.getState().setComparisonOpen(true)
                        }
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-medium text-sm shadow-lg transition-colors"
                    >
                        {t('ghi.plans.compareSelected', 'Compare Selected')}
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-xs">
                            {manager.selectedForComparison.length}
                        </span>
                    </button>
                </div>
            )}

            {/* Comparison drawer */}
            <PlanComparisonDrawer />

            {/* STP Rules Viewer Sidebar (Grid View) */}
            <InformationSidebar
                isOpen={!!stpRulesViewPlanId}
                onClose={() => setStpRulesViewPlanId(null)}
                title={`STP Rules - ${stpRulesViewPlan?.planName || ''}`}
            >
                <div className="p-4 space-y-3">
                    {stpRulesViewPlan?.stpFailedRules &&
                    stpRulesViewPlan.stpFailedRules.length > 0 ? (
                        stpRulesViewPlan.stpFailedRules.map(
                            (rule: IGHISTPRule, index: number) => (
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
                            {t('ghi.plans.noSTPRules', 'No failed STP rules.')}
                        </p>
                    )}
                </div>
            </InformationSidebar>

            {/* View Plan Detail Sidebar */}
            <InformationSidebar
                isOpen={!!viewPlanId}
                onClose={() => setViewPlanId(null)}
                title={viewPlan?.planName || ''}
                subtitle={viewPlanId || ''}
                size="xl"
            >
                {viewPlanId && groupId && (
                    <PlanDetailPanel
                        groupId={groupId}
                        quotationId={viewPlanId}
                        planName={viewPlan?.planName || ''}
                        onClose={() => setViewPlanId(null)}
                        planVariant={viewPlan || undefined}
                        coverageMap={manager.coverageMap}
                    />
                )}
            </InformationSidebar>

            {/* Workflow Actions Modal */}
            <QuoteActionsModal
                isOpen={isActionsModalOpen}
                onClose={() => {
                    setIsActionsModalOpen(false)
                    setSubmitResponse(null)
                    setSubmittedPlanId(null)
                }}
                onActionSelect={handleWorkflowActionSelect}
                submitQuoteResponse={submitResponse || undefined}
                onReferralComplete={handleReferralComplete}
            />

            {/* Member Validation Results Sidebar */}
            <MemberValidationSidebar
                planId={validationResultsPlanId}
                plans={manager.plans}
                onClose={() => setValidationResultsPlanId(null)}
            />

            {/* Member Upload Drawer */}
            <MemberUploadDrawer
                isOpen={isMemberUploadOpen}
                onClose={() => setIsMemberUploadOpen(false)}
                groupId={groupId}
                mode={memberDrawerMode}
                onSaveComplete={handleMemberUploadComplete}
                onRemoveComplete={handleMemberRemoveComplete}
                readOnly={readOnly}
            />

            {/* Claims Upload Drawer */}
            <ClaimsUploadDrawer
                isOpen={isClaimsUploadOpen}
                onClose={() => setIsClaimsUploadOpen(false)}
                groupId={groupId}
                mode={claimsDrawerMode}
                onSaveComplete={handleClaimsUploadComplete}
                onRemoveComplete={handleClaimsRemoveComplete}
                readOnly={readOnly}
            />
        </div>
    )
}
