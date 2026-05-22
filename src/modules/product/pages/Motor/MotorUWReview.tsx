/**
 * Motor UW Review
 * Underwriter review page — 5 tabs: Overview, Coverage, Pricing, Documents, Timeline
 */
import { AlertTriangle, Check, FileText, FileX, Loader2, X } from 'lucide-react'
import React, { useCallback, useState } from 'react'
import { useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PageLoader } from '@/components/ui/loading'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'

import { MotorUWActionBar } from './components/MotorUWActionBar'
import { MotorVehicleTag } from './components/MotorVehicleTag'
import { useMotorUWReviewPage } from './hooks/useMotorUWReviewPage'
import { useMotorValidateAndCalculate } from './hooks/queries/useMotorQueries'
import { MOTOR_COVERAGE_TYPES } from './constants/motor'
import type {
    IMotorPremiumBreakdown,
    IMotorWorkflowHistoryEntry,
} from './types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

type UWTab = 'overview' | 'coverage' | 'pricing' | 'documents' | 'timeline'

const UW_TABS: { key: UWTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'coverage', label: 'Coverage' },
    { key: 'pricing', label: 'Pricing' },
    { key: 'documents', label: 'Documents' },
    { key: 'timeline', label: 'Timeline' },
]

const COVERAGE_LABELS: Record<string, string> = {
    [MOTOR_COVERAGE_TYPES.PACKAGE]: 'Package Policy',
    [MOTOR_COVERAGE_TYPES.BUNDLED]: 'Bundled Policy',
    [MOTOR_COVERAGE_TYPES.LIABILITY]: 'Third Party Only',
    [MOTOR_COVERAGE_TYPES.STANDALONE_OD]: 'Standalone OD',
}

const STATUS_TIMELINE_COLORS: Record<string, string> = {
    DRFT: 'bg-gray-400',
    QUOT: 'bg-blue-500',
    REFUW: 'bg-amber-500',
    APPR: 'bg-green-500',
    REJT: 'bg-red-500',
    ISSD: 'bg-emerald-600',
    PRCD: 'bg-blue-500',
    RETN: 'bg-orange-500',
}

export const MotorUWReview = overridable('MotorUWReview', () => {
    const { id } = useParams<{ id: string }>()
    const { t } = useTranslation()

    const {
        quotationInfo,
        vehicleData,
        coverageData,
        proposerData,
        premiumData,
        documentsData,
        isLoading,
        isActing,
        handleAction,
    } = useMotorUWReviewPage(id ?? '')

    const [activeTab, setActiveTab] = useState<UWTab>('overview')
    const [loadingOverride, setLoadingOverride] = useState(false)
    const [uwLoadingPct, setUwLoadingPct] = useState(0)
    const [uwDiscountPct, setUwDiscountPct] = useState(0)
    const [overridePremium, setOverridePremium] =
        useState<IMotorPremiumBreakdown | null>(null)

    const { mutateAsync: runCalculate } = useMotorValidateAndCalculate()

    const handleRecalculate = useCallback(async () => {
        if (!id) return
        setLoadingOverride(true)
        try {
            const result = await runCalculate({
                quotationid: id,
                formData: {
                    ...(premiumData as Record<string, unknown>),
                    uwLoadingPercent: uwLoadingPct,
                    uwDiscountPercent: uwDiscountPct,
                } as Parameters<typeof runCalculate>[0]['formData'],
            })
            setOverridePremium(result as unknown as IMotorPremiumBreakdown)
        } finally {
            setLoadingOverride(false)
        }
    }, [id, runCalculate, premiumData, uwLoadingPct, uwDiscountPct])

    if (isLoading) return <PageLoader />

    const wfHistory =
        (quotationInfo?.wfHistory as
            | IMotorWorkflowHistoryEntry[]
            | undefined) ?? []
    const stpFailureReason = quotationInfo?.stpFailureReason as
        | string
        | undefined
    const currentStatus = quotationInfo?.status as string | undefined

    // Cast attribute data to typed records
    const vehicle = vehicleData as
        | {
              registrationNumber?: string
              segment?: string
              make?: string
              model?: string
              variant?: string
              year?: number
              fuelType?: string
          }
        | undefined

    const coverage = coverageData as
        | {
              coverageType?: string
              selectedIDV?: number
              minIDV?: number
              maxIDV?: number
              recommendedIDV?: number
              selectedAddOns?: string[]
              addOnPremiums?: {
                  addOnCode: string
                  addOnName: string
                  amount: number
              }[]
          }
        | undefined

    const proposer = proposerData as
        | {
              proposerName?: string
              dob?: string
              pan?: string
              mobile?: string
              email?: string
          }
        | undefined

    const premium = (overridePremium ?? premiumData) as
        | {
              odPremium?: number
              tpPremium?: number
              addOnPremiums?: {
                  addOnCode: string
                  addOnName: string
                  amount: number
              }[]
              ncbDiscount?: number
              netPremium?: number
              gst?: number
              totalPremium?: number
          }
        | undefined

    const docs = documentsData as
        | Record<string, { name?: string; uploaded?: boolean }>
        | undefined

    return (
        <ErrorBoundary label="Motor UW Review">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                <div className="max-w-6xl mx-auto space-y-6">
                    {/* Header */}
                    <div className="flex items-start justify-between flex-wrap gap-3">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {t('motor.uwReview.title', 'UW Review — Motor')}
                            </h1>
                            {stpFailureReason && (
                                <p className="mt-1 text-sm text-amber-600 dark:text-amber-400 font-medium">
                                    {t(
                                        'motor.uwReview.referred',
                                        'Referred for underwriting review'
                                    )}
                                </p>
                            )}
                        </div>
                        {currentStatus && (
                            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                                {currentStatus}
                            </span>
                        )}
                    </div>

                    {/* Tabs */}
                    <div>
                        <div className="flex gap-0.5 border-b border-gray-200 dark:border-slate-700 overflow-x-auto">
                            {UW_TABS.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors
                                        ${
                                            activeTab === tab.key
                                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="bg-white dark:bg-slate-800 rounded-b-xl border border-t-0 border-gray-200 dark:border-slate-700 p-6">
                            {/* ── Tab 1: Overview ── */}
                            {activeTab === 'overview' && (
                                <div className="space-y-5">
                                    {/* Vehicle tag */}
                                    {id && (
                                        <div className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-700">
                                            <MotorVehicleTag quotationId={id} />
                                        </div>
                                    )}

                                    {/* Proposer summary */}
                                    {proposer && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                                                Proposer
                                            </h3>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                                {[
                                                    {
                                                        label: 'Name',
                                                        value: proposer.proposerName,
                                                    },
                                                    {
                                                        label: 'DOB',
                                                        value: proposer.dob,
                                                    },
                                                    {
                                                        label: 'PAN',
                                                        value: proposer.pan,
                                                    },
                                                    {
                                                        label: 'Mobile',
                                                        value: proposer.mobile,
                                                    },
                                                    {
                                                        label: 'Email',
                                                        value: proposer.email,
                                                    },
                                                ]
                                                    .filter((f) => f.value)
                                                    .map((f) => (
                                                        <div key={f.label}>
                                                            <p className="text-xs text-gray-400 dark:text-gray-500">
                                                                {f.label}
                                                            </p>
                                                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                                                                {f.value}
                                                            </p>
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* STP failure callout */}
                                    {stpFailureReason && (
                                        <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl">
                                            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                                                    Referred — Non-STP
                                                </p>
                                                <p className="text-sm text-amber-600 dark:text-amber-500 mt-0.5">
                                                    {stpFailureReason}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Risk indicator chips */}
                                    {vehicle && (
                                        <div className="flex flex-wrap gap-2">
                                            {vehicle.year && (
                                                <span className="text-xs px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400">
                                                    Yr: {vehicle.year} (
                                                    {new Date().getFullYear() -
                                                        vehicle.year}{' '}
                                                    yrs old)
                                                </span>
                                            )}
                                            {coverage?.selectedAddOns &&
                                                coverage.selectedAddOns.length >
                                                    0 && (
                                                    <span className="text-xs px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400">
                                                        {
                                                            coverage
                                                                .selectedAddOns
                                                                .length
                                                        }{' '}
                                                        Add-ons
                                                    </span>
                                                )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ── Tab 2: Coverage ── */}
                            {activeTab === 'coverage' && (
                                <div className="space-y-5">
                                    {coverage?.coverageType && (
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                Coverage Type:
                                            </span>
                                            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400">
                                                {COVERAGE_LABELS[
                                                    coverage.coverageType
                                                ] ?? coverage.coverageType}
                                            </span>
                                        </div>
                                    )}

                                    {/* IDV */}
                                    {coverage?.selectedIDV != null && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                                Insured Declared Value (IDV)
                                            </h3>
                                            <div className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-700">
                                                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                                    {fmt(coverage.selectedIDV)}
                                                </p>
                                                {coverage.minIDV != null &&
                                                    coverage.maxIDV != null && (
                                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                                            Range:{' '}
                                                            {fmt(
                                                                coverage.minIDV
                                                            )}{' '}
                                                            —{' '}
                                                            {fmt(
                                                                coverage.maxIDV
                                                            )}
                                                        </p>
                                                    )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Add-ons */}
                                    {coverage?.addOnPremiums &&
                                        coverage.addOnPremiums.length > 0 && (
                                            <div>
                                                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                                    Add-ons
                                                </h3>
                                                <div className="space-y-2">
                                                    {coverage.addOnPremiums.map(
                                                        (ao) => (
                                                            <div
                                                                key={
                                                                    ao.addOnCode
                                                                }
                                                                className="flex items-center justify-between py-2 px-3
                                                                   border border-gray-100 dark:border-slate-700 rounded-lg"
                                                            >
                                                                <div className="flex items-center gap-2">
                                                                    <Check className="w-4 h-4 text-green-500" />
                                                                    <span className="text-sm text-gray-700 dark:text-gray-300">
                                                                        {
                                                                            ao.addOnName
                                                                        }
                                                                    </span>
                                                                </div>
                                                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                                    +
                                                                    {fmt(
                                                                        ao.amount
                                                                    )}
                                                                </span>
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                </div>
                            )}

                            {/* ── Tab 3: Pricing ── */}
                            {activeTab === 'pricing' && (
                                <div className="space-y-6">
                                    {/* Premium breakdown table */}
                                    {premium && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                                                Premium Breakdown
                                            </h3>
                                            <div className="space-y-2 text-sm">
                                                {(premium.odPremium ?? 0) >
                                                    0 && (
                                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-700">
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            OD Premium
                                                        </span>
                                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                                            {fmt(
                                                                premium.odPremium!
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                                {(premium.tpPremium ?? 0) >
                                                    0 && (
                                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-700">
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            TP Premium
                                                        </span>
                                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                                            {fmt(
                                                                premium.tpPremium!
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                                {premium.addOnPremiums?.map(
                                                    (ao) => (
                                                        <div
                                                            key={ao.addOnCode}
                                                            className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-700 pl-4"
                                                        >
                                                            <span className="text-gray-500 dark:text-gray-400">
                                                                ↳ {ao.addOnName}
                                                            </span>
                                                            <span className="text-gray-700 dark:text-gray-300">
                                                                +
                                                                {fmt(ao.amount)}
                                                            </span>
                                                        </div>
                                                    )
                                                )}
                                                {(premium.ncbDiscount ?? 0) >
                                                    0 && (
                                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-700">
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            NCB Discount
                                                        </span>
                                                        <span className="text-green-600 dark:text-green-400 font-medium">
                                                            -
                                                            {fmt(
                                                                premium.ncbDiscount!
                                                            )}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-700">
                                                    <span className="text-gray-600 dark:text-gray-400">
                                                        Net Premium
                                                    </span>
                                                    <span className="font-medium text-gray-900 dark:text-gray-100">
                                                        {fmt(
                                                            premium.netPremium ??
                                                                0
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-slate-700">
                                                    <span className="text-gray-500 dark:text-gray-400 text-xs">
                                                        GST (18%)
                                                    </span>
                                                    <span className="text-gray-600 dark:text-gray-400 text-xs">
                                                        {fmt(premium.gst ?? 0)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between py-2 bg-gray-50 dark:bg-slate-800/50 rounded-lg px-3 mt-2">
                                                    <span className="font-bold text-gray-900 dark:text-gray-100">
                                                        Total Premium
                                                    </span>
                                                    <span className="font-bold text-lg text-gray-900 dark:text-gray-100">
                                                        {fmt(
                                                            premium.totalPremium ??
                                                                0
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* UW Override section */}
                                    <div className="border-t border-gray-200 dark:border-slate-700 pt-5">
                                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                                            UW Overrides
                                        </h3>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                                    Loading %
                                                </label>
                                                <div className="flex items-center">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={50}
                                                        value={uwLoadingPct}
                                                        onChange={(e) =>
                                                            setUwLoadingPct(
                                                                Math.min(
                                                                    50,
                                                                    Math.max(
                                                                        0,
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    )
                                                                )
                                                            )
                                                        }
                                                        className="w-full px-3 py-2 rounded-l-lg border border-r-0
                                                                   border-gray-300 dark:border-slate-600
                                                                   bg-white dark:bg-slate-800
                                                                   text-gray-900 dark:text-gray-100 text-sm
                                                                   focus:outline-none focus:ring-2 focus:ring-primary-500"
                                                    />
                                                    <span
                                                        className="px-3 py-2 rounded-r-lg border border-gray-300 dark:border-slate-600
                                                                     bg-gray-50 dark:bg-slate-700 text-gray-500 dark:text-gray-400 text-sm"
                                                    >
                                                        %
                                                    </span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                                    Additional Discount %
                                                </label>
                                                <div className="flex items-center">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={20}
                                                        value={uwDiscountPct}
                                                        onChange={(e) =>
                                                            setUwDiscountPct(
                                                                Math.min(
                                                                    20,
                                                                    Math.max(
                                                                        0,
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    )
                                                                )
                                                            )
                                                        }
                                                        className="w-full px-3 py-2 rounded-l-lg border border-r-0
                                                                   border-gray-300 dark:border-slate-600
                                                                   bg-white dark:bg-slate-800
                                                                   text-gray-900 dark:text-gray-100 text-sm
                                                                   focus:outline-none focus:ring-2 focus:ring-primary-500"
                                                    />
                                                    <span
                                                        className="px-3 py-2 rounded-r-lg border border-gray-300 dark:border-slate-600
                                                                     bg-gray-50 dark:bg-slate-700 text-gray-500 dark:text-gray-400 text-sm"
                                                    >
                                                        %
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void handleRecalculate()
                                            }
                                            disabled={loadingOverride}
                                            className="flex items-center gap-2 px-4 py-2 rounded-lg
                                                       bg-primary-600 hover:bg-primary-700
                                                       dark:bg-primary-500 dark:hover:bg-primary-600
                                                       text-white text-sm font-medium transition-colors
                                                       disabled:opacity-50"
                                        >
                                            {loadingOverride && (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            )}
                                            Recalculate with Overrides
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* ── Tab 4: Documents ── */}
                            {activeTab === 'documents' && (
                                <div className="space-y-3">
                                    {docs && Object.keys(docs).length > 0 ? (
                                        Object.entries(docs).map(
                                            ([docId, docInfo]) => (
                                                <div
                                                    key={docId}
                                                    className="flex items-center justify-between p-4
                                                           border border-gray-200 dark:border-slate-700 rounded-xl"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <FileText className="w-5 h-5 text-primary-500 shrink-0" />
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                                {docId
                                                                    .replace(
                                                                        /_/g,
                                                                        ' '
                                                                    )
                                                                    .replace(
                                                                        /\b\w/g,
                                                                        (c) =>
                                                                            c.toUpperCase()
                                                                    )}
                                                            </p>
                                                            {docInfo.name && (
                                                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                                                    {
                                                                        docInfo.name
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {docInfo.uploaded ? (
                                                            <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                                                                <Check className="w-4 h-4" />{' '}
                                                                Uploaded
                                                            </span>
                                                        ) : (
                                                            <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                                                                <X className="w-4 h-4" />{' '}
                                                                Pending
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        )
                                    ) : (
                                        <div className="flex flex-col items-center gap-3 py-10 text-center">
                                            <FileX className="w-10 h-10 text-gray-300 dark:text-gray-600" />
                                            <p className="text-sm text-gray-400 dark:text-gray-500">
                                                No documents uploaded
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ── Tab 5: Timeline ── */}
                            {activeTab === 'timeline' && (
                                <div>
                                    {wfHistory.length === 0 ? (
                                        <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">
                                            No workflow history yet
                                        </p>
                                    ) : (
                                        <ol className="relative border-l border-gray-200 dark:border-slate-700 ml-3 space-y-6">
                                            {wfHistory.map((entry, idx) => (
                                                <li key={idx} className="ml-6">
                                                    <span
                                                        className={`absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-800
                                                            ${STATUS_TIMELINE_COLORS[entry.toStatus] ?? 'bg-gray-400'}`}
                                                    />
                                                    <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-700">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                                                {entry.action}
                                                            </p>
                                                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                                                {entry.actionAt
                                                                    ? new Date(
                                                                          entry.actionAt
                                                                      ).toLocaleString(
                                                                          'en-IN',
                                                                          {
                                                                              dateStyle:
                                                                                  'medium',
                                                                              timeStyle:
                                                                                  'short',
                                                                          }
                                                                      )
                                                                    : '—'}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                                            By {entry.actionBy}{' '}
                                                            &bull;{' '}
                                                            {entry.fromStatus} →{' '}
                                                            {entry.toStatus}
                                                        </p>
                                                        {entry.remarks && (
                                                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5 italic">
                                                                "{entry.remarks}
                                                                "
                                                            </p>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ol>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Workflow Action Bar */}
                    {id && (
                        <MotorUWActionBar
                            quotationId={id}
                            isUWView
                            status={currentStatus}
                            wfRequestId={
                                quotationInfo?.wfRequestId as string | undefined
                            }
                        />
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
})
