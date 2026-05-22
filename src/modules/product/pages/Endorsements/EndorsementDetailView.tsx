/**
 * EndorsementDetailView - Unified endorsement detail + workflow page
 * Mirrors ApplicationDetail pattern with role-aware actions, tabs, comments sidebar
 */
import { clsx } from 'clsx'
import {
    ArrowLeft,
    FileEdit,
    User,
    Calendar,
    Hash,
    FileText,
    RefreshCw,
    AlertTriangle,
    Shield,
    ShieldAlert,
    Tag,
    Clock,
    Upload,
    MessageSquare,
    MessageCircle,
    Pencil,
    Loader2,
    Sparkles,
    ClipboardList,
    CheckCircle2,
    Receipt,
    BookOpen,
    Workflow,
    GitBranch,
    ThumbsUp,
    ThumbsDown,
    Play,
    ArrowRight,
    Circle,
    TrendingUp,
    TrendingDown,
    Minus,
} from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import CommentSection from '@/components/CommentSection'
import { DocumentsPanel } from '@/components/Documents'
import {
    PageLoader,
    InfoRow,
    ScrollableTabBar,
    TabButton,
} from '@/components/ui'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { ActionResultModal } from '@/components/ui/ActionResultModal'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { TabPanel } from '@/components/ui/Tabs'
import { formatCurrency, getCurrentCurrencySymbol } from '@/constants/currency'
import {
    getActionButtonVariant,
    getActionIcon,
} from '@/constants/workflowActions'
import { AccountingEntriesTab } from '@/components/shared/AccountingEntriesTab'
import { WorkflowHistoryTimeline } from '@/components/shared/WorkflowHistoryTimeline'
import type { WorkflowInfoItem } from '@/types/workflow.types'
import { ApplicationTimeline } from '@/modules/product/components/ApplicationTimeline'
import { StpRules } from '@/modules/product/components/StpRules'
import { QuoteActionsModal } from '@/modules/product/pages/NewBusiness/Shared/components/QuoteActionsModal'
import { EndorsementReceiptsTab } from './EndorsementReceiptsTab'
import { EndorsementSubmissionView } from './EndorsementSubmissionView'
import { useEndorsementDetail } from './hooks/useEndorsementDetail'

// ===== Helpers for calc output extraction =====
function extractCalcVal(
    data: Record<string, unknown> | null | undefined,
    key: string
): number {
    if (!data) return 0
    const field = data[key] as Record<string, unknown> | undefined
    const raw = field?.['0']
    return typeof raw === 'number' ? raw : 0
}

function extractCalcTax(
    data: Record<string, unknown> | null | undefined
): number {
    if (!data) return 0
    const direct =
        extractCalcVal(data, 'TAX_AMOUNT') || extractCalcVal(data, 'GST_AMOUNT')
    if (direct !== 0) return direct
    const payable = extractCalcVal(data, 'TOTAL_PAYABLE_PREM')
    const net = extractCalcVal(data, 'TOTAL_PREM_BEFORE_TAX')
    if (payable !== 0 || net !== 0) return payable - net
    return 0
}

function fmtCalcAmt(val: number): string {
    if (val === 0) return '0.00'
    return Math.abs(val).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })
}

// ===== Financial Impact Sidebar Card =====
const FinancialImpactCard: React.FC<{
    amount: number
    calcOutputValues?: Record<string, unknown>
    revisedPremium?: number
    t: (key: string, fallback: string) => string
}> = ({ amount, calcOutputValues, revisedPremium, t }) => {
    const curr = getCurrentCurrencySymbol()

    // Extract premium breakdown from calcoutputvalues
    const base = calcOutputValues?.BasePolicyPremium as
        | Record<string, unknown>
        | undefined
    const basePR = (base?.PR ?? base) as Record<string, unknown> | undefined
    const newEnd = calcOutputValues?.NewEndorsementPremium as
        | Record<string, unknown>
        | undefined
    const newPR = (newEnd?.PR ?? newEnd) as Record<string, unknown> | undefined
    const diffData = calcOutputValues?.EndorsementPremiumDifference as
        | Record<string, unknown>
        | undefined
    const diffPR = (diffData?.PR ?? diffData) as
        | Record<string, unknown>
        | undefined
    const proRata = calcOutputValues?.ProRataEndorsementPremium as
        | Record<string, unknown>
        | undefined
    const proRataPR = (proRata?.PR ?? proRata) as
        | Record<string, unknown>
        | undefined

    const hasCalcData = !!(basePR || newPR || diffPR || proRataPR)

    const endoPremWithTax = extractCalcVal(proRataPR, 'TOTAL_PAYABLE_PREM')
    const effectiveAmount = hasCalcData ? endoPremWithTax : amount
    const isRefund = effectiveAmount < 0

    // Build breakdown rows — only include non-zero items
    type BreakdownRow = {
        label: string
        orig: number
        revised: number
        diff: number
        isTotal?: boolean
        divider?: boolean
    }
    const breakdownRows: BreakdownRow[] = []

    if (hasCalcData) {
        const candidates: BreakdownRow[] = [
            {
                label: 'OD Premium',
                orig: extractCalcVal(basePR, 'TOTAL_OD_PREM'),
                revised: extractCalcVal(newPR, 'TOTAL_OD_PREM'),
                diff: extractCalcVal(diffPR, 'TOTAL_OD_PREM'),
            },
            {
                label: 'Add-on Premium',
                orig: extractCalcVal(basePR, 'TOTAL_ADDON_PREM'),
                revised: extractCalcVal(newPR, 'TOTAL_ADDON_PREM'),
                diff: extractCalcVal(diffPR, 'TOTAL_ADDON_PREM'),
            },
            {
                label: 'PA (CPA Owner)',
                orig: extractCalcVal(basePR, 'PAOD_PREM'),
                revised: extractCalcVal(newPR, 'PAOD_PREM'),
                diff: extractCalcVal(diffPR, 'PAOD_PREM'),
            },
            {
                label: 'TP Basic Premium',
                orig: extractCalcVal(basePR, 'BASE_TP_PREM'),
                revised: extractCalcVal(newPR, 'BASE_TP_PREM'),
                diff: extractCalcVal(diffPR, 'BASE_TP_PREM'),
            },
            {
                label: 'TP Add-ons',
                orig: extractCalcVal(basePR, 'TOTAL_TP_ADDONS'),
                revised: extractCalcVal(newPR, 'TOTAL_TP_ADDONS'),
                diff: extractCalcVal(diffPR, 'TOTAL_TP_ADDONS'),
            },
        ]
        // Only show rows where at least one value is non-zero
        for (const row of candidates) {
            if (row.orig !== 0 || row.revised !== 0 || row.diff !== 0) {
                breakdownRows.push(row)
            }
        }
        // Always show net + tax + total
        breakdownRows.push(
            {
                label: 'Net Premium',
                orig: extractCalcVal(basePR, 'TOTAL_PREM_BEFORE_TAX'),
                revised: extractCalcVal(newPR, 'TOTAL_PREM_BEFORE_TAX'),
                diff: extractCalcVal(diffPR, 'TOTAL_PREM_BEFORE_TAX'),
                divider: true,
            },
            {
                label: 'Tax (GST)',
                orig: extractCalcTax(basePR),
                revised: extractCalcTax(newPR),
                diff: extractCalcTax(diffPR),
            },
            {
                label: 'Total Payable',
                orig: extractCalcVal(basePR, 'TOTAL_PAYABLE_PREM'),
                revised: extractCalcVal(newPR, 'TOTAL_PAYABLE_PREM'),
                diff: extractCalcVal(diffPR, 'TOTAL_PAYABLE_PREM'),
                divider: true,
                isTotal: true,
            }
        )
    }

    const origTotal = extractCalcVal(basePR, 'TOTAL_PAYABLE_PREM')
    const revisedTotal = extractCalcVal(newPR, 'TOTAL_PAYABLE_PREM')

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl',
                'border border-slate-200/60 dark:border-slate-700/60',
                'shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]'
            )}
        >
            {/* Header with gradient */}
            <div
                className={clsx(
                    'px-5 py-4',
                    isRefund
                        ? 'bg-linear-to-r from-sky-600 to-sky-700 dark:from-sky-700 dark:to-sky-800'
                        : 'bg-linear-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800'
                )}
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                        {isRefund ? (
                            <TrendingDown className="w-5 h-5 text-white" />
                        ) : (
                            <TrendingUp className="w-5 h-5 text-white" />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-white/80">
                            {isRefund
                                ? t(
                                      'endorsements.refundAmount',
                                      'Refund Amount'
                                  )
                                : t(
                                      'endorsements.premiumImpact',
                                      'Premium Impact'
                                  )}
                        </h3>
                        <div className="text-xl font-bold text-white tracking-tight mt-0.5">
                            {effectiveAmount < 0
                                ? `−${curr}${fmtCalcAmt(effectiveAmount)}`
                                : effectiveAmount > 0
                                  ? `+${curr}${fmtCalcAmt(effectiveAmount)}`
                                  : `${curr}0.00`}
                        </div>
                    </div>
                </div>
            </div>

            {/* Breakdown section */}
            {hasCalcData ? (
                <div className="bg-white dark:bg-slate-800">
                    {/* Original → Revised summary */}
                    {(origTotal !== 0 || revisedTotal !== 0) && (
                        <div className="px-5 py-3 bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-700/60">
                            <div className="flex items-center justify-between">
                                <div className="text-center flex-1">
                                    <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                                        {t(
                                            'endorsements.premium.original',
                                            'Original'
                                        )}
                                    </div>
                                    <div className="text-sm font-bold text-slate-700 dark:text-slate-200 tabular-nums mt-0.5">
                                        {curr}
                                        {fmtCalcAmt(origTotal)}
                                    </div>
                                </div>
                                <div className="px-2">
                                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                                </div>
                                <div className="text-center flex-1">
                                    <div className="text-[10px] uppercase tracking-wider text-primary-500 dark:text-primary-400 font-medium">
                                        {t(
                                            'endorsements.premium.revised',
                                            'Revised'
                                        )}
                                    </div>
                                    <div className="text-sm font-bold text-primary-700 dark:text-primary-300 tabular-nums mt-0.5">
                                        {curr}
                                        {fmtCalcAmt(revisedTotal)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Line-item breakdown */}
                    <div className="px-4 py-2">
                        {breakdownRows.map((row) => {
                            const diff = row.diff
                            return (
                                <div
                                    key={row.label}
                                    className={clsx(
                                        'flex items-center justify-between py-2 px-1',
                                        row.divider &&
                                            'border-t border-slate-200/80 dark:border-slate-700/50 mt-0.5 pt-2.5',
                                        row.isTotal && 'pb-1'
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            'text-xs',
                                            row.isTotal
                                                ? 'font-bold text-slate-800 dark:text-slate-100'
                                                : 'font-medium text-slate-500 dark:text-slate-400'
                                        )}
                                    >
                                        {row.label}
                                    </span>
                                    <span
                                        className={clsx(
                                            'text-xs tabular-nums font-semibold',
                                            row.isTotal && 'text-sm',
                                            diff < 0 &&
                                                'text-sky-600 dark:text-sky-400',
                                            diff > 0 &&
                                                'text-rose-600 dark:text-rose-400',
                                            diff === 0 &&
                                                'text-slate-400 dark:text-slate-500'
                                        )}
                                    >
                                        {diff < 0
                                            ? `−${curr}${fmtCalcAmt(diff)}`
                                            : diff > 0
                                              ? `+${curr}${fmtCalcAmt(diff)}`
                                              : `${curr}0.00`}
                                    </span>
                                </div>
                            )
                        })}
                    </div>

                    {/* Pro-rata footer */}
                    {endoPremWithTax !== 0 && (
                        <div
                            className={clsx(
                                'px-5 py-3 border-t',
                                isRefund
                                    ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-200/60 dark:border-sky-800/40'
                                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200/60 dark:border-amber-800/40'
                            )}
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <div
                                        className={clsx(
                                            'text-xs font-bold',
                                            isRefund
                                                ? 'text-sky-800 dark:text-sky-300'
                                                : 'text-amber-800 dark:text-amber-300'
                                        )}
                                    >
                                        {isRefund
                                            ? t(
                                                  'endorsements.premium.refundWithTax',
                                                  'Refund with Tax'
                                              )
                                            : t(
                                                  'endorsements.premium.endoPremWithTax',
                                                  'Premium with Tax'
                                              )}
                                    </div>
                                    <div
                                        className={clsx(
                                            'text-[10px] mt-0.5',
                                            isRefund
                                                ? 'text-sky-600/70 dark:text-sky-400/60'
                                                : 'text-amber-600/70 dark:text-amber-400/60'
                                        )}
                                    >
                                        (
                                        {t(
                                            'endorsements.premium.proRata',
                                            'Pro-rata'
                                        )}
                                        )
                                    </div>
                                </div>
                                <span
                                    className={clsx(
                                        'text-base font-bold tabular-nums',
                                        isRefund
                                            ? 'text-sky-700 dark:text-sky-300'
                                            : 'text-amber-700 dark:text-amber-300'
                                    )}
                                >
                                    {isRefund
                                        ? `−${curr}${fmtCalcAmt(endoPremWithTax)}`
                                        : `${curr}${fmtCalcAmt(endoPremWithTax)}`}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                /* Fallback: simple display when no calc data available */
                <div className="bg-white dark:bg-slate-800 px-5 py-4">
                    {revisedPremium !== undefined && (
                        <div className="flex justify-between text-sm py-1.5">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t(
                                    'endorsements.revisedPremium',
                                    'Revised Premium'
                                )}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                                {formatCurrency(revisedPremium)}
                            </span>
                        </div>
                    )}
                    {!revisedPremium && amount === 0 && (
                        <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
                            <Minus className="w-4 h-4" />
                            <span>
                                {t(
                                    'endorsements.noFinancialImpact',
                                    'No financial impact data'
                                )}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export const EndorsementDetailView: React.FC = () => {
    const {
        goBack,
        endorsementId,
        isViewMode,
        isOwnerContext,
        endorsement,
        customerName,
        customerDetails,
        inputDetails,
        statusOpt,
        workflowEntries,
        workflowInfos,
        userWorkflow,
        stpRulesList,
        canEditEndorsement,
        canProceedEndorsement,
        isReadyForCompletion,
        requiresPayment,
        completionAmount,
        isDecrypting,
        isLoading,
        error,
        refetch,
        isFetching,
        activeTab,
        setActiveTab,
        isCommentSidebarOpen,
        setIsCommentSidebarOpen,
        executingActionCode,
        showActionResult,
        actionResultType,
        isExecutingEndorsement,
        showActionsModal,
        submitEndorsementResponse,
        handleWorkflowAction,
        handleActionResultClose,
        handleEditEndorsement,
        handleNavigateToPayment,
        handleExecuteEndorsement,
        handleEndorsementActionSelect,
        closeActionsModal,
        getTransactionLabel,
        getFinancialType,
        formatDatePref,
        t,
    } = useEndorsementDetail()

    // Get button icon element for action code
    const getActionButtonIcon = (actionCode: string) => {
        const IconComponent = getActionIcon(actionCode)
        return <IconComponent className="w-4 h-4" />
    }

    // Loading state
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Error state
    if (error || !endorsement) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <IconButton
                        variant="outline"
                        size="md"
                        onClick={goBack}
                        icon={<ArrowLeft />}
                        aria-label={t('common.back', 'Back')}
                    />
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t(
                            'endorsements.loadError',
                            'Failed to load endorsement'
                        )}
                    </h1>
                </div>
                <Card className="p-8 text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto text-amber-500 mb-4" />
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        {t(
                            'endorsements.loadErrorTitle',
                            'Unable to load endorsement details'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {error?.message ||
                            t('common.tryAgain', 'Please try again')}
                    </p>
                    <Button onClick={() => refetch()} icon={<RefreshCw />}>
                        {t('common.retry', 'Retry')}
                    </Button>
                </Card>
            </div>
        )
    }

    const endorsementReceipts = endorsement.receipts as unknown[] | undefined
    const endorsementAccounting = endorsement.accounting

    // Referral action codes
    const REFERRAL_CODES = ['REFUW', 'REFHOUW', 'REFSALE', 'SNBK', 'SNBKUW']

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
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400/10 to-transparent rounded-full blur-2xl pointer-events-none" />

                <div className="relative p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                        {/* Left side - Title and info */}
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
                                        {endorsement.endorsementid}
                                    </h1>
                                    <StatusBadge
                                        status={endorsement.status || ''}
                                        label={
                                            statusOpt?.label ||
                                            endorsement.statusname
                                        }
                                        variant={
                                            statusOpt?.variant as
                                                | 'default'
                                                | 'primary'
                                                | 'secondary'
                                                | 'success'
                                                | 'warning'
                                                | 'danger'
                                                | 'info'
                                                | undefined
                                        }
                                        backgroundColor={
                                            statusOpt?.backgroundColor
                                        }
                                        textColor={statusOpt?.color}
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
                                            {customerName}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Shield className="w-4 h-4" />
                                        <span className="text-sm">
                                            {endorsement.policyid}
                                        </span>
                                    </div>
                                    {endorsement.lobname && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <Badge variant="default" size="sm">
                                                {endorsement.lobname}
                                                {endorsement.sublobname
                                                    ? ` - ${endorsement.sublobname}`
                                                    : ''}
                                            </Badge>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right side - Actions */}
                        <div className="flex flex-col gap-3">
                            {/* Action buttons row */}
                            <div className="flex items-center justify-end gap-2 flex-wrap">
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
                                              'endorsementDetail.viewComments',
                                              'View Comments'
                                          )
                                        : t(
                                              'endorsementDetail.addComment',
                                              'Add Comment'
                                          )}
                                </Button>

                                {/* Edit Endorsement - for owner when editable */}
                                {canEditEndorsement && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        icon={<Pencil className="w-4 h-4" />}
                                        onClick={handleEditEndorsement}
                                    >
                                        {t(
                                            'endorsementDetail.editEndorsement',
                                            'Edit Endorsement'
                                        )}
                                    </Button>
                                )}

                                {/* Proceed Endorsement - shown when PRCD action is available */}
                                {canProceedEndorsement && (
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        icon={
                                            <CheckCircle2 className="w-4 h-4" />
                                        }
                                        onClick={
                                            completionAmount > 0
                                                ? handleNavigateToPayment
                                                : handleExecuteEndorsement
                                        }
                                        loading={isExecutingEndorsement}
                                    >
                                        {t(
                                            'endorsementDetail.proceed',
                                            'Proceed'
                                        )}
                                    </Button>
                                )}
                                {/* Workflow actions - for owner and reviewer with allowed actions */}
                                {!isViewMode &&
                                    userWorkflow &&
                                    userWorkflow.allowedActions.filter(
                                        (a) =>
                                            a.actioncode !== 'PRCD' ||
                                            !canProceedEndorsement
                                    ).length > 0 && (
                                        <>
                                            {/* Referral actions (ghost - subtle) */}
                                            {userWorkflow.allowedActions
                                                .filter((a) =>
                                                    REFERRAL_CODES.includes(
                                                        a.actioncode
                                                    )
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
                                                        disabled={
                                                            executingActionCode !==
                                                            null
                                                        }
                                                        loading={
                                                            executingActionCode ===
                                                            action.actioncode
                                                        }
                                                    >
                                                        {action.actionname}
                                                    </Button>
                                                ))}

                                            {/* Final actions (Reject, Approve - prominent), exclude PRCD if dedicated button shown */}
                                            {userWorkflow.allowedActions
                                                .filter(
                                                    (a) =>
                                                        !REFERRAL_CODES.includes(
                                                            a.actioncode
                                                        ) &&
                                                        !(
                                                            a.actioncode ===
                                                                'PRCD' &&
                                                            canProceedEndorsement
                                                        )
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
                                                        disabled={
                                                            executingActionCode !==
                                                            null
                                                        }
                                                        loading={
                                                            executingActionCode ===
                                                            action.actioncode
                                                        }
                                                    >
                                                        {action.actionname}
                                                    </Button>
                                                ))}
                                        </>
                                    )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    <Card padding="none" variant="default">
                        <div className="px-4 pt-1 border-b border-slate-200/60 dark:border-slate-700/60">
                            <ScrollableTabBar>
                                <TabButton
                                    active={activeTab === 'details'}
                                    icon={<FileText className="w-4 h-4" />}
                                    label={t(
                                        'endorsements.tabs.details',
                                        'Details'
                                    )}
                                    onClick={() => setActiveTab('details')}
                                />
                                {inputDetails && (
                                    <TabButton
                                        active={activeTab === 'submission'}
                                        icon={
                                            <ClipboardList className="w-4 h-4" />
                                        }
                                        label={t(
                                            'endorsements.tabs.submission',
                                            'Submission'
                                        )}
                                        onClick={() =>
                                            setActiveTab('submission')
                                        }
                                    />
                                )}
                                <TabButton
                                    active={activeTab === 'documents'}
                                    icon={<Upload className="w-4 h-4" />}
                                    label={t(
                                        'endorsements.tabs.documents',
                                        'Documents'
                                    )}
                                    onClick={() => setActiveTab('documents')}
                                />
                                {endorsementReceipts &&
                                    endorsementReceipts.length > 0 && (
                                        <TabButton
                                            active={activeTab === 'receipts'}
                                            icon={
                                                <Receipt className="w-4 h-4" />
                                            }
                                            label={t(
                                                'endorsements.tabs.receipts',
                                                'Receipts'
                                            )}
                                            onClick={() =>
                                                setActiveTab('receipts')
                                            }
                                            badge={endorsementReceipts.length}
                                        />
                                    )}
                                {endorsementAccounting &&
                                    endorsementAccounting.length > 0 && (
                                        <TabButton
                                            active={activeTab === 'accounting'}
                                            icon={
                                                <BookOpen className="w-4 h-4" />
                                            }
                                            label={t(
                                                'endorsements.tabs.accounting',
                                                'Accounting'
                                            )}
                                            onClick={() =>
                                                setActiveTab('accounting')
                                            }
                                            badge={endorsementAccounting.length}
                                        />
                                    )}
                                {stpRulesList.length > 0 && (
                                    <TabButton
                                        active={activeTab === 'stp'}
                                        icon={
                                            <ShieldAlert className="w-4 h-4" />
                                        }
                                        label={t(
                                            'endorsements.tabs.stpRules',
                                            'STP Rules'
                                        )}
                                        onClick={() => setActiveTab('stp')}
                                        badge={stpRulesList.length}
                                    />
                                )}
                                <TabButton
                                    active={activeTab === 'workflow'}
                                    icon={<Workflow className="w-4 h-4" />}
                                    label={t(
                                        'endorsements.tabs.workflow',
                                        'Workflow'
                                    )}
                                    onClick={() => setActiveTab('workflow')}
                                />
                                <TabButton
                                    active={activeTab === 'timeline'}
                                    icon={<Clock className="w-4 h-4" />}
                                    label={t(
                                        'endorsements.tabs.timeline',
                                        'Timeline'
                                    )}
                                    onClick={() => setActiveTab('timeline')}
                                />
                            </ScrollableTabBar>
                        </div>

                        <div className="p-6">
                            {/* Details Tab */}
                            <TabPanel tabId="details" activeTab={activeTab}>
                                <div className="space-y-6">
                                    {/* Endorsement Details */}
                                    <div>
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                                                <FileEdit className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'endorsements.endorsementDetails',
                                                        'Endorsement Details'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'endorsements.endorsementDetailsDesc',
                                                        'Core endorsement information'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <InfoRow
                                                icon={
                                                    <Hash className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'endorsements.endorsementId',
                                                    'Endorsement ID'
                                                )}
                                                value={
                                                    endorsement.endorsementid
                                                }
                                            />
                                            {endorsement.companyrequestnumber && (
                                                <InfoRow
                                                    icon={
                                                        <Hash className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'endorsements.endorsementNumber',
                                                        'Endorsement Number'
                                                    )}
                                                    value={
                                                        endorsement.companyrequestnumber
                                                    }
                                                />
                                            )}
                                            <InfoRow
                                                icon={
                                                    <Tag className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'endorsements.transaction',
                                                    'Transaction'
                                                )}
                                                value={
                                                    <div className="flex items-center gap-2">
                                                        <span>
                                                            {endorsement.transactioncode
                                                                ? getTransactionLabel(
                                                                      endorsement.transactioncode
                                                                  )
                                                                : '-'}
                                                        </span>
                                                        {endorsement.transactioncode &&
                                                            getFinancialType(
                                                                endorsement.transactioncode
                                                            ) && (
                                                                <Badge
                                                                    variant={
                                                                        getFinancialType(
                                                                            endorsement.transactioncode
                                                                        ) ===
                                                                        'FIN'
                                                                            ? 'warning'
                                                                            : 'info'
                                                                    }
                                                                    size="xs"
                                                                >
                                                                    {getFinancialType(
                                                                        endorsement.transactioncode
                                                                    ) === 'FIN'
                                                                        ? t(
                                                                              'endorsements.categories.financial',
                                                                              'Financial'
                                                                          )
                                                                        : t(
                                                                              'endorsements.categories.nonFinancial',
                                                                              'Non-Financial'
                                                                          )}
                                                                </Badge>
                                                            )}
                                                    </div>
                                                }
                                            />
                                            <InfoRow
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'endorsements.effectiveDate',
                                                    'Effective Date'
                                                )}
                                                value={formatDatePref(
                                                    endorsement.effectivedate
                                                )}
                                            />
                                            {endorsement.completiondate && (
                                                <InfoRow
                                                    icon={
                                                        <Calendar className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'endorsements.completionDate',
                                                        'Completion Date'
                                                    )}
                                                    value={formatDatePref(
                                                        endorsement.completiondate
                                                    )}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Policy Details */}
                                    <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-slate-700 flex items-center justify-center">
                                                <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'endorsements.policyDetails',
                                                        'Policy Details'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'endorsements.policyDetailsDesc',
                                                        'Associated policy information'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <InfoRow
                                                icon={
                                                    <Hash className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'endorsements.policyId',
                                                    'Policy ID'
                                                )}
                                                value={endorsement.policyid}
                                            />
                                            {endorsement.lob && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'endorsements.lob',
                                                        'LOB'
                                                    )}
                                                    value={
                                                        endorsement.lobname ||
                                                        endorsement.lob
                                                    }
                                                />
                                            )}
                                            {endorsement.sublob && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'endorsements.sublob',
                                                        'Sub-LOB'
                                                    )}
                                                    value={
                                                        endorsement.sublobname ||
                                                        endorsement.sublob
                                                    }
                                                />
                                            )}
                                            {endorsement.productname && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'endorsements.product',
                                                        'Product'
                                                    )}
                                                    value={
                                                        endorsement.productname
                                                    }
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Customer Details */}
                                    <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-slate-700 flex items-center justify-center">
                                                <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'endorsements.customerDetails',
                                                        'Customer Details'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'endorsements.customerDetailsDesc',
                                                        'Customer information'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <InfoRow
                                                icon={
                                                    <User className="w-4 h-4" />
                                                }
                                                label={t('common.name', 'Name')}
                                                value={customerName}
                                            />
                                            {customerDetails?.email && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'common.email',
                                                        'Email'
                                                    )}
                                                    value={
                                                        customerDetails.email
                                                    }
                                                />
                                            )}
                                            {(customerDetails?.mobilenumber ||
                                                endorsement.proposerphone) && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'common.phone',
                                                        'Phone'
                                                    )}
                                                    value={
                                                        customerDetails?.mobilenumber ||
                                                        endorsement.proposerphone
                                                    }
                                                />
                                            )}
                                            {customerDetails?.address && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'common.address',
                                                        'Address'
                                                    )}
                                                    value={
                                                        customerDetails.address
                                                    }
                                                />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </TabPanel>

                            {/* Submission Tab */}
                            <TabPanel tabId="submission" activeTab={activeTab}>
                                {inputDetails && (
                                    <EndorsementSubmissionView
                                        policyId={endorsement.policyid}
                                        lob={endorsement.lob}
                                        sublob={endorsement.sublob}
                                        transactionCode={
                                            endorsement.transactioncode || ''
                                        }
                                        inputDetails={inputDetails}
                                    />
                                )}
                            </TabPanel>

                            {/* Documents Tab */}
                            <TabPanel tabId="documents" activeTab={activeTab}>
                                <DocumentsPanel
                                    referenceIdKey="endorsementid"
                                    referenceIdValue={endorsementId || ''}
                                    journeyApplicable={['ENDORSEMENT']}
                                    collapsible
                                    defaultExpanded
                                />
                            </TabPanel>

                            {/* Receipts Tab */}
                            <TabPanel tabId="receipts" activeTab={activeTab}>
                                <EndorsementReceiptsTab
                                    receipts={endorsementReceipts}
                                />
                            </TabPanel>

                            {/* Accounting Tab */}
                            <TabPanel tabId="accounting" activeTab={activeTab}>
                                <AccountingEntriesTab
                                    entries={endorsementAccounting}
                                    accountsentryids={
                                        endorsement.accountsentryids
                                    }
                                />
                            </TabPanel>

                            {/* STP Rules Tab */}
                            <TabPanel tabId="stp" activeTab={activeTab}>
                                <StpRules
                                    stpRulesList={stpRulesList}
                                    isLoading={false}
                                    isError={false}
                                    error={null}
                                />
                            </TabPanel>

                            {/* Workflow Tab */}
                            <TabPanel tabId="workflow" activeTab={activeTab}>
                                {workflowEntries.length > 0 ? (
                                    <WorkflowHistoryTimeline
                                        entries={
                                            workflowEntries as unknown as WorkflowInfoItem[]
                                        }
                                    />
                                ) : (
                                    <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-sm">
                                        {t(
                                            'workflow.noHistory',
                                            'No workflow history available'
                                        )}
                                    </div>
                                )}
                            </TabPanel>

                            {/* Timeline Tab */}
                            <TabPanel tabId="timeline" activeTab={activeTab}>
                                <ApplicationTimeline events={[]} />
                            </TabPanel>
                        </div>
                    </Card>
                </div>

                {/* Sidebar - Right Column - Sticky */}
                <div className="xl:sticky xl:top-20 xl:self-start space-y-6">
                    {/* Premium Impact Card */}
                    <FinancialImpactCard
                        amount={endorsement.amount ?? 0}
                        calcOutputValues={
                            endorsement.calcoutputvalues as
                                | Record<string, unknown>
                                | undefined
                        }
                        revisedPremium={endorsement.revisedpremium}
                        t={t}
                    />

                    {/* Quick Info Card */}
                    <div
                        className={clsx(
                            'relative overflow-hidden rounded-2xl',
                            'bg-linear-to-br from-white via-slate-50/30 to-white',
                            'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                            'border border-slate-200/60 dark:border-slate-700/60',
                            'shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]'
                        )}
                    >
                        <div className="relative p-5">
                            <div className="flex items-center gap-3 mb-5">
                                <div
                                    className={clsx(
                                        'w-10 h-10 rounded-xl flex items-center justify-center',
                                        'bg-linear-to-br from-secondary-100 to-secondary-50',
                                        'dark:from-slate-700 dark:to-slate-800',
                                        'border border-secondary-200/50 dark:border-slate-600/50'
                                    )}
                                >
                                    <Sparkles className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                    {t('endorsements.quickInfo', 'Quick Info')}
                                </h3>
                            </div>

                            <div className="space-y-3">
                                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500">
                                        {t('common.status', 'Status')}
                                    </span>
                                    <StatusBadge
                                        status={endorsement.status || ''}
                                        label={
                                            statusOpt?.label ||
                                            endorsement.statusname
                                        }
                                        variant={
                                            statusOpt?.variant as
                                                | 'default'
                                                | 'primary'
                                                | 'secondary'
                                                | 'success'
                                                | 'warning'
                                                | 'danger'
                                                | 'info'
                                                | undefined
                                        }
                                    />
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500">
                                        {t(
                                            'endorsements.transaction',
                                            'Transaction'
                                        )}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                            {endorsement.transactioncode
                                                ? getTransactionLabel(
                                                      endorsement.transactioncode
                                                  )
                                                : '-'}
                                        </span>
                                        {endorsement.transactioncode &&
                                            getFinancialType(
                                                endorsement.transactioncode
                                            ) && (
                                                <Badge
                                                    variant={
                                                        getFinancialType(
                                                            endorsement.transactioncode
                                                        ) === 'FIN'
                                                            ? 'warning'
                                                            : 'info'
                                                    }
                                                    size="xs"
                                                >
                                                    {getFinancialType(
                                                        endorsement.transactioncode
                                                    ) === 'FIN'
                                                        ? t(
                                                              'endorsements.categories.financial',
                                                              'Financial'
                                                          )
                                                        : t(
                                                              'endorsements.categories.nonFinancial',
                                                              'Non-Financial'
                                                          )}
                                                </Badge>
                                            )}
                                    </div>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500">
                                        {t(
                                            'endorsements.effectiveDate',
                                            'Date'
                                        )}
                                    </span>
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                        {formatDatePref(
                                            endorsement.effectivedate
                                        )}
                                    </span>
                                </div>
                                {endorsement.lobname && (
                                    <div className="flex justify-between py-2">
                                        <span className="text-sm text-slate-500">
                                            {t('endorsements.lob', 'LOB')}
                                        </span>
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                            {endorsement.lobname}
                                            {endorsement.sublobname
                                                ? ` / ${endorsement.sublobname}`
                                                : ''}
                                        </span>
                                    </div>
                                )}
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
                            endorsementid: endorsement.endorsementid,
                        }}
                    />
                </InformationSidebar>
            )}

            {/* Action Result Modal */}
            <ActionResultModal
                isOpen={showActionResult}
                resultType={actionResultType}
                onClose={handleActionResultClose}
            />

            {/* Workflow Actions Modal — shown when submit returns allowedactions */}
            <QuoteActionsModal
                isOpen={showActionsModal}
                onClose={closeActionsModal}
                onActionSelect={handleEndorsementActionSelect}
                allowedActions={submitEndorsementResponse?.allowedactions}
                wfRequestId={
                    submitEndorsementResponse?.wfrequestid ?? undefined
                }
                onReferralComplete={handleActionResultClose}
            />
        </div>
    )
}

export default EndorsementDetailView
