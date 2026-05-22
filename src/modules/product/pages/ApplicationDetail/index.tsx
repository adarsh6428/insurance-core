/**
 * ApplicationDetail - Quote/Application Detail View
 * Design: Refined corporate luxury fintech aesthetic
 * Features: Glassmorphism, subtle animations, premium typography
 */
import React, { useMemo } from 'react'
import { clsx } from 'clsx'
import {
    ArrowLeft,
    ArrowRight,
    FileText,
    Clock,
    CheckCircle,
    AlertTriangle,
    MessageSquare,
    Upload,
    SlidersHorizontal,
    Shield,
    MessageCircle,
    Eye,
    Pencil,
    Loader2,
    RefreshCw,
    Building2,
    User,
    Calendar,
    Layers,
    Sparkles,
    Users,
    Search,
    Car,
    BrainCircuit,
} from 'lucide-react'

import { useAuthStore } from '@/store/authStore'
import CommentSection from '@/components/CommentSection'
import { DocumentsPanel } from '@/components/Documents'
import { DynamicSectionDisplay } from '@/components/DynamicSectionDisplay'
import {
    getAllSections,
    getSectionFields,
    getChildFields,
    isYesNoField,
} from '@/services/productConfig/fieldUtils'
import type {
    ProductConfig,
    ProductKeyword,
} from '@/services/productConfig/types'
import { ActionResultModal } from '@/components/ui/ActionResultModal'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { formatCurrency } from '@/constants/currency'
import {
    getActionButtonVariant,
    getActionIcon,
} from '@/constants/workflowActions'
import {
    ApplicationDetails,
    ProposerDetailsSection,
    RiskLocationsSection,
} from '@/modules/product/components/ApplicationDetails'
import { ApplicationTimeline } from '@/modules/product/components/ApplicationTimeline'
import { StpRules } from '@/modules/product/components/StpRules'
import { TermsAndConditions } from '@/modules/product/components/TermsAndConditions'
import { PremiumBreakdown } from '@/pages/NewBusiness/Shared/components/PremiumBreakdown'
import { useMasterKeyword } from '@/hooks/queries/useMasterKeywords'

import { DEMO_TIMELINE } from './constants'
import { DetailSkeleton } from './DetailSkeleton'
import { InfoItem } from './InfoItem'
import { PremiumAdjustmentModal } from './PremiumAdjustmentModal'
import { QuickStat } from './QuickStat'
import { SectionCard } from './SectionCard'
import { UWDecisionSupport } from './UWDecisionSupport'
import { useApplicationDetail } from './useApplicationDetail'

// ─── Motor LOB: Vehicle + Policy + Active Coverages ──────────────────────────

type CoverageMapEntry = { coveragecode: string; coveragename: string }

const MotorDetails: React.FC<{
    inputData: Record<string, unknown>
    coverageMap: CoverageMapEntry[] | undefined
    t: (key: string, fallback: string) => string
}> = ({ inputData, coverageMap, t }) => {
    const coverageNameMap = useMemo(
        () =>
            new Map(
                coverageMap?.map((c) => [c.coveragecode, c.coveragename]) ?? []
            ),
        [coverageMap]
    )

    const activeCoverages = useMemo(() => {
        const list =
            (inputData.COVERAGE_LIST as Array<{
                COVERAGEFLAGKEY: string
                COVERAGEFLAGVALUE: string
            }>) ?? []
        return list
            .filter((c) => c.COVERAGEFLAGVALUE === 'Y')
            .map((c) => ({
                code: c.COVERAGEFLAGKEY.replace('_FLAG', ''),
                name:
                    coverageNameMap.get(
                        c.COVERAGEFLAGKEY.replace('_FLAG', '')
                    ) || c.COVERAGEFLAGKEY.replace('_FLAG', ''),
            }))
    }, [inputData.COVERAGE_LIST, coverageNameMap])

    return (
        <div className="space-y-4">
            <SectionCard
                icon={<Car className="w-5 h-5" />}
                title={t('moto.vehicleDetails', 'Vehicle Details')}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <InfoItem
                        label="Registration No"
                        value={String(inputData.REGISTRATIONNO ?? '')}
                    />
                    <InfoItem
                        label="Vehicle Class"
                        value={String(inputData.DISPLAY_VEHICLECLASS ?? '')}
                    />
                    <InfoItem
                        label="Fuel Type"
                        value={String(inputData.DISPLAY_FUELTYPE ?? '')}
                    />
                    <InfoItem
                        label="Body Style"
                        value={String(inputData.DISPLAY_BODYSTYLE ?? '')}
                    />
                    <InfoItem
                        label="Mfg. Year"
                        value={String(inputData.MANUFACTUREYEAR ?? '')}
                    />
                    <InfoItem
                        label="Engine (cc)"
                        value={String(inputData.ENGINECAPACITY ?? '')}
                    />
                    <InfoItem
                        label="Seats"
                        value={String(inputData.SEATINGCAPACITY ?? '')}
                    />
                    <InfoItem
                        label="IDV"
                        value={
                            inputData.IDVVALUE
                                ? formatCurrency(Number(inputData.IDVVALUE))
                                : ''
                        }
                    />
                </div>
            </SectionCard>

            <SectionCard
                icon={<FileText className="w-5 h-5" />}
                title={t('moto.policyDetails', 'Policy Details')}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <InfoItem
                        label="Policy Type"
                        value={String(inputData.DISPLAY_POLICYTYPE ?? '')}
                    />
                    <InfoItem
                        label="Business Type"
                        value={String(inputData.DISPLAY_TYPEOFBUSINESS ?? '')}
                    />
                    <InfoItem
                        label="Tenure"
                        value={String(inputData.DISPLAY_PR_PT ?? '')}
                    />
                    <InfoItem
                        label="Start Date"
                        value={String(inputData.POLICYSTARTDATE ?? '')}
                    />
                    <InfoItem
                        label="End Date"
                        value={String(inputData.POLICYENDDATE ?? '')}
                    />
                    <InfoItem
                        label="Zone"
                        value={String(inputData.DISPLAY_ZONE ?? '')}
                    />
                    <InfoItem
                        label="Plan"
                        value={String(inputData.SUGGESTIONCODE ?? '')}
                    />
                </div>
            </SectionCard>

            {activeCoverages.length > 0 && (
                <SectionCard
                    icon={<Shield className="w-5 h-5" />}
                    title={t('moto.activeCoverages', 'Active Coverages')}
                >
                    <div className="flex flex-wrap gap-2">
                        {activeCoverages.map((c) => (
                            <Badge key={c.code} variant="secondary">
                                {c.name}
                            </Badge>
                        ))}
                    </div>
                </SectionCard>
            )}
        </div>
    )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SECTION_TITLES: Record<string, string> = {
    COVERAGETYPESECTION: 'Coverage Type',
    PRODUCTINPUTSECTION: 'Policy Details',
    COVERAGESECTION: 'Coverage & Add-ons',
    INSUREDSECTION: 'Insured Members',
}

/** Get display title for a section key */
function formatSectionTitle(sectionKey: string): string {
    return (
        SECTION_TITLES[sectionKey] ||
        sectionKey
            .replace(/SECTION$/i, '')
            .replace(/_/g, ' ')
            .split(' ')
            .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
            .join(' ')
    )
}

// ─── Health LOB: Insured Members Table ────────────────────────────────────────

interface InsuredRecord {
    INSUREDAGE?: number | string
    INSUREDDOB?: string
    INSUREDGENDER?: string
    INSUREDCATEGORY?: string
    INSUREDRELATIONSHIP?: string
    DISPLAY_INSUREDGENDER?: string
    DISPLAY_INSUREDCATEGORY?: string
    DISPLAY_INSUREDRELATIONSHIP?: string
    [key: string]: unknown
}

const HealthInsuredMembers: React.FC<{
    inputData: Record<string, unknown>
    t: (key: string, fallback: string) => string
}> = ({ inputData, t }) => {
    // INSUREDDETAILS comes from the repeater in inputstring
    const insuredDetails = (inputData.INSUREDDETAILS ||
        (inputData.repeaters as Record<string, unknown>)?.INSUREDDETAILS ||
        []) as InsuredRecord[]

    if (!insuredDetails.length) return null

    // Coverage type (Individual/Family/Floater) — shown as badge instead of dedicated section
    const coverageType =
        (inputData.DISPLAY_COVERAGETYPE as string) ||
        (inputData.COVERAGETYPE as string) ||
        ''

    const columns = [
        {
            key: 'relationship',
            label: t('applicationDetail.relationship', 'Relationship'),
            getValue: (m: InsuredRecord) =>
                m.DISPLAY_INSUREDRELATIONSHIP || m.INSUREDRELATIONSHIP,
            bold: true,
        },
        {
            key: 'category',
            label: t('applicationDetail.category', 'Category'),
            getValue: (m: InsuredRecord) =>
                m.DISPLAY_INSUREDCATEGORY || m.INSUREDCATEGORY,
        },
        {
            key: 'gender',
            label: t('applicationDetail.gender', 'Gender'),
            getValue: (m: InsuredRecord) =>
                m.DISPLAY_INSUREDGENDER || m.INSUREDGENDER,
        },
        {
            key: 'age',
            label: t('applicationDetail.age', 'Age'),
            getValue: (m: InsuredRecord) => m.INSUREDAGE,
        },
        {
            key: 'dob',
            label: t('applicationDetail.dob', 'DOB'),
            getValue: (m: InsuredRecord) => m.INSUREDDOB,
        },
    ]

    return (
        <SectionCard
            icon={<Users className="w-5 h-5" />}
            title={t('applicationDetail.insuredMembers', 'Insured Members')}
            subtitle={
                <span className="flex items-center gap-2 flex-wrap">
                    <span>
                        {insuredDetails.length}{' '}
                        {insuredDetails.length > 1
                            ? t(
                                  'applicationDetail.membersCovered',
                                  'members covered'
                              )
                            : t(
                                  'applicationDetail.memberCovered',
                                  'member covered'
                              )}
                    </span>
                    {coverageType && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 border border-primary-200/50 dark:border-primary-700/40">
                            {coverageType}
                        </span>
                    )}
                </span>
            }
        >
            {/* Desktop: table view */}
            <div className="hidden sm:block overflow-x-auto -mx-1">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                            <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                #
                            </th>
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide"
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {insuredDetails.map((member, idx) => (
                            <tr
                                key={idx}
                                className={clsx(
                                    'border-b border-slate-100 dark:border-slate-800 last:border-0',
                                    'transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-700/20'
                                )}
                            >
                                <td className="py-2.5 px-3 text-slate-400 dark:text-slate-500 tabular-nums">
                                    {idx + 1}
                                </td>
                                {columns.map((col) => (
                                    <td
                                        key={col.key}
                                        className={clsx(
                                            'py-2.5 px-3',
                                            col.bold
                                                ? 'font-medium text-slate-700 dark:text-slate-200'
                                                : 'text-slate-600 dark:text-slate-300'
                                        )}
                                    >
                                        {col.getValue(member) || '-'}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile: card view */}
            <div className="sm:hidden space-y-3">
                {insuredDetails.map((member, idx) => (
                    <div
                        key={idx}
                        className={clsx(
                            'rounded-lg border p-3.5',
                            'border-slate-200 dark:border-slate-700',
                            'bg-slate-50/50 dark:bg-slate-800/30'
                        )}
                    >
                        <div className="flex items-center gap-2 mb-2.5">
                            <span className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-semibold flex items-center justify-center">
                                {idx + 1}
                            </span>
                            <span className="font-semibold text-sm text-slate-700 dark:text-slate-200">
                                {columns[0].getValue(member) || '-'}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            {columns.slice(1).map((col) => (
                                <div key={col.key}>
                                    <span className="text-slate-400 dark:text-slate-500 uppercase tracking-wider text-[10px] font-medium">
                                        {col.label}
                                    </span>
                                    <p className="text-slate-700 dark:text-slate-200 font-medium mt-0.5">
                                        {col.getValue(member) || '-'}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </SectionCard>
    )
}

// ─── Health LOB: Taken Coverage Cards ────────────────────────────────────────

/** Format a keyword value for display (currency, number, or raw string) */
function formatCoverageValue(
    field: ProductKeyword,
    value: unknown,
    inputData: Record<string, unknown>
): string {
    if (value === null || value === undefined || value === '') return '-'

    // Try DISPLAY_ prefixed value for list/select fields
    const displayVal = inputData[`DISPLAY_${field.keyword}`]
    if (displayVal) return String(displayVal)

    // Y/N → Yes/No
    if (value === 'Y' || value === 'YES') return 'Yes'
    if (value === 'N' || value === 'NO') return 'No'

    // Currency/SI fields
    if (
        field.keyword.endsWith('_SI') ||
        field.keyword.includes('_CVRAMT') ||
        field.keyword.includes('AMOUNT') ||
        field.keywordtype === 'Currency'
    ) {
        const num = Number(value)
        if (!isNaN(num)) {
            return new Intl.NumberFormat('en-IN', {
                style: 'currency',
                currency: 'INR',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
            }).format(num)
        }
    }

    // Number fields
    if (field.keywordtype === 'Number' || field.keywordtype === 'Integer') {
        const num = Number(value)
        if (!isNaN(num)) return new Intl.NumberFormat('en-IN').format(num)
    }

    return String(value)
}

const HealthCoverageCards: React.FC<{
    productConfig: ProductConfig
    inputData: Record<string, unknown>
    t: (key: string, fallback: string) => string
}> = ({ productConfig, inputData, t }) => {
    // Get coverage toggle fields and their children
    const takenCoverages = useMemo(() => {
        const allFields = getSectionFields(productConfig, 'COVERAGESECTION', {
            excludeParentedFields: false,
        })
        const rootFields = allFields.filter((f) => !f.parentkeyword)

        const items: {
            field: ProductKeyword
            children: ProductKeyword[]
        }[] = []

        for (const f of rootFields) {
            // Only process yesno toggle fields
            if (!isYesNoField(f)) continue

            // Skip untaken coverages
            const val = inputData[f.keyword]
            if (
                val !== 'Y' &&
                val !== 'YES' &&
                val !== true &&
                val !== 'y' &&
                val !== 'yes'
            )
                continue

            const children = getChildFields(productConfig, f.keyword).filter(
                (c) => {
                    const v = inputData[c.keyword]
                    return v !== null && v !== undefined && v !== ''
                }
            )

            items.push({ field: f, children })
        }

        return items
    }, [productConfig, inputData])

    if (takenCoverages.length === 0) return null

    // Split: coverages with details vs simple toggles
    const withDetails = takenCoverages.filter((c) => c.children.length > 0)
    const simpleToggles = takenCoverages.filter((c) => c.children.length === 0)

    return (
        <SectionCard
            icon={<Shield className="w-5 h-5" />}
            title={t(
                'applicationDetail.coveragesAddons',
                'Coverages & Add-ons'
            )}
            subtitle={`${takenCoverages.length} ${takenCoverages.length === 1 ? t('applicationDetail.coverageSelected', 'coverage selected') : t('applicationDetail.coveragesSelected', 'coverages selected')}`}
        >
            <div className="space-y-4">
                {/* Detailed coverage cards — only for coverages with child inputs */}
                {withDetails.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {withDetails.map(({ field, children }) => (
                            <div
                                key={field.keyword}
                                className={clsx(
                                    'rounded-xl border p-4',
                                    'border-emerald-200/60 dark:border-emerald-800/30',
                                    'bg-emerald-50/30 dark:bg-emerald-900/10'
                                )}
                            >
                                <div className="flex items-center gap-2 mb-3">
                                    <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                                    <h5 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                        {field.keywordcaption}
                                    </h5>
                                </div>
                                <div className="space-y-2">
                                    {children.map((child) => (
                                        <div
                                            key={child.keyword}
                                            className="flex items-baseline justify-between gap-3 text-xs"
                                        >
                                            <span className="text-slate-500 dark:text-slate-400 min-w-0">
                                                {child.keywordcaption}
                                            </span>
                                            <span className="font-semibold text-slate-700 dark:text-slate-200 text-right shrink-0 tabular-nums">
                                                {formatCoverageValue(
                                                    child,
                                                    inputData[child.keyword],
                                                    inputData
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Simple toggle coverages — compact chips */}
                {simpleToggles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {simpleToggles.map(({ field }) => (
                            <span
                                key={field.keyword}
                                className={clsx(
                                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium',
                                    'bg-emerald-50 text-emerald-700 border border-emerald-200/60',
                                    'dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-700/40'
                                )}
                            >
                                <CheckCircle className="w-3 h-3" />
                                {field.keywordcaption}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </SectionCard>
    )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const ApplicationDetail: React.FC = () => {
    const {
        navigate,
        goBack,
        quotationId,
        isViewMode,
        isReviewMode,
        isOwnerContext,
        quotationData,
        productName,
        productConfig,
        lobDisplay,
        subLobDisplay,
        stpRulesList,
        stpInspectionList,
        premiumData,
        proposerForDetails,
        locationsForDetails,
        userWorkflow,
        isDecrypting,
        isLoading,
        isError,
        error,
        isFetching,
        refetch,
        activeTab,
        setActiveTab,
        isCommentSidebarOpen,
        setIsCommentSidebarOpen,
        showLoadingModal,
        adjustmentMode,
        setAdjustmentMode,
        loadingType,
        setLoadingType,
        loadingValue,
        setLoadingValue,
        loadingReason,
        setLoadingReason,
        isExecutingAction,
        executingActionCode,
        isSubmittingAdjustment,
        showActionResult,
        actionResultType,
        canAddLoading,
        canContinueQuote,
        handleWorkflowAction,
        handleActionResultClose,
        handleOpenLoadingModal,
        handleCloseLoadingModal,
        handleAddLoading,
        handleViewQuote,
        adjustmentTypeOptions,
        t,
    } = useApplicationDetail()

    const { user } = useAuthStore()
    const isDemoUser = !!user?.isDemoUser

    const { data: wfStatusOptions = [] } = useMasterKeyword(
        'WORKFLOWFINALSTATUS'
    )

    // Show loading while decrypting URL
    if (isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <DetailSkeleton />
            </div>
        )
    }

    // Handle invalid URL parameter (only after decryption completes)
    if (!quotationId) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className={clsx(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            'bg-white dark:bg-slate-800',
                            'border border-slate-200 dark:border-slate-700',
                            'text-slate-600 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-200'
                        )}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t(
                            'applicationDetail.invalidUrl',
                            'Invalid Application URL'
                        )}
                    </h1>
                </div>

                <div
                    className={clsx(
                        'relative overflow-hidden rounded-2xl p-12 text-center',
                        'bg-linear-to-br from-amber-50 via-white to-slate-50',
                        'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                        'border border-amber-200/60 dark:border-amber-800/40'
                    )}
                >
                    <div className="relative">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
                            <AlertTriangle className="w-10 h-10 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-amber-900 dark:text-amber-100 mb-2">
                            {t(
                                'applicationDetail.invalidUrlTitle',
                                'Invalid or Expired Link'
                            )}
                        </h3>
                        <p className="text-amber-600 dark:text-amber-400 text-sm mb-6 max-w-md mx-auto">
                            {t(
                                'applicationDetail.invalidUrlMessage',
                                'The application link is invalid or has expired. Please navigate from the applications list.'
                            )}
                        </p>
                        <Button
                            onClick={() => navigate('/product/applications')}
                            icon={<ArrowLeft className="w-4 h-4" />}
                        >
                            {t(
                                'applicationDetail.goToApplications',
                                'Go to Applications'
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    // Get button icon element for action code
    const getActionButtonIcon = (actionCode: string) => {
        const IconComponent = getActionIcon(actionCode)
        return <IconComponent className="w-4 h-4" />
    }

    const tabs = [
        {
            id: 'details',
            label: t('applicationDetail.tabs.details', 'Details'),
            icon: <FileText className="w-4 h-4" />,
        },
        {
            id: 'stp',
            label: t('applicationDetail.tabs.stpRules', 'STP Rules'),
            icon: <AlertTriangle className="w-4 h-4" />,
            badge: stpRulesList?.length,
        },
        ...(quotationData?.lob === 'MOTO'
            ? [
                  {
                      id: 'inspection',
                      label: t(
                          'applicationDetail.tabs.inspection',
                          'Inspection'
                      ),
                      icon: <Search className="w-4 h-4" />,
                      badge: stpInspectionList.length || undefined,
                  },
              ]
            : []),
        {
            id: 'documents',
            label: t('applicationDetail.tabs.documents', 'Documents'),
            icon: <Upload className="w-4 h-4" />,
        },
        {
            id: 'timeline',
            label: t('applicationDetail.tabs.timeline', 'Timeline'),
            icon: <Clock className="w-4 h-4" />,
        },
        {
            id: 'terms',
            label: t('applicationDetail.tabs.terms', 'T&C'),
            icon: <Shield className="w-4 h-4" />,
        },
        // TODO: Enable when UW Decision Support is ready for demo
        // ...(isDemoUser
        //     ? [
        //           {
        //               id: 'uwAssist',
        //               label: t(
        //                   'applicationDetail.tabs.uwAssist',
        //                   'AI UW Assist'
        //               ),
        //               icon: <BrainCircuit className="w-4 h-4" />,
        //           },
        //       ]
        //     : []),
    ]

    // Loading state
    if (isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <DetailSkeleton />
            </div>
        )
    }

    // Error state
    if (isError) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className={clsx(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            'bg-white dark:bg-slate-800',
                            'border border-slate-200 dark:border-slate-700',
                            'text-slate-600 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-200'
                        )}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('common.error', 'Error')}
                    </h1>
                </div>

                <div
                    className={clsx(
                        'relative overflow-hidden rounded-2xl p-12 text-center',
                        'bg-linear-to-br from-rose-50 via-white to-slate-50',
                        'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                        'border border-rose-200/60 dark:border-rose-800/40'
                    )}
                >
                    <div className="absolute inset-0 opacity-5 pointer-events-none">
                        <div
                            className="absolute inset-0"
                            style={{
                                backgroundImage:
                                    'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                                backgroundSize: '24px 24px',
                            }}
                        />
                    </div>

                    <div className="relative">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-500/30">
                            <AlertTriangle className="w-10 h-10 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-rose-900 dark:text-rose-100 mb-2">
                            {t(
                                'applicationDetail.loadError',
                                'Failed to load application details'
                            )}
                        </h3>
                        <p className="text-rose-600 dark:text-rose-400 text-sm mb-6 max-w-md mx-auto">
                            {error?.message ||
                                t('common.tryAgain', 'Please try again')}
                        </p>
                        <Button
                            onClick={() => refetch()}
                            icon={<RefreshCw className="w-4 h-4" />}
                        >
                            {t('common.retry', 'Retry')}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    if (!quotationData) return null

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            {/* Premium Header */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-2xl',
                    'bg-linear-to-br from-white via-slate-50/50 to-white',
                    'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                    'border border-slate-200/60 dark:border-slate-700/60',
                    'shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]'
                )}
            >
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
                <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none">
                    <div
                        className="absolute inset-0"
                        style={{
                            backgroundImage:
                                'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                            backgroundSize: '32px 32px',
                        }}
                    />
                </div>
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400-10 to-transparent rounded-full blur-2xl pointer-events-none" />

                <div className="relative p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                        <div className="flex items-start gap-4">
                            <button
                                onClick={goBack}
                                className={clsx(
                                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                                    'bg-white dark:bg-slate-700',
                                    'border border-slate-200 dark:border-slate-600',
                                    'text-slate-600 dark:text-slate-300',
                                    'hover:bg-slate-50 dark:hover:bg-slate-600',
                                    'hover:border-slate-300 dark:hover:border-slate-500',
                                    'shadow-xs hover:shadow-md',
                                    'transition-all duration-200'
                                )}
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>

                            <div className="min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {quotationData.quotationid}
                                    </h1>
                                    <StatusBadge
                                        status={
                                            quotationData.status?.toUpperCase() ||
                                            'DRAFT'
                                        }
                                    />
                                    <div
                                        className={clsx(
                                            'flex items-center gap-2 text-primary-600 dark:text-primary-400 transition-opacity duration-200',
                                            isFetching
                                                ? 'opacity-100'
                                                : 'opacity-0 pointer-events-none'
                                        )}
                                    >
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span className="text-xs font-medium">
                                            {t(
                                                'common.refreshing',
                                                'Refreshing...'
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                        <User className="w-4 h-4" />
                                        <span className="text-sm font-medium">
                                            {quotationData.proposer?.name ?? ''}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Layers className="w-4 h-4" />
                                        <span className="text-sm">
                                            {productName}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <Badge variant="default" size="sm">
                                        {lobDisplay} - {subLobDisplay}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3">
                            {/* Top row: Utility actions */}
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<MessageSquare className="w-4 h-4" />}
                                    onClick={() =>
                                        setIsCommentSidebarOpen(true)
                                    }
                                >
                                    {isViewMode
                                        ? t(
                                              'applicationDetail.viewComments',
                                              'View Comments'
                                          )
                                        : t(
                                              'applicationDetail.addComment',
                                              'Add Comment'
                                          )}
                                </Button>

                                {/* View Quote - for owner or UW to view read-only (not in edit/review mode) */}
                                {(isOwnerContext ||
                                    (canAddLoading && !isReviewMode)) &&
                                    !canContinueQuote && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            icon={<Eye className="w-4 h-4" />}
                                            onClick={() =>
                                                handleViewQuote('view')
                                            }
                                        >
                                            {t(
                                                'applicationDetail.viewQuote',
                                                'View Quote'
                                            )}
                                        </Button>
                                    )}

                                {/* Edit Quote - UW only in review mode */}
                                {canAddLoading && isReviewMode && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        icon={<Pencil className="w-4 h-4" />}
                                        onClick={() => handleViewQuote('edit')}
                                    >
                                        {t(
                                            'applicationDetail.editQuote',
                                            'Edit Quote'
                                        )}
                                    </Button>
                                )}

                                {/* Continue Quote - owner when workflow approved/complete */}
                                {canContinueQuote && (
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        icon={
                                            <ArrowRight className="w-4 h-4" />
                                        }
                                        onClick={() =>
                                            handleViewQuote('continue')
                                        }
                                    >
                                        {t(
                                            'applicationDetail.continueQuote',
                                            'Continue Quote'
                                        )}
                                    </Button>
                                )}
                            </div>

                            {/* Bottom row: Workflow actions - only for UW review mode, not for owner */}
                            {!isViewMode &&
                                !isOwnerContext &&
                                userWorkflow &&
                                userWorkflow.allowedActions.length > 0 && (
                                    <div className="flex items-center justify-end gap-2 flex-wrap">
                                        {/* Referral actions (outline/ghost - subtle) */}
                                        {userWorkflow.allowedActions
                                            .filter((a) =>
                                                [
                                                    'REFUW',
                                                    'REFHOUW',
                                                    'REFSALE',
                                                    'SNBKUW',
                                                ].includes(a.actioncode)
                                            )
                                            .map((action) => (
                                                <Button
                                                    key={action.actioncode}
                                                    variant="ghost"
                                                    size="sm"
                                                    icon={getActionButtonIcon(
                                                        action.actioncode
                                                    )}
                                                    onClick={() =>
                                                        handleWorkflowAction(
                                                            action
                                                        )
                                                    }
                                                    disabled={isExecutingAction}
                                                    loading={
                                                        executingActionCode ===
                                                        action.actioncode
                                                    }
                                                >
                                                    {action.actionname}
                                                </Button>
                                            ))}

                                        {/* Final actions (Reject, Approve - prominent) */}
                                        {userWorkflow.allowedActions
                                            .filter(
                                                (a) =>
                                                    ![
                                                        'REFUW',
                                                        'REFHOUW',
                                                        'REFSALE',
                                                        'SNBKUW',
                                                    ].includes(a.actioncode)
                                            )
                                            .map((action) => (
                                                <Button
                                                    key={action.actioncode}
                                                    variant={getActionButtonVariant(
                                                        action.actioncode
                                                    )}
                                                    size="sm"
                                                    icon={getActionButtonIcon(
                                                        action.actioncode
                                                    )}
                                                    onClick={() =>
                                                        handleWorkflowAction(
                                                            action
                                                        )
                                                    }
                                                    disabled={isExecutingAction}
                                                    loading={
                                                        executingActionCode ===
                                                        action.actioncode
                                                    }
                                                >
                                                    {action.actionname}
                                                </Button>
                                            ))}
                                    </div>
                                )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <Tabs
                                tabs={tabs}
                                activeTab={activeTab}
                                onChange={setActiveTab}
                            />
                        </div>

                        <div className="p-6">
                            <TabPanel tabId="details" activeTab={activeTab}>
                                <div className="space-y-6">
                                    {/* For FIRE LOB - show proposer and risk locations */}
                                    {quotationData.lob === 'FIRE' &&
                                        proposerForDetails && (
                                            <ApplicationDetails
                                                proposer={proposerForDetails}
                                                locations={locationsForDetails}
                                            />
                                        )}

                                    {/* For LIFE LOB - show only proposer (no risk locations) */}
                                    {quotationData.lob === 'LIFE' &&
                                        proposerForDetails && (
                                            <ProposerDetailsSection
                                                proposer={proposerForDetails}
                                            />
                                        )}

                                    {quotationData.lob === 'ENGR' &&
                                        quotationData.rawInputData && (
                                            <SectionCard
                                                icon={
                                                    <Building2 className="w-5 h-5" />
                                                }
                                                title={t(
                                                    'applicationDetail.projectInfo',
                                                    'Project Information'
                                                )}
                                                subtitle={t(
                                                    'applicationDetail.projectInfoSubtitle',
                                                    'Contract & project details'
                                                )}
                                            >
                                                <DynamicSectionDisplay
                                                    productId={
                                                        quotationData.productid
                                                    }
                                                    lob={quotationData.lob}
                                                    sublob={
                                                        quotationData.sublob
                                                    }
                                                    sectionNames="PROJECT_DETAILS"
                                                    inputData={
                                                        quotationData.rawInputData as Record<
                                                            string,
                                                            unknown
                                                        >
                                                    }
                                                    columns={2}
                                                />
                                            </SectionCard>
                                        )}

                                    {quotationData.lob === 'ENGR' &&
                                        quotationData.policyStartDate && (
                                            <SectionCard
                                                icon={
                                                    <Calendar className="w-5 h-5" />
                                                }
                                                iconColor="text-primary-600 dark:text-primary-400"
                                                title={t(
                                                    'applicationDetail.policyDates',
                                                    'Policy Dates'
                                                )}
                                                subtitle={t(
                                                    'applicationDetail.coveragePeriod',
                                                    'Coverage period details'
                                                )}
                                            >
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                                    <InfoItem
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'applicationDetail.startDate',
                                                            'Start Date'
                                                        )}
                                                        value={
                                                            quotationData.policyStartDate
                                                        }
                                                    />
                                                    <InfoItem
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'applicationDetail.endDate',
                                                            'End Date'
                                                        )}
                                                        value={
                                                            quotationData.policyEndDate
                                                        }
                                                    />
                                                    <InfoItem
                                                        icon={
                                                            <Clock className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'applicationDetail.duration',
                                                            'Duration'
                                                        )}
                                                        value={
                                                            quotationData.policyPeriod
                                                                ? `${quotationData.policyPeriod} months`
                                                                : '-'
                                                        }
                                                    />
                                                </div>
                                            </SectionCard>
                                        )}

                                    {quotationData.lob === 'ENGR' &&
                                        (quotationData.coverageFlags?.length ??
                                            0) > 0 && (
                                            <SectionCard
                                                icon={
                                                    <Shield className="w-5 h-5" />
                                                }
                                                iconColor="text-secondary-600 dark:text-secondary-400"
                                                title={t(
                                                    'applicationDetail.coverageSummary',
                                                    'Coverage Summary'
                                                )}
                                                subtitle={t(
                                                    'applicationDetail.enabledCoverages',
                                                    'Add-on coverages included in this policy'
                                                )}
                                            >
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {(
                                                        quotationData.coverageFlags ??
                                                        []
                                                    ).map((coverage, idx) => (
                                                        <div
                                                            key={
                                                                coverage?.code ??
                                                                idx
                                                            }
                                                            className={clsx(
                                                                'flex items-center gap-3 p-3 rounded-xl',
                                                                'bg-linear-to-br from-emerald-50/50 to-white',
                                                                'dark:from-slate-700/50 dark:to-slate-800',
                                                                'border border-emerald-200/40 dark:border-emerald-800/30'
                                                            )}
                                                        >
                                                            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                                                                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                                            </div>
                                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                                                {coverage?.name ??
                                                                    ''}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </SectionCard>
                                        )}

                                    {quotationData.lob === 'ENGR' &&
                                        proposerForDetails && (
                                            <ProposerDetailsSection
                                                proposer={proposerForDetails}
                                            />
                                        )}

                                    {quotationData.lob === 'ENGR' &&
                                        locationsForDetails.length > 0 && (
                                            <RiskLocationsSection
                                                locations={locationsForDetails}
                                            />
                                        )}

                                    {/* Health LOB — render each product config section as a card */}
                                    {quotationData.lob === 'HLTH' &&
                                        quotationData.rawInputData &&
                                        productConfig && (
                                            <>
                                                {/* Generic sections (excludes Insured & Coverage — rendered separately below) */}
                                                {getAllSections(productConfig)
                                                    .filter(
                                                        (s) =>
                                                            s !==
                                                                'INSUREDSECTION' &&
                                                            s !==
                                                                'COVERAGESECTION' &&
                                                            s !==
                                                                'COVERAGETYPESECTION'
                                                    )
                                                    .map((sectionName) => (
                                                        <SectionCard
                                                            key={sectionName}
                                                            icon={
                                                                <Layers className="w-5 h-5" />
                                                            }
                                                            title={formatSectionTitle(
                                                                sectionName
                                                            )}
                                                        >
                                                            <DynamicSectionDisplay
                                                                productId={
                                                                    quotationData.productid
                                                                }
                                                                lob={
                                                                    quotationData.lob
                                                                }
                                                                sublob={
                                                                    quotationData.sublob
                                                                }
                                                                sectionNames={
                                                                    sectionName
                                                                }
                                                                inputData={
                                                                    quotationData.rawInputData as Record<
                                                                        string,
                                                                        unknown
                                                                    >
                                                                }
                                                                columns={3}
                                                            />
                                                        </SectionCard>
                                                    ))}

                                                {/* Insured Members (repeater — custom table) */}
                                                <HealthInsuredMembers
                                                    inputData={
                                                        quotationData.rawInputData as Record<
                                                            string,
                                                            unknown
                                                        >
                                                    }
                                                    t={t}
                                                />

                                                {/* Coverages & Add-ons (only taken, with child inputs) */}
                                                <HealthCoverageCards
                                                    productConfig={
                                                        productConfig
                                                    }
                                                    inputData={
                                                        quotationData.rawInputData as Record<
                                                            string,
                                                            unknown
                                                        >
                                                    }
                                                    t={t}
                                                />
                                            </>
                                        )}

                                    {/* Motor LOB — vehicle, policy, active coverages */}
                                    {quotationData.lob === 'MOTO' &&
                                        quotationData.rawInputData && (
                                            <MotorDetails
                                                inputData={
                                                    quotationData.rawInputData as Record<
                                                        string,
                                                        unknown
                                                    >
                                                }
                                                coverageMap={
                                                    productConfig?.coverageMap
                                                }
                                                t={t}
                                            />
                                        )}
                                </div>
                            </TabPanel>

                            <TabPanel tabId="stp" activeTab={activeTab}>
                                <div className="space-y-4">
                                    <div
                                        className={clsx(
                                            'flex items-start gap-3 p-4 rounded-xl',
                                            'bg-amber-50/50 dark:bg-amber-900/10',
                                            'border border-amber-200/60 dark:border-amber-800/40'
                                        )}
                                    >
                                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                        <p className="text-sm text-amber-800 dark:text-amber-200">
                                            {t(
                                                'applicationDetail.stpDescription',
                                                'The following STP rules were triggered for this application:'
                                            )}
                                        </p>
                                    </div>
                                    <StpRules
                                        stpRulesList={stpRulesList}
                                        isLoading={false}
                                        isError={false}
                                        error={null}
                                    />
                                </div>
                            </TabPanel>

                            <TabPanel tabId="inspection" activeTab={activeTab}>
                                <div className="space-y-4">
                                    <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200/60 dark:border-blue-800/40">
                                        <Search className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                        <p className="text-sm text-blue-800 dark:text-blue-200">
                                            {t(
                                                'applicationDetail.inspectionDescription',
                                                'Inspection requirements for this application:'
                                            )}
                                        </p>
                                    </div>
                                    <StpRules
                                        stpRulesList={stpInspectionList}
                                        isLoading={false}
                                        isError={false}
                                        error={null}
                                    />
                                </div>
                            </TabPanel>

                            <TabPanel tabId="documents" activeTab={activeTab}>
                                <DocumentsPanel
                                    referenceIdKey="quotationid"
                                    referenceIdValue={quotationId}
                                    journeyApplicable={[
                                        'QUOTATION',
                                        'PROPOSAL',
                                    ]}
                                    productConfig={{
                                        productid: quotationData.productid,
                                        riderid: 0,
                                        lob: quotationData.lob,
                                        sublob: quotationData.sublob,
                                        transactioncode: 'ISSU',
                                        calcstep: 'NBQUOTE',
                                    }}
                                    collapsible
                                    defaultExpanded
                                />
                            </TabPanel>

                            <TabPanel tabId="timeline" activeTab={activeTab}>
                                <ApplicationTimeline events={DEMO_TIMELINE} />
                            </TabPanel>

                            <TabPanel tabId="terms" activeTab={activeTab}>
                                <TermsAndConditions
                                    quotationId={quotationId}
                                    lob={quotationData.lob}
                                    sublob={quotationData.sublob}
                                    productId={
                                        quotationData.productid
                                            ? Number(quotationData.productid)
                                            : undefined
                                    }
                                    readOnly={isViewMode}
                                />
                            </TabPanel>

                            {isDemoUser && (
                                <TabPanel
                                    tabId="uwAssist"
                                    activeTab={activeTab}
                                >
                                    <UWDecisionSupport />
                                </TabPanel>
                            )}
                        </div>
                    </Card>
                </div>

                {/* Sidebar - Right Column - Sticky */}
                <div className="xl:sticky xl:top-20 xl:self-start space-y-6">
                    <div className="space-y-4">
                        <PremiumBreakdown
                            premiumData={isFetching ? null : premiumData}
                            loading={isFetching}
                            error={null}
                            lob={quotationData.lob}
                            sublob={quotationData.sublob}
                        />

                        {canAddLoading && !isViewMode && (
                            <Button
                                variant="outline"
                                className="w-full group"
                                icon={<SlidersHorizontal className="w-4 h-4" />}
                                onClick={handleOpenLoadingModal}
                            >
                                {t(
                                    'underwriting.premiumAdjustment',
                                    'Premium Adjustment'
                                )}
                            </Button>
                        )}
                    </div>

                    <div
                        className={clsx(
                            'relative overflow-hidden rounded-2xl',
                            'bg-linear-to-br from-white via-slate-50/30 to-white',
                            'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                            'border border-slate-200/60 dark:border-slate-700/60',
                            'shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]'
                        )}
                    >
                        <div className="absolute -top-16 -right-16 w-32 h-32 bg-linear-to-br from-secondary-400-10 to-transparent rounded-full blur-xl pointer-events-none" />

                        <div className="relative p-5">
                            <div className="flex items-center gap-3 mb-5">
                                <div
                                    className={clsx(
                                        'w-10 h-10 rounded-xl flex items-center justify-center',
                                        'bg-linear-to-br from-secondary-100 to-secondary-50',
                                        'dark:from-slate-700 dark:to-slate-800',
                                        'border border-secondary-200-50 dark:border-slate-600/50'
                                    )}
                                >
                                    <Sparkles className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                    {t(
                                        'applicationDetail.quickInfo',
                                        'Quick Info'
                                    )}
                                </h3>
                            </div>

                            <div className="space-y-3">
                                <QuickStat
                                    icon={<Layers className="w-5 h-5" />}
                                    label={t(
                                        'applicationDetail.product',
                                        'Product'
                                    )}
                                    value={productName || '—'}
                                    subValue={`${lobDisplay} - ${subLobDisplay}`}
                                    accentColor="from-primary-500 to-primary-600"
                                />
                                <QuickStat
                                    icon={<Calendar className="w-5 h-5" />}
                                    label={t(
                                        'applicationDetail.effectiveDate',
                                        'Effective Date'
                                    )}
                                    value={quotationData.effectivedate}
                                    accentColor="from-emerald-500 to-emerald-600"
                                />
                                <QuickStat
                                    icon={<Layers className="w-5 h-5" />}
                                    label={t(
                                        'applicationDetail.workflowStatus',
                                        'Workflow Status'
                                    )}
                                    value={
                                        wfStatusOptions.find(
                                            (o) =>
                                                o.value ===
                                                quotationData.wfstatus
                                        )?.label || quotationData.wfstatus
                                    }
                                    trend="neutral"
                                    accentColor="from-secondary-500 to-amber-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Comment Sidebar */}
            {isCommentSidebarOpen && (
                <InformationSidebar
                    isOpen={isCommentSidebarOpen}
                    onClose={() => setIsCommentSidebarOpen(false)}
                    title={t('nav.messages')}
                    headerIcon={<MessageCircle className="w-4 h-4" />}
                >
                    <CommentSection
                        readOnly={isViewMode}
                        filterParam={{
                            quotationid: quotationData?.quotationid,
                        }}
                    />
                </InformationSidebar>
            )}

            {/* Premium Adjustment Modal */}
            <PremiumAdjustmentModal
                isOpen={showLoadingModal}
                onClose={handleCloseLoadingModal}
                adjustmentMode={adjustmentMode}
                setAdjustmentMode={setAdjustmentMode}
                loadingType={loadingType}
                setLoadingType={setLoadingType}
                loadingValue={loadingValue}
                setLoadingValue={setLoadingValue}
                loadingReason={loadingReason}
                setLoadingReason={setLoadingReason}
                adjustmentTypeOptions={adjustmentTypeOptions}
                isSubmitting={isSubmittingAdjustment}
                onApply={handleAddLoading}
            />

            {/* Action Result Modal */}
            <ActionResultModal
                isOpen={showActionResult}
                resultType={actionResultType}
                onClose={handleActionResultClose}
                redirectTo={
                    isViewMode || isReviewMode
                        ? '/product/workspace'
                        : '/product/applications'
                }
            />
        </div>
    )
}
