import { clsx } from 'clsx'
import {
    ArrowLeft,
    FileEdit,
    Send,
    AlertTriangle,
    Loader2,
    CheckCircle2,
    FileText,
    Search,
    ShieldCheck,
    ShieldPlus,
    Smartphone,
    RefreshCw,
    UserMinus,
    UserPlus,
    MapPin,
    Ban,
    RotateCcw,
    Calendar,
    CreditCard,
    Shield,
    Building2,
    Car,
    Heart,
    Percent,
    Receipt,
    Scale,
    ArrowRightLeft,
    Pencil,
    Layers,
    LayoutGrid,
    ChevronUp,
    ChevronDown,
    Phone,
    PenLine,
    Sparkles,
    Clock,
    Plus,
    X,
    Filter,
    TrendingUp,
    TrendingDown,
    type LucideIcon,
} from 'lucide-react'
import React, { useMemo, useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGoBack } from '@/hooks'

import { PageLoader } from '@/components/ui'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select } from '@/components/ui/form-inputs/Select'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { TabButton } from '@/components/ui/TabButton'
import { VALIDATION } from '@/constants/appConfig'
import { getCurrentCurrencySymbol } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { useLobSubLobMaster, useMasterKeywordOptions } from '@/hooks/queries'
import {
    useSecureParamWithContext,
    useSecureNavigate,
} from '@/hooks/useSecureUrl'
import { DynamicSectionRenderer } from '@/pages/NewBusiness/Shared/components/DynamicSectionRenderer'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import type { PolicyDetail } from '@/services/policyService'
import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig/types'
import type {
    EndorsementTypeOption,
    IPolicyForEndorsement,
} from '@/types/endorsement.types'

import {
    QuoteActionsModal,
    type SubmitQuoteResponse,
} from '@/modules/product/pages/NewBusiness/Shared/components/QuoteActionsModal'
import { useInitiateEndorsement } from './hooks/useInitiateEndorsement'

// ===== Transaction Icon Mapping =====
const TRANSACTION_ICON_MAP: Record<string, LucideIcon> = {
    // Cancellation
    MA_CAID: Ban,
    MA_CINS: Ban,
    MA_CAFL: Ban,
    // Name / Customer changes
    MA_CNOH: UserPlus,
    MA_ANOH: UserPlus,
    // Address changes
    MA_CADR: MapPin,
    MA_CHGA: MapPin,
    // Deletion / Removal
    MA_DCLW: UserMinus,
    MA_DRSK: UserMinus,
    // Addition
    MA_ACLW: Shield,
    MA_ARSK: Shield,
    MA_ACVR: Shield,
    // Renewal / Reinstatement
    MA_RNWL: RotateCcw,
    MA_RIST: RotateCcw,
    // Date changes
    MA_CPED: Calendar,
    MA_EXTN: Calendar,
    // Premium / Payment
    MA_PREM: CreditCard,
    MA_RFND: Receipt,
    MA_PRRT: Percent,
    // Sum Assured / Coverage
    MA_CSAS: Scale,
    MA_CCVR: ArrowRightLeft,
    // Conversion
    MA_ECVT: ArrowRightLeft,
    MA_CVRT: ArrowRightLeft,
    // Vehicle / Asset
    MA_CHVH: Car,
    // Nominee / Beneficiary
    MA_CNOM: Heart,
    MA_ANBF: Heart,
    // Agent / Broker
    MA_CAGT: Building2,
    // General amendment
    MA_GNRL: Pencil,
}

function getTransactionIcon(
    code: string,
    name: string,
    _financialtype: string
): LucideIcon | null {
    // Exact code match
    if (TRANSACTION_ICON_MAP[code]) return TRANSACTION_ICON_MAP[code]

    // Name-based heuristic
    const lower = (name || '').toLowerCase()
    if (lower.includes('cancel')) return Ban
    if (lower.includes('address')) return MapPin
    if (lower.includes('name change') || lower.includes('holder'))
        return UserPlus
    if (lower.includes('nominee') || lower.includes('beneficiary')) return Heart
    if (lower.includes('addition') || lower.includes('add ')) return Shield
    if (lower.includes('delet') || lower.includes('remov')) return UserMinus
    if (lower.includes('renew') || lower.includes('reinstat')) return RotateCcw
    if (
        lower.includes('date') ||
        lower.includes('period') ||
        lower.includes('extension')
    )
        return Calendar
    if (
        lower.includes('premium') ||
        lower.includes('payment') ||
        lower.includes('refund')
    )
        return CreditCard
    if (
        lower.includes('sum ') ||
        lower.includes('coverage') ||
        lower.includes('cover')
    )
        return Scale
    if (lower.includes('convert') || lower.includes('transfer'))
        return ArrowRightLeft
    if (lower.includes('agent') || lower.includes('broker')) return Building2
    if (
        lower.includes('vehicle') ||
        lower.includes('motor') ||
        lower.includes('car')
    )
        return Car
    if (
        lower.includes('clause') ||
        lower.includes('warranty') ||
        lower.includes('exclusion')
    )
        return Shield

    // null = use currency symbol for FIN, FileText for NONFIN
    return null
}

/** Renders the transaction icon — uses currency symbol text for FIN fallback */
const TransactionIcon: React.FC<{
    code: string
    name: string
    financialtype: string
    className?: string
}> = ({ code, name, financialtype, className }) => {
    const Icon = getTransactionIcon(code, name, financialtype)
    if (Icon) return <Icon className={className} />
    if (financialtype === 'FIN') {
        return (
            <span className={clsx('font-bold leading-none', className)}>
                {getCurrentCurrencySymbol()}
            </span>
        )
    }
    return <FileText className={className} />
}

// ===== Card Color Schemes (rotating per-item) =====
const CARD_COLOR_SCHEMES = [
    {
        bg: 'from-violet-100 to-violet-50 dark:from-violet-900/40 dark:to-violet-900/20',
        text: 'text-violet-600 dark:text-violet-400',
        shadow: 'shadow-violet-200/50 dark:shadow-violet-900/30',
    },
    {
        bg: 'from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-900/20',
        text: 'text-emerald-600 dark:text-emerald-400',
        shadow: 'shadow-emerald-200/50 dark:shadow-emerald-900/30',
    },
    {
        bg: 'from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-900/20',
        text: 'text-rose-600 dark:text-rose-400',
        shadow: 'shadow-rose-200/50 dark:shadow-rose-900/30',
    },
    {
        bg: 'from-cyan-100 to-cyan-50 dark:from-cyan-900/40 dark:to-cyan-900/20',
        text: 'text-cyan-600 dark:text-cyan-400',
        shadow: 'shadow-cyan-200/50 dark:shadow-cyan-900/30',
    },
    {
        bg: 'from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-900/20',
        text: 'text-amber-600 dark:text-amber-400',
        shadow: 'shadow-amber-200/50 dark:shadow-amber-900/30',
    },
    {
        bg: 'from-indigo-100 to-indigo-50 dark:from-indigo-900/40 dark:to-indigo-900/20',
        text: 'text-indigo-600 dark:text-indigo-400',
        shadow: 'shadow-indigo-200/50 dark:shadow-indigo-900/30',
    },
    {
        bg: 'from-pink-100 to-pink-50 dark:from-pink-900/40 dark:to-pink-900/20',
        text: 'text-pink-600 dark:text-pink-400',
        shadow: 'shadow-pink-200/50 dark:shadow-pink-900/30',
    },
    {
        bg: 'from-teal-100 to-teal-50 dark:from-teal-900/40 dark:to-teal-900/20',
        text: 'text-teal-600 dark:text-teal-400',
        shadow: 'shadow-teal-200/50 dark:shadow-teal-900/30',
    },
] as const

// ===== Policy Info Bar (compact, shown on smaller screens above xl) =====
const PolicyInfoBar: React.FC<{
    policy: IPolicyForEndorsement
    policyDetail: PolicyDetail | null
    isLoading: boolean
}> = ({ policy, policyDetail, isLoading }) => {
    const { t } = useTranslation()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    const lobName = getLobDisplay(lobSubLobData, policy.lob) || policy.lob
    const subLobName =
        getSubLobDisplay(lobSubLobData, policy.sublob) || policy.sublob
    const detail = policyDetail as unknown as Record<string, unknown> | null
    const sumAssured = (detail?.sumassured as number) || 0

    return (
        <div className="lg:hidden">
            <div
                className={clsx(
                    'flex items-center gap-4 flex-wrap px-4 py-3 rounded-xl border',
                    'bg-linear-to-r from-slate-50 via-white to-slate-50',
                    'dark:from-slate-800/80 dark:via-slate-800/60 dark:to-slate-800/80',
                    'border-slate-200/70 dark:border-slate-700/50'
                )}
            >
                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-xs shadow-primary-500/25 shrink-0">
                    <FileText className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 shrink-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                        {policy.policyId}
                    </p>
                    {policy.proposerName && policy.proposerName !== '-' && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {policy.proposerName}
                        </p>
                    )}
                </div>
                <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 border-l border-slate-200 dark:border-slate-700 pl-3">
                    <span>{policy.productName || '—'}</span>
                    <span className="text-slate-300 dark:text-slate-600">
                        |
                    </span>
                    <span>
                        {lobName} / {subLobName}
                    </span>
                    {sumAssured > 0 && (
                        <>
                            <span className="text-slate-300 dark:text-slate-600">
                                |
                            </span>
                            <span>
                                {t('endorsements.sa', 'SA')}:{' '}
                                {getCurrentCurrencySymbol()}{' '}
                                {sumAssured.toLocaleString()}
                            </span>
                        </>
                    )}
                </div>
                {isLoading && (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-400 ml-auto shrink-0" />
                )}
            </div>
        </div>
    )
}

// ===== Policy Sidebar (full, shown on xl+ screens) =====
const PolicySidebar: React.FC<{
    policy: IPolicyForEndorsement
    policyDetail: PolicyDetail | null
    isLoading: boolean
    selectedType?: EndorsementTypeOption
    categories?: { category: string; types: EndorsementTypeOption[] }[]
}> = ({ policy, policyDetail, isLoading, selectedType, categories = [] }) => {
    const { t } = useTranslation()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const { data: masterData } = useMasterKeywordOptions(['POLICYSTATUS'])
    const [showEndoHistory, setShowEndoHistory] = useState(false)

    const lobName = getLobDisplay(lobSubLobData, policy.lob) || policy.lob
    const subLobName =
        getSubLobDisplay(lobSubLobData, policy.sublob) || policy.sublob

    const detail = policyDetail as unknown as Record<string, unknown> | null
    const policyStatusCode =
        (detail?.policystatus as string) || policy.policystatus || ''
    const policyStatusOption = masterData?.POLICYSTATUS?.find(
        (opt: { value: string; label: string }) =>
            opt.value === policyStatusCode
    )
    const policyStatus = policyStatusOption?.label || policyStatusCode
    const effectiveDate =
        (detail?.effectivedate as string) || policy.effectivedate || ''
    const endorsementList = Array.isArray(detail?.endorsementdetails)
        ? (detail.endorsementdetails as Record<string, unknown>[])
        : []
    const endorsementCount = endorsementList.length

    // Policy-specific fields — use detail API data, fall back to policy list data
    const inceptionDate =
        (detail?.inceptiondate as string) || policy.effectivedate || ''
    const expiryDate =
        (detail?.expirydate as string) ||
        (detail?.policyenddate as string) ||
        policy.policyenddate ||
        ''
    const sumInsured =
        (detail?.suminsured as number) ||
        (detail?.sumassured as number) ||
        policy.suminsured ||
        0
    const totalPremium =
        (detail?.totalpremium as number) ||
        (detail?.grosspremium as number) ||
        policy.totalpremium ||
        0
    const curr = getCurrentCurrencySymbol()

    // Customer name from detail API or from policy list
    const customerDetails = detail?.customerdetails as
        | { basicdetails?: Record<string, unknown> }
        | undefined
    const customerName =
        (customerDetails?.basicdetails?.fullname as string) ||
        policy.proposerName ||
        ''
    const agentName = (detail?.agentname as string) || policy.agentname || ''
    const issuanceDate =
        (detail?.issuancedate as string) || policy.issuancedate || ''

    // Build a lookup map: transactioncode → transactionname from endorsement types
    const typeNameMap = useMemo(() => {
        const map: Record<string, string> = {}
        for (const cat of categories) {
            for (const et of cat.types) {
                if (et.transactionname)
                    map[et.transactioncode] = et.transactionname
            }
        }
        return map
    }, [categories])

    return (
        <div className="sticky top-20 space-y-3">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
                {/* Policy number + customer name — prominent header */}
                <div className="flex items-stretch">
                    <div className="w-1 bg-primary-500 shrink-0 rounded-r-full" />
                    <div className="flex-1 px-4 py-4">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate font-mono">
                                    {policy.policyId}
                                </p>
                                {customerName && customerName !== '-' && (
                                    <p className="text-[13px] font-medium text-slate-600 dark:text-slate-300 truncate mt-0.5">
                                        {customerName}
                                    </p>
                                )}
                            </div>
                            {isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin text-slate-400 shrink-0" />
                            ) : policyStatus ? (
                                <StatusBadge status={policyStatus} />
                            ) : null}
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-slate-100 dark:bg-slate-700/50" />

                {/* Key fields — clean rows */}
                <div className="px-4 py-3.5 space-y-3">
                    <div className="flex items-baseline justify-between gap-4">
                        <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                            {t('endorsements.product', 'Product')}
                        </span>
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 text-right truncate">
                            {policy.productName || '—'}
                        </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                        <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                            {t('endorsements.lob', 'LOB')}
                        </span>
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 text-right truncate">
                            {lobName} / {subLobName}
                        </span>
                    </div>
                    {effectiveDate && (
                        <div className="flex items-baseline justify-between gap-4">
                            <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                                {t(
                                    'endorsements.effectiveDate',
                                    'Effective Date'
                                )}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {effectiveDate}
                            </span>
                        </div>
                    )}
                    {expiryDate && (
                        <div className="flex items-baseline justify-between gap-4">
                            <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                                {t('endorsements.expiryDate', 'Expiry')}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {expiryDate}
                            </span>
                        </div>
                    )}
                    {agentName && (
                        <div className="flex items-baseline justify-between gap-4">
                            <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                                {t('endorsements.agent', 'Agent')}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 text-right truncate">
                                {agentName}
                            </span>
                        </div>
                    )}
                    {issuanceDate && (
                        <div className="flex items-baseline justify-between gap-4">
                            <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                                {t('endorsements.issuanceDate', 'Issued')}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {issuanceDate}
                            </span>
                        </div>
                    )}
                </div>

                {/* Premium & Sum Insured */}
                {(sumInsured > 0 || totalPremium > 0) && (
                    <>
                        <div className="h-px bg-slate-100 dark:bg-slate-700/50" />
                        <div className="px-4 py-3 space-y-3">
                            {sumInsured > 0 && (
                                <div className="flex items-baseline justify-between gap-4">
                                    <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                                        {t(
                                            'endorsements.sumInsured',
                                            'Sum Insured'
                                        )}
                                    </span>
                                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                                        {curr}
                                        {sumInsured.toLocaleString('en-IN')}
                                    </span>
                                </div>
                            )}
                            {totalPremium > 0 && (
                                <div className="flex items-baseline justify-between gap-4">
                                    <span className="text-[13px] text-slate-400 dark:text-slate-500 shrink-0">
                                        {t(
                                            'endorsements.totalPremium',
                                            'Premium'
                                        )}
                                    </span>
                                    <span className="text-sm font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                        {curr}
                                        {totalPremium.toLocaleString('en-IN')}
                                    </span>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Endorsement History Button */}
                {endorsementCount > 0 && (
                    <>
                        <div className="h-px bg-slate-100 dark:bg-slate-700/50" />
                        <div className="px-4 py-3">
                            <button
                                type="button"
                                onClick={() => setShowEndoHistory(true)}
                                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                    <span className="text-[13px] font-medium text-slate-600 dark:text-slate-300">
                                        {t(
                                            'endorsements.endorsementHistory',
                                            'Endorsement History'
                                        )}
                                    </span>
                                </div>
                                <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-[11px] font-bold text-primary-700 dark:text-primary-300">
                                    {endorsementCount}
                                </span>
                            </button>
                        </div>
                    </>
                )}
            </div>

            {/* Endorsement History Modal */}
            {showEndoHistory && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
                    onClick={() => setShowEndoHistory(false)}
                >
                    <div
                        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700/60 w-full max-w-xl max-h-[85vh] overflow-hidden flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal header */}
                        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 dark:border-slate-700/50">
                            <div>
                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                    {t(
                                        'endorsements.endorsementHistory',
                                        'Endorsement History'
                                    )}
                                </h3>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                    {policy.policyId} &middot;{' '}
                                    {endorsementCount}{' '}
                                    {endorsementCount === 1
                                        ? 'endorsement'
                                        : 'endorsements'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowEndoHistory(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        {/* Modal body — scrollable timeline */}
                        <div className="flex-1 overflow-y-auto px-5 py-4">
                            <div className="space-y-0">
                                {endorsementList.map(
                                    (
                                        endo: Record<string, unknown>,
                                        i: number
                                    ) => {
                                        const endoId =
                                            (endo.endorsementid as string) || ''
                                        const endoCode =
                                            (endo.transactioncode as string) ||
                                            ''
                                        const endoName =
                                            (endo.transactionname as string) ||
                                            typeNameMap[endoCode] ||
                                            endoCode
                                        const endoDate =
                                            (endo.effectivedate as string) || ''
                                        const endoCompletionDate =
                                            (endo.completiondate as string) ||
                                            ''
                                        const endoStatus =
                                            (endo.status as string) || ''
                                        const endoStatusName =
                                            (endo.statusname as string) ||
                                            endoStatus
                                        const endoAmount =
                                            (endo.amount as number) || 0
                                        const paymentStatus =
                                            (endo.paymentstatus as string) || ''

                                        // Extract premium data from calcoutputvalues (stored in calcoutputvalue table)
                                        const calcOutput =
                                            endo.calcoutputvalues as Record<
                                                string,
                                                Record<
                                                    string,
                                                    Record<
                                                        string,
                                                        Record<string, number>
                                                    >
                                                >
                                            > | null
                                        const getCalcVal = (
                                            section: string,
                                            key: string
                                        ): number => {
                                            try {
                                                return (
                                                    calcOutput?.[section]?.[
                                                        'PR'
                                                    ]?.[key]?.['0'] ?? 0
                                                )
                                            } catch {
                                                return 0
                                            }
                                        }

                                        const odDiff = getCalcVal(
                                            'EndorsementPremiumDifference',
                                            'NET_OD_PREM'
                                        )
                                        const tpDiff = getCalcVal(
                                            'EndorsementPremiumDifference',
                                            'NET_TP_PREM'
                                        )
                                        const premiumDiff =
                                            odDiff + tpDiff || endoAmount
                                        const newOd = getCalcVal(
                                            'NewEndorsementPremium',
                                            'NET_OD_PREM'
                                        )
                                        const newTp = getCalcVal(
                                            'NewEndorsementPremium',
                                            'NET_TP_PREM'
                                        )
                                        const revisedPremium = newOd + newTp
                                        const hasPremiumData =
                                            premiumDiff !== 0 ||
                                            revisedPremium !== 0

                                        // Workflow progress
                                        const journeyComplete =
                                            (endo.journeycomplete as string) ||
                                            ''
                                        const decisionComplete =
                                            (endo.decisioncomplete as string) ||
                                            ''
                                        const issuanceComplete =
                                            (endo.issuanceprocesscomplete as string) ||
                                            ''
                                        const workflowSteps = [
                                            {
                                                label: 'Journey',
                                                done:
                                                    journeyComplete === 'CMPL',
                                            },
                                            {
                                                label: 'Decision',
                                                done:
                                                    decisionComplete === 'CMPL',
                                            },
                                            {
                                                label: 'Issuance',
                                                done:
                                                    issuanceComplete === 'CMPL',
                                            },
                                        ]
                                        const completedSteps =
                                            workflowSteps.filter(
                                                (s) => s.done
                                            ).length

                                        const isLast =
                                            i === endorsementList.length - 1

                                        const statusLower =
                                            endoStatusName.toLowerCase()
                                        const isApproved =
                                            statusLower.includes('approv') ||
                                            statusLower.includes('complet')
                                        const isPending =
                                            statusLower.includes('pend') ||
                                            statusLower.includes('inpr') ||
                                            statusLower.includes('new') ||
                                            statusLower.includes('neew')
                                        const isRejected =
                                            statusLower.includes('reject') ||
                                            statusLower.includes('cancel') ||
                                            statusLower.includes('declin')

                                        return (
                                            <div
                                                key={i}
                                                className="flex items-start gap-3"
                                            >
                                                {/* Timeline dot & line */}
                                                <div className="flex flex-col items-center shrink-0 pt-1.5">
                                                    <div
                                                        className={clsx(
                                                            'w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-800',
                                                            i === 0
                                                                ? 'bg-primary-500 dark:bg-primary-400'
                                                                : isApproved
                                                                  ? 'bg-emerald-400 dark:bg-emerald-500'
                                                                  : isRejected
                                                                    ? 'bg-rose-400 dark:bg-rose-500'
                                                                    : 'bg-slate-300 dark:bg-slate-600'
                                                        )}
                                                    />
                                                    {!isLast && (
                                                        <div className="w-px flex-1 min-h-[28px] bg-slate-200 dark:bg-slate-700 mt-0.5" />
                                                    )}
                                                </div>
                                                {/* Content */}
                                                <div className="flex-1 min-w-0 pb-5">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                                                                {endoName}
                                                            </p>
                                                            {endoCode &&
                                                                endoCode !==
                                                                    endoName && (
                                                                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                                                        {
                                                                            endoCode
                                                                        }
                                                                    </span>
                                                                )}
                                                        </div>
                                                        {endoStatusName && (
                                                            <span
                                                                className={clsx(
                                                                    'text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full shrink-0',
                                                                    isApproved
                                                                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                                                        : isRejected
                                                                          ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400'
                                                                          : isPending
                                                                            ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                                                            : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                                                )}
                                                            >
                                                                {endoStatusName}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {/* Dates row */}
                                                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                                                        {endoDate && (
                                                            <span
                                                                className="flex items-center gap-1"
                                                                title="Effective date"
                                                            >
                                                                <Calendar className="w-3 h-3" />
                                                                {endoDate}
                                                            </span>
                                                        )}
                                                        {endoCompletionDate && (
                                                            <span
                                                                className="flex items-center gap-1"
                                                                title="Completion date"
                                                            >
                                                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                                                {
                                                                    endoCompletionDate
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                    {/* Premium / Financial data from calcoutputvalues */}
                                                    {hasPremiumData && (
                                                        <div className="mt-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/50">
                                                            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                                                {premiumDiff !==
                                                                    0 && (
                                                                    <div>
                                                                        <p className="text-[9px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                                                                            Premium
                                                                            Diff
                                                                        </p>
                                                                        <p
                                                                            className={clsx(
                                                                                'text-xs font-semibold tabular-nums mt-0.5',
                                                                                premiumDiff >
                                                                                    0
                                                                                    ? 'text-amber-600 dark:text-amber-400'
                                                                                    : 'text-emerald-600 dark:text-emerald-400'
                                                                            )}
                                                                        >
                                                                            {premiumDiff >
                                                                            0
                                                                                ? '+'
                                                                                : ''}
                                                                            {
                                                                                curr
                                                                            }
                                                                            {Math.abs(
                                                                                premiumDiff
                                                                            ).toLocaleString(
                                                                                'en-IN'
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                {revisedPremium !==
                                                                    0 && (
                                                                    <div>
                                                                        <p className="text-[9px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
                                                                            Revised
                                                                            Premium
                                                                        </p>
                                                                        <p className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 mt-0.5">
                                                                            {
                                                                                curr
                                                                            }
                                                                            {revisedPremium.toLocaleString(
                                                                                'en-IN'
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {/* Workflow progress + payment status */}
                                                    <div className="flex items-center gap-3 mt-1.5">
                                                        {/* Workflow steps */}
                                                        <div
                                                            className="flex items-center gap-1"
                                                            title={workflowSteps
                                                                .map(
                                                                    (s) =>
                                                                        `${s.label}: ${s.done ? 'Done' : 'Pending'}`
                                                                )
                                                                .join(', ')}
                                                        >
                                                            {workflowSteps.map(
                                                                (step, si) => (
                                                                    <div
                                                                        key={si}
                                                                        className={clsx(
                                                                            'w-4 h-1 rounded-full',
                                                                            step.done
                                                                                ? 'bg-emerald-400 dark:bg-emerald-500'
                                                                                : 'bg-slate-200 dark:bg-slate-700'
                                                                        )}
                                                                    />
                                                                )
                                                            )}
                                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-0.5">
                                                                {completedSteps}
                                                                /3
                                                            </span>
                                                        </div>
                                                        {/* Payment status */}
                                                        {paymentStatus && (
                                                            <div className="flex items-center gap-1">
                                                                <span
                                                                    className={clsx(
                                                                        'inline-block w-1.5 h-1.5 rounded-full',
                                                                        paymentStatus ===
                                                                            'CMPL'
                                                                            ? 'bg-emerald-400'
                                                                            : 'bg-amber-400'
                                                                    )}
                                                                />
                                                                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                    {paymentStatus ===
                                                                    'CMPL'
                                                                        ? 'Paid'
                                                                        : paymentStatus}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    {/* Endorsement ID */}
                                                    {endoId && (
                                                        <p className="text-[10px] font-mono text-slate-300 dark:text-slate-600 mt-1">
                                                            {endoId}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    }
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Selected endorsement type */}
            {selectedType && (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
                    <div className="flex items-stretch">
                        <div
                            className={clsx(
                                'w-1 shrink-0',
                                selectedType.financialtype === 'FIN'
                                    ? 'bg-amber-400'
                                    : 'bg-sky-400'
                            )}
                        />
                        <div className="flex-1 px-4 py-3">
                            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                                {t(
                                    'endorsements.selectedService',
                                    'Selected Service'
                                )}
                            </p>
                            <div className="flex items-center gap-2.5">
                                <TransactionIcon
                                    code={selectedType.transactioncode}
                                    name={selectedType.transactionname}
                                    financialtype={selectedType.financialtype}
                                    className={clsx(
                                        'w-4 h-4 shrink-0',
                                        selectedType.financialtype === 'FIN'
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-sky-600 dark:text-sky-400'
                                    )}
                                />
                                <div className="flex-1 min-w-0">
                                    <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 leading-snug truncate">
                                        {selectedType.transactionname}
                                    </p>
                                </div>
                                <Badge
                                    variant={
                                        selectedType.financialtype === 'FIN'
                                            ? 'warning'
                                            : 'info'
                                    }
                                    size="xs"
                                    className="shrink-0"
                                >
                                    {selectedType.financialtype === 'FIN'
                                        ? t(
                                              'endorsements.categories.financial',
                                              'Financial'
                                          )
                                        : t(
                                              'endorsements.categories.nonFinancial',
                                              'Non-Financial'
                                          )}
                                </Badge>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

// ===== Endorsement Type Card =====
const EndorsementTypeCard: React.FC<{
    endorsementType: EndorsementTypeOption
    isSelected: boolean
    isChecking: boolean
    isIneligible: boolean
    colorIndex: number
    onSelect: (code: string) => void
}> = ({
    endorsementType,
    isSelected,
    isChecking,
    isIneligible,
    colorIndex,
    onSelect,
}) => {
    const isFin = endorsementType.financialtype === 'FIN'
    const scheme = CARD_COLOR_SCHEMES[colorIndex % CARD_COLOR_SCHEMES.length]

    return (
        <button
            type="button"
            onClick={() => onSelect(endorsementType.transactioncode)}
            disabled={isChecking}
            className={clsx(
                'group relative flex items-start gap-3.5 p-4 rounded-xl border text-left w-full',
                'transition-all duration-300 ease-out overflow-hidden',
                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                isSelected && isIneligible
                    ? [
                          // Selected but ineligible — rose accent
                          'border-rose-300/80 dark:border-rose-700/50',
                          'bg-linear-to-br from-rose-50/80 via-white to-rose-50/30',
                          'dark:from-rose-950/30 dark:via-slate-800/90 dark:to-rose-950/20',
                          'shadow-[0_2px_12px_rgba(244,63,94,0.1)]',
                      ]
                    : isSelected
                      ? [
                            // Selected + eligible/checking — primary accent
                            'border-primary-300/80 dark:border-primary-600/50',
                            'bg-linear-to-br from-primary-50/90 via-white to-primary-50/50',
                            'dark:from-primary-950/40 dark:via-slate-800/90 dark:to-primary-950/30',
                            'shadow-[0_4px_20px_rgba(var(--color-primary-500-rgb,59,130,246),0.12),0_1px_3px_rgba(0,0,0,0.04)]',
                            'dark:shadow-[0_4px_20px_rgba(var(--color-primary-500-rgb,59,130,246),0.08)]',
                        ]
                      : [
                            // Default — subtle glass card
                            'border-slate-200/70 dark:border-slate-700/50',
                            'bg-linear-to-br from-white via-white to-slate-50/50',
                            'dark:from-slate-800/80 dark:via-slate-800/60 dark:to-slate-850/80',
                            'hover:border-primary-200/80 dark:hover:border-primary-700/60',
                            'hover:shadow-[0_8px_24px_rgba(15,23,42,0.06),0_2px_6px_rgba(15,23,42,0.03)]',
                            'dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.2)]',
                            'hover:-translate-y-0.5',
                        ],
                isChecking && 'opacity-60 cursor-wait pointer-events-none'
            )}
        >
            {/* Selection accent line */}
            <div
                className={clsx(
                    'absolute top-0 left-0 right-0 h-[2px] rounded-t-xl transition-all duration-300',
                    isSelected && isIneligible
                        ? 'bg-linear-to-r from-rose-400 via-rose-500 to-rose-400 opacity-100'
                        : isSelected
                          ? isFin
                              ? 'bg-linear-to-r from-amber-400 via-amber-500 to-orange-400 opacity-100'
                              : 'bg-linear-to-r from-sky-400 via-sky-500 to-blue-400 opacity-100'
                          : 'bg-linear-to-r from-primary-400 to-primary-500 opacity-0 group-hover:opacity-40'
                )}
            />

            {/* Icon container — unique color per card */}
            <div
                className={clsx(
                    'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                    'transition-all duration-300 bg-linear-to-br shadow-xs',
                    isSelected
                        ? isFin
                            ? 'from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-900/20 shadow-amber-200/50 dark:shadow-amber-900/30'
                            : 'from-sky-100 to-sky-50 dark:from-sky-900/40 dark:to-sky-900/20 shadow-sky-200/50 dark:shadow-sky-900/30'
                        : clsx(scheme.bg, scheme.shadow)
                )}
            >
                <TransactionIcon
                    code={endorsementType.transactioncode}
                    name={endorsementType.transactionname}
                    financialtype={endorsementType.financialtype}
                    className={clsx(
                        'w-[18px] h-[18px] transition-colors duration-300',
                        isSelected
                            ? isFin
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-sky-600 dark:text-sky-400'
                            : scheme.text
                    )}
                />
            </div>

            {/* Label + description */}
            <div className="flex-1 min-w-0 mt-0.5">
                <p
                    className={clsx(
                        'text-[13px] font-semibold transition-colors duration-200 leading-snug',
                        isSelected && isIneligible
                            ? 'text-rose-600 dark:text-rose-400'
                            : isSelected
                              ? 'text-primary-700 dark:text-primary-300'
                              : 'text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-white'
                    )}
                >
                    {endorsementType.transactionname ||
                        endorsementType.transactioncode}
                </p>
                {endorsementType.description && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed mt-1 line-clamp-2">
                        {endorsementType.description}
                    </p>
                )}
                <span className="text-[10px] text-slate-400/70 dark:text-slate-600 mt-1 block">
                    {endorsementType.transactioncode}
                </span>
            </div>

            {/* Status indicator */}
            <div
                className={clsx(
                    'shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 mt-0.5',
                    isSelected ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
                    isSelected && isIneligible
                        ? 'bg-rose-100 dark:bg-rose-900/30'
                        : 'bg-primary-100 dark:bg-primary-900/30'
                )}
            >
                {isChecking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-500" />
                ) : isIneligible ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
                ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                )}
            </div>
        </button>
    )
}

// ===== Premium Diff View (FIN endorsements post-submit) =====

/** Extract a numeric value from the calcOutputValues nested structure: { "FIELD": { "0": 1234 } } */
function extractPremVal(
    data: Record<string, unknown> | null | undefined,
    key: string
): number {
    if (!data) return 0
    const field = data[key] as Record<string, unknown> | undefined
    const raw = field?.['0']
    return typeof raw === 'number' ? raw : 0
}

/** Get tax: prefer TAX_AMOUNT/GST_AMOUNT, fall back to TOTAL_PAYABLE_PREM - TOTAL_PREM_BEFORE_TAX */
function extractTax(data: Record<string, unknown> | null | undefined): number {
    if (!data) return 0
    const direct =
        extractPremVal(data, 'TAX_AMOUNT') || extractPremVal(data, 'GST_AMOUNT')
    if (direct !== 0) return direct
    const payable = extractPremVal(data, 'TOTAL_PAYABLE_PREM')
    const net = extractPremVal(data, 'TOTAL_PREM_BEFORE_TAX')
    if (payable !== 0 || net !== 0) return payable - net
    return 0
}

function fmtAmt(val: number): string {
    if (val === 0) return '0.00'
    return val.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })
}

const EndorsementPremiumDiff: React.FC<{
    calcOutputValues: Record<string, unknown> | null
    isLoading: boolean
    endorsementId: string
    onDismiss: () => void
    onProceed?: () => void
    hasAllowedActions?: boolean
}> = ({
    calcOutputValues,
    isLoading,
    endorsementId,
    onDismiss,
    onProceed,
    hasAllowedActions,
}) => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()
    const curr = getCurrentCurrencySymbol()

    const base = calcOutputValues?.BasePolicyPremium as
        | Record<string, unknown>
        | null
        | undefined
    const basePR = (base?.PR ?? base) as
        | Record<string, unknown>
        | null
        | undefined

    const newEnd = calcOutputValues?.NewEndorsementPremium as
        | Record<string, unknown>
        | null
        | undefined
    const newPR = (newEnd?.PR ?? newEnd) as
        | Record<string, unknown>
        | null
        | undefined

    const diffData = calcOutputValues?.EndorsementPremiumDifference as
        | Record<string, unknown>
        | null
        | undefined
    const diffPR = (diffData?.PR ?? diffData) as
        | Record<string, unknown>
        | null
        | undefined

    const proRata = calcOutputValues?.ProRataEndorsementPremium as
        | Record<string, unknown>
        | null
        | undefined
    const proRataPR = (proRata?.PR ?? proRata) as
        | Record<string, unknown>
        | null
        | undefined

    const endoPremWithTax = extractPremVal(proRataPR, 'TOTAL_PAYABLE_PREM')
    const isRefund = endoPremWithTax < 0

    type TableRow = {
        label: string
        orig: number
        revised: number
        diff: number
        isTotal?: boolean
        divider?: boolean
    }

    const rows: TableRow[] = [
        {
            label: 'OD Premium',
            orig: extractPremVal(basePR, 'TOTAL_OD_PREM'),
            revised: extractPremVal(newPR, 'TOTAL_OD_PREM'),
            diff: extractPremVal(diffPR, 'TOTAL_OD_PREM'),
        },
        {
            label: 'Add-on Premium',
            orig: extractPremVal(basePR, 'TOTAL_ADDON_PREM'),
            revised: extractPremVal(newPR, 'TOTAL_ADDON_PREM'),
            diff: extractPremVal(diffPR, 'TOTAL_ADDON_PREM'),
        },
        {
            label: 'PA (CPA Owner)',
            orig: extractPremVal(basePR, 'PAOD_PREM'),
            revised: extractPremVal(newPR, 'PAOD_PREM'),
            diff: extractPremVal(diffPR, 'PAOD_PREM'),
        },
        {
            label: 'TP Basic Premium',
            orig: extractPremVal(basePR, 'BASE_TP_PREM'),
            revised: extractPremVal(newPR, 'BASE_TP_PREM'),
            diff: extractPremVal(diffPR, 'BASE_TP_PREM'),
        },
        {
            label: 'TP Add-ons',
            orig: extractPremVal(basePR, 'TOTAL_TP_ADDONS'),
            revised: extractPremVal(newPR, 'TOTAL_TP_ADDONS'),
            diff: extractPremVal(diffPR, 'TOTAL_TP_ADDONS'),
        },
        {
            label: 'Net Premium',
            orig: extractPremVal(basePR, 'TOTAL_PREM_BEFORE_TAX'),
            revised: extractPremVal(newPR, 'TOTAL_PREM_BEFORE_TAX'),
            diff: extractPremVal(diffPR, 'TOTAL_PREM_BEFORE_TAX'),
            divider: true,
        },
        {
            label: 'Tax (GST)',
            orig: extractTax(basePR),
            revised: extractTax(newPR),
            diff: extractTax(diffPR),
        },
        {
            label: 'Total Payable',
            orig: extractPremVal(basePR, 'TOTAL_PAYABLE_PREM'),
            revised: extractPremVal(newPR, 'TOTAL_PAYABLE_PREM'),
            diff: extractPremVal(diffPR, 'TOTAL_PAYABLE_PREM'),
            divider: true,
            isTotal: true,
        },
    ]

    function fmtCell(val: number, isDiff = false) {
        if (isDiff) {
            if (val < 0)
                return {
                    text: `−${curr}${fmtAmt(Math.abs(val))}`,
                    cls: 'text-sky-600 dark:text-sky-400',
                }
            if (val > 0)
                return {
                    text: `+${curr}${fmtAmt(val)}`,
                    cls: 'text-rose-600 dark:text-rose-400',
                }
            return {
                text: `${curr}${fmtAmt(0)}`,
                cls: 'text-slate-400 dark:text-slate-500',
            }
        }
        return { text: `${curr}${fmtAmt(val)}`, cls: '' }
    }

    // Filter out rows where all three columns are zero (no impact)
    const visibleRows = rows.filter(
        (row) =>
            row.isTotal ||
            row.divider ||
            row.orig !== 0 ||
            row.revised !== 0 ||
            row.diff !== 0
    )

    return (
        <div className="space-y-5 animate-fade-in-stable">
            {/* Success banner */}
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200/80 dark:border-emerald-800/50">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        {t(
                            'endorsements.submitSuccess',
                            'Endorsement Submitted Successfully'
                        )}
                    </p>
                    <p className="text-sm text-emerald-600/80 dark:text-emerald-500/80 mt-0.5">
                        {t('endorsements.endorsementId', 'Endorsement ID')}:{' '}
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 text-base">
                            {endorsementId}
                        </span>
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onDismiss}
                    className="shrink-0 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 transition-colors"
                >
                    {t('common.dismiss', 'Dismiss')}
                </button>
            </div>

            {isLoading ? (
                <Card className="p-8 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-500 mx-auto mb-2" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'endorsements.premium.loading',
                            'Loading premium details...'
                        )}
                    </p>
                </Card>
            ) : calcOutputValues ? (
                <Card className="overflow-hidden">
                    {/* Table header title */}
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                        <div className="flex items-center gap-2.5">
                            <div
                                className={clsx(
                                    'w-8 h-8 rounded-lg flex items-center justify-center',
                                    isRefund
                                        ? 'bg-sky-100 dark:bg-sky-900/30'
                                        : 'bg-primary-100 dark:bg-primary-900/30'
                                )}
                            >
                                {isRefund ? (
                                    <TrendingDown className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                ) : (
                                    <TrendingUp className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                )}
                            </div>
                            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {t(
                                    'endorsements.premium.comparison',
                                    'Premium Comparison'
                                )}
                            </h3>
                        </div>
                        {endoPremWithTax !== 0 && (
                            <div
                                className={clsx(
                                    'text-sm font-bold tabular-nums px-3 py-1 rounded-full',
                                    isRefund
                                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
                                        : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                )}
                            >
                                {isRefund
                                    ? `−${curr}${fmtAmt(Math.abs(endoPremWithTax))}`
                                    : `+${curr}${fmtAmt(endoPremWithTax)}`}
                                <span className="text-xs font-normal ml-1 opacity-60">
                                    (
                                    {t(
                                        'endorsements.premium.proRata',
                                        'Pro-rata'
                                    )}
                                    )
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                                    <th className="text-left px-5 py-3 font-semibold text-slate-600 dark:text-slate-300 w-[38%]">
                                        {t(
                                            'endorsements.premium.particular',
                                            'Particular'
                                        )}
                                    </th>
                                    <th className="text-right px-5 py-3 font-semibold text-slate-600 dark:text-slate-300">
                                        {t(
                                            'endorsements.premium.original',
                                            'Original'
                                        )}
                                    </th>
                                    <th className="text-right px-5 py-3 font-semibold text-primary-600 dark:text-primary-400">
                                        {t(
                                            'endorsements.premium.revised',
                                            'Revised'
                                        )}
                                    </th>
                                    <th
                                        className={clsx(
                                            'text-right px-5 py-3 font-semibold',
                                            isRefund
                                                ? 'text-sky-600 dark:text-sky-400'
                                                : 'text-amber-600 dark:text-amber-400'
                                        )}
                                    >
                                        {t(
                                            'endorsements.premium.difference',
                                            'Difference'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleRows.map((row) => {
                                    const origCell = fmtCell(row.orig)
                                    const revCell = fmtCell(row.revised)
                                    const diffCell = fmtCell(row.diff, true)
                                    return (
                                        <tr
                                            key={row.label}
                                            className={clsx(
                                                'border-b border-slate-100 dark:border-slate-800/60 transition-colors',
                                                row.divider &&
                                                    'border-t-2 border-t-slate-200 dark:border-t-slate-700',
                                                row.isTotal
                                                    ? 'bg-slate-50/80 dark:bg-slate-800/40'
                                                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/20'
                                            )}
                                        >
                                            <td
                                                className={clsx(
                                                    'px-5 py-3',
                                                    row.isTotal
                                                        ? 'font-bold text-slate-800 dark:text-white'
                                                        : 'font-medium text-slate-600 dark:text-slate-300'
                                                )}
                                            >
                                                {row.label}
                                            </td>
                                            <td
                                                className={clsx(
                                                    'px-5 py-3 text-right tabular-nums',
                                                    row.isTotal
                                                        ? 'font-bold text-slate-800 dark:text-white'
                                                        : 'text-slate-700 dark:text-slate-200'
                                                )}
                                            >
                                                {origCell.text}
                                            </td>
                                            <td
                                                className={clsx(
                                                    'px-5 py-3 text-right tabular-nums',
                                                    row.isTotal
                                                        ? 'font-bold text-primary-700 dark:text-primary-300'
                                                        : 'text-primary-600 dark:text-primary-400'
                                                )}
                                            >
                                                {revCell.text}
                                            </td>
                                            <td
                                                className={clsx(
                                                    'px-5 py-3 text-right tabular-nums font-semibold',
                                                    row.isTotal
                                                        ? 'text-base'
                                                        : '',
                                                    diffCell.cls
                                                )}
                                            >
                                                {diffCell.text}
                                            </td>
                                        </tr>
                                    )
                                })}

                                {/* Pro-rata row — actual amount to collect/refund */}
                                <tr
                                    className={clsx(
                                        'border-t-2',
                                        isRefund
                                            ? 'bg-sky-50/60 dark:bg-sky-950/20 border-sky-200 dark:border-sky-800'
                                            : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                                    )}
                                >
                                    <td
                                        colSpan={3}
                                        className={clsx(
                                            'px-5 py-3.5 font-bold',
                                            isRefund
                                                ? 'text-sky-800 dark:text-sky-200'
                                                : 'text-amber-800 dark:text-amber-200'
                                        )}
                                    >
                                        {t(
                                            'endorsements.premium.endoPremWithTax',
                                            isRefund
                                                ? 'Refund with Tax'
                                                : 'Endorsement Premium with Tax'
                                        )}
                                        <span
                                            className={clsx(
                                                'ml-2 text-xs font-normal',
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
                                        </span>
                                    </td>
                                    <td
                                        className={clsx(
                                            'px-5 py-3.5 text-right tabular-nums text-base font-bold',
                                            isRefund
                                                ? 'text-sky-700 dark:text-sky-300'
                                                : 'text-amber-700 dark:text-amber-300'
                                        )}
                                    >
                                        {isRefund
                                            ? `−${curr}${fmtAmt(Math.abs(endoPremWithTax))}`
                                            : `${curr}${fmtAmt(endoPremWithTax)}`}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </Card>
            ) : null}

            {/* ── Action buttons ── */}
            {!isLoading && (
                <div className="flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={() =>
                            navigateSecure(
                                '/product/operations/endorsements',
                                endorsementId
                            )
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold transition-colors"
                    >
                        <FileText className="w-4 h-4" />
                        {t('endorsements.viewEndorsement', 'View Endorsement')}
                    </button>
                    {hasAllowedActions && onProceed && (
                        <button
                            type="button"
                            onClick={onProceed}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-colors shadow-sm"
                        >
                            <Send className="w-4 h-4" />
                            {t('endorsements.proceed', 'Proceed')}
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}

// ===== Coverage Card Description (collapsible) =====
const CoverageCardDescription: React.FC<{ description: string }> = ({
    description,
}) => {
    const [expanded, setExpanded] = useState(true)
    return (
        <div className="mt-2">
            <p
                className={clsx(
                    'overflow-hidden transition-all duration-300 ease-out text-xs leading-relaxed text-slate-500 dark:text-slate-400',
                    expanded ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'
                )}
            >
                {description}
            </p>
            <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
                {expanded ? 'Show less' : 'Show more'}
                <ChevronDown
                    className={clsx(
                        'w-3 h-3 transition-transform duration-200',
                        expanded && 'rotate-180'
                    )}
                />
            </button>
        </div>
    )
}

// ===== Endorsement Coverage Card =====
// ===== Card theme system driven by metadata.color =====
const CARD_COLOR_THEMES: Record<
    string,
    {
        iconBg: string
        iconText: string
        activeBorder: string
        activeBg: string
        shadow: string
        titleActive: string
        badgeBg: string
        badgeText: string
        divider: string
    }
> = {
    blue: {
        iconBg: 'bg-blue-100 dark:bg-blue-800/50',
        iconText: 'text-blue-600 dark:text-blue-400',
        activeBorder: 'border-blue-300 dark:border-blue-500',
        activeBg: 'bg-blue-50/30 dark:bg-blue-950/20',
        shadow: 'shadow-blue-500/5 dark:shadow-blue-400/5',
        titleActive: 'text-blue-700 dark:text-blue-300',
        badgeBg: 'bg-blue-500/10 dark:bg-blue-500/20',
        badgeText: 'text-blue-700 dark:text-blue-400',
        divider: 'border-blue-200/50 dark:border-blue-800/40',
    },
    emerald: {
        iconBg: 'bg-emerald-100 dark:bg-emerald-800/50',
        iconText: 'text-emerald-600 dark:text-emerald-400',
        activeBorder: 'border-emerald-300 dark:border-emerald-500',
        activeBg: 'bg-emerald-50/30 dark:bg-emerald-950/20',
        shadow: 'shadow-emerald-500/5 dark:shadow-emerald-400/5',
        titleActive: 'text-emerald-700 dark:text-emerald-300',
        badgeBg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
        badgeText: 'text-emerald-700 dark:text-emerald-400',
        divider: 'border-emerald-200/50 dark:border-emerald-800/40',
    },
    amber: {
        iconBg: 'bg-amber-100 dark:bg-amber-800/50',
        iconText: 'text-amber-600 dark:text-amber-400',
        activeBorder: 'border-amber-300 dark:border-amber-500',
        activeBg: 'bg-amber-50/30 dark:bg-amber-950/20',
        shadow: 'shadow-amber-500/5 dark:shadow-amber-400/5',
        titleActive: 'text-amber-700 dark:text-amber-300',
        badgeBg: 'bg-amber-500/10 dark:bg-amber-500/20',
        badgeText: 'text-amber-700 dark:text-amber-400',
        divider: 'border-amber-200/50 dark:border-amber-800/40',
    },
    rose: {
        iconBg: 'bg-rose-100 dark:bg-rose-800/50',
        iconText: 'text-rose-600 dark:text-rose-400',
        activeBorder: 'border-rose-300 dark:border-rose-500',
        activeBg: 'bg-rose-50/30 dark:bg-rose-950/20',
        shadow: 'shadow-rose-500/5 dark:shadow-rose-400/5',
        titleActive: 'text-rose-700 dark:text-rose-300',
        badgeBg: 'bg-rose-500/10 dark:bg-rose-500/20',
        badgeText: 'text-rose-700 dark:text-rose-400',
        divider: 'border-rose-200/50 dark:border-rose-800/40',
    },
    violet: {
        iconBg: 'bg-violet-100 dark:bg-violet-800/50',
        iconText: 'text-violet-600 dark:text-violet-400',
        activeBorder: 'border-violet-300 dark:border-violet-500',
        activeBg: 'bg-violet-50/30 dark:bg-violet-950/20',
        shadow: 'shadow-violet-500/5 dark:shadow-violet-400/5',
        titleActive: 'text-violet-700 dark:text-violet-300',
        badgeBg: 'bg-violet-500/10 dark:bg-violet-500/20',
        badgeText: 'text-violet-700 dark:text-violet-400',
        divider: 'border-violet-200/50 dark:border-violet-800/40',
    },
    cyan: {
        iconBg: 'bg-cyan-100 dark:bg-cyan-800/50',
        iconText: 'text-cyan-600 dark:text-cyan-400',
        activeBorder: 'border-cyan-300 dark:border-cyan-500',
        activeBg: 'bg-cyan-50/30 dark:bg-cyan-950/20',
        shadow: 'shadow-cyan-500/5 dark:shadow-cyan-400/5',
        titleActive: 'text-cyan-700 dark:text-cyan-300',
        badgeBg: 'bg-cyan-500/10 dark:bg-cyan-500/20',
        badgeText: 'text-cyan-700 dark:text-cyan-400',
        divider: 'border-cyan-200/50 dark:border-cyan-800/40',
    },
    orange: {
        iconBg: 'bg-orange-100 dark:bg-orange-800/50',
        iconText: 'text-orange-600 dark:text-orange-400',
        activeBorder: 'border-orange-300 dark:border-orange-500',
        activeBg: 'bg-orange-50/30 dark:bg-orange-950/20',
        shadow: 'shadow-orange-500/5 dark:shadow-orange-400/5',
        titleActive: 'text-orange-700 dark:text-orange-300',
        badgeBg: 'bg-orange-500/10 dark:bg-orange-500/20',
        badgeText: 'text-orange-700 dark:text-orange-400',
        divider: 'border-orange-200/50 dark:border-orange-800/40',
    },
    primary: {
        iconBg: 'bg-primary-100 dark:bg-primary-800/50',
        iconText: 'text-primary-600 dark:text-primary-400',
        activeBorder: 'border-primary-300 dark:border-primary-500',
        activeBg: 'bg-primary-50/30 dark:bg-primary-950/20',
        shadow: 'shadow-primary-500/5 dark:shadow-primary-400/5',
        titleActive: 'text-primary-700 dark:text-primary-300',
        badgeBg: 'bg-primary-500/10 dark:bg-primary-500/20',
        badgeText: 'text-primary-700 dark:text-primary-400',
        divider: 'border-primary-200/50 dark:border-primary-800/40',
    },
}

const DEFAULT_CARD_THEME = CARD_COLOR_THEMES.primary

// Map metadata.icon string → Lucide icon component
const CARD_ICON_MAP: Record<string, LucideIcon> = {
    shield: Shield,
    'shield-check': ShieldCheck,
    'shield-plus': ShieldPlus,
    heart: Heart,
    car: Car,
    building: Building2,
    percent: Percent,
    receipt: Receipt,
    scale: Scale,
    calendar: Calendar,
    'credit-card': CreditCard,
    phone: Phone,
    smartphone: Smartphone,
    layers: Layers,
    sparkles: Sparkles,
    'file-text': FileText,
    ban: Ban,
    'map-pin': MapPin,
    clock: Clock,
    'rotate-ccw': RotateCcw,
    'refresh-cw': RefreshCw,
    'arrow-right-left': ArrowRightLeft,
    'user-plus': UserPlus,
    'user-minus': UserMinus,
    pencil: Pencil,
    'pen-line': PenLine,
    'alert-triangle': AlertTriangle,
}

const EndorsementCoverageCard: React.FC<{
    field: ProductKeyword
    childKeywords: string[]
    allSectionKeywords: string[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    errorFields?: Set<string>
    readOnly: boolean
    isRequired: boolean
    index: number
    sectionName: string
}> = ({
    field,
    childKeywords,
    allSectionKeywords,
    values,
    onChange,
    errorFields,
    readOnly,
    isRequired,
    index,
    sectionName,
}) => {
    // Parse metadata for description, icon, and color
    const cardMeta = useMemo(() => {
        if (!field.metadata)
            return { description: undefined, icon: undefined, color: undefined }
        try {
            const meta =
                typeof field.metadata === 'string'
                    ? JSON.parse(field.metadata)
                    : field.metadata
            return {
                description: meta.description || undefined,
                icon: (meta.icon as string) || undefined,
                color: (meta.color as string) || undefined,
            }
        } catch {
            return { description: undefined, icon: undefined, color: undefined }
        }
    }, [field.metadata])

    const { description } = cardMeta
    const theme = CARD_COLOR_THEMES[cardMeta.color || ''] || DEFAULT_CARD_THEME
    const CardIcon = CARD_ICON_MAP[cardMeta.icon || ''] || ShieldPlus

    const val = values[field.keyword] || ''
    const isActive = val === 'true' || val === 'Y' || val === 'YES'

    const handleToggle = useCallback(() => {
        if (readOnly) return
        onChange(field.keyword, isActive ? 'false' : 'true')
    }, [readOnly, onChange, field.keyword, isActive])

    // Exclude everything EXCEPT this card's child keywords
    const excludeKeywords = useMemo(
        () => allSectionKeywords.filter((kw) => !childKeywords.includes(kw)),
        [allSectionKeywords, childKeywords]
    )

    // Required (included) card — uses metadata theme or falls back to emerald
    const reqTheme =
        CARD_COLOR_THEMES[cardMeta.color || ''] || CARD_COLOR_THEMES.emerald
    const ReqIcon = CARD_ICON_MAP[cardMeta.icon || ''] || ShieldCheck
    if (isRequired) {
        return (
            <div
                className={clsx(
                    'group relative rounded-xl border px-3.5 py-3 h-full flex flex-col',
                    'transition-all duration-200 ease-out overflow-hidden',
                    'hover:scale-[1.015] hover:-translate-y-0.5 hover:shadow-md',
                    reqTheme.activeBg,
                    reqTheme.activeBorder
                )}
                style={{ animationDelay: `${index * 60}ms` }}
            >
                <div className="relative flex items-center gap-2.5">
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm',
                            reqTheme.iconBg
                        )}
                    >
                        <ReqIcon
                            className={clsx('w-4 h-4', reqTheme.iconText)}
                        />
                    </div>
                    <h4
                        className={clsx(
                            'text-sm font-semibold leading-snug flex-1 min-w-0',
                            reqTheme.titleActive
                        )}
                    >
                        {field.keywordcaption}
                    </h4>
                    <span
                        className={clsx(
                            'px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full shrink-0',
                            reqTheme.badgeBg,
                            reqTheme.badgeText
                        )}
                    >
                        Included
                    </span>
                </div>
                {description && (
                    <CoverageCardDescription description={description} />
                )}
                {isActive && childKeywords.length > 0 && (
                    <div
                        className={clsx(
                            'relative mt-3 pt-3 border-t',
                            reqTheme.divider
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={sectionName}
                            values={values}
                            onChange={onChange}
                            columns={2}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            excludeKeywords={excludeKeywords}
                            labelClassName="text-xs font-medium text-slate-500 dark:text-slate-400"
                            fieldSize="sm"
                            gridClassName="!grid-cols-1"
                        />
                    </div>
                )}
            </div>
        )
    }

    // Optional (toggleable) card — with hover micro-interaction
    const toggleButton = readOnly ? (
        <span
            className={clsx(
                'px-2.5 py-1 text-xs font-semibold rounded-lg shrink-0',
                isActive
                    ? clsx(theme.badgeBg, theme.badgeText)
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
            )}
        >
            {isActive ? 'Yes' : 'No'}
        </span>
    ) : (
        <button
            type="button"
            onClick={handleToggle}
            className={clsx(
                'inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold',
                'transition-all duration-200 shrink-0',
                'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-slate-800',
                isActive
                    ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 hover:text-slate-700 dark:hover:text-slate-300'
                    : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-600 hover:text-primary-600 dark:hover:text-primary-400'
            )}
        >
            {isActive ? (
                <>
                    <X className="w-3.5 h-3.5" />
                    Remove
                </>
            ) : (
                <>
                    <Plus className="w-3.5 h-3.5" />
                    Add
                </>
            )}
        </button>
    )

    return (
        <div
            className={clsx(
                'group relative rounded-xl border h-full flex flex-col',
                'transition-all duration-200 ease-out overflow-hidden',
                'hover:scale-[1.015] hover:-translate-y-0.5',
                isActive
                    ? [
                          theme.activeBorder,
                          theme.activeBg,
                          'shadow-sm',
                          theme.shadow,
                          'hover:shadow-md',
                      ]
                    : [
                          'border-slate-200 dark:border-slate-700/80',
                          'bg-white dark:bg-slate-800/90',
                          'hover:border-slate-300 dark:hover:border-slate-600',
                          'hover:shadow-md',
                      ]
            )}
            style={{ animationDelay: `${index * 60}ms` }}
        >
            <div className="relative px-3.5 py-3 flex-1 flex flex-col">
                <div className="flex items-center gap-2.5">
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300',
                            isActive
                                ? clsx(
                                      theme.iconBg,
                                      theme.iconText,
                                      'shadow-sm'
                                  )
                                : clsx(
                                      theme.iconBg,
                                      theme.iconText,
                                      'opacity-60'
                                  )
                        )}
                    >
                        <CardIcon className="w-4 h-4" />
                    </div>
                    <h4
                        className={clsx(
                            'text-sm font-semibold leading-snug flex-1 min-w-0 transition-colors duration-300',
                            isActive
                                ? theme.titleActive
                                : 'text-slate-800 dark:text-slate-200'
                        )}
                    >
                        {field.keywordcaption}
                    </h4>
                    {toggleButton}
                </div>
                {description && (
                    <CoverageCardDescription description={description} />
                )}
            </div>
            {isActive && childKeywords.length > 0 && (
                <div className="relative px-3.5 pb-3">
                    <div className={clsx('pt-3 border-t', theme.divider)}>
                        <DynamicSectionRenderer
                            sections={sectionName}
                            values={values}
                            onChange={onChange}
                            columns={2}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            excludeKeywords={excludeKeywords}
                            labelClassName="text-xs font-medium text-slate-500 dark:text-slate-400"
                            fieldSize="sm"
                            gridClassName="!grid-cols-1"
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

// ===== Sections that should render as coverage cards =====
const CARD_SECTIONS = new Set([
    'PA_COVERS',
    'OD_ADDONS',
    'TP_ADDONS',
    'DISCOUNTS',
    'COVERSECTION',
    'COVERAGE_DATA',
])

// ===== Dynamic Form Sections =====
const EndorsementDynamicForm: React.FC<{
    formValues: Record<string, string>
    errorFields: Set<string>
    onFieldChange: (keyword: string, value: string) => void
    readOnly?: boolean
}> = ({ formValues, errorFields, onFieldChange, readOnly = false }) => {
    const {
        getAllSections,
        config,
        getSectionFields,
        getFieldUIType,
        getKeywordOptions,
    } = useProductConfig()
    const sections = useMemo(() => getAllSections(), [getAllSections])

    // Check if there are any input keywords with no keywordsection assigned
    const hasUnassignedFields = useMemo(
        () =>
            config?.keywords.some(
                (k) =>
                    !k.keywordsection &&
                    k.inputoroutput?.toUpperCase() === 'INPUT'
            ) ?? false,
        [config]
    )

    const totalSections = sections.length + (hasUnassignedFields ? 1 : 0)

    // Collapsible sections state
    const [collapsedSections, setCollapsedSections] = useState<Set<string>>(
        new Set()
    )
    const toggleSection = useCallback((section: string) => {
        setCollapsedSections((prev) => {
            const next = new Set(prev)
            if (next.has(section)) next.delete(section)
            else next.add(section)
            return next
        })
    }, [])

    // Search/filter for card sections
    const [searchQuery, setSearchQuery] = useState('')

    if (sections.length === 0 && !hasUnassignedFields) return null

    // Section display config — maps section keys to human-readable labels, icons, and colors
    const SECTION_DISPLAY: Record<
        string,
        {
            label: string
            icon: LucideIcon
            description?: string
            gradient: string
            iconColor: string
        }
    > = useMemo(
        () => ({
            PA_COVERS: {
                label: 'PA Covers',
                icon: Heart,
                description:
                    'Personal Accident covers for owner, driver and passengers',
                gradient:
                    'from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-800/20',
                iconColor: 'text-rose-600 dark:text-rose-400',
            },
            OD_ADDONS: {
                label: 'OD Add-ons',
                icon: Shield,
                description:
                    'Own Damage add-on covers for enhanced vehicle protection',
                gradient:
                    'from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-800/20',
                iconColor: 'text-blue-600 dark:text-blue-400',
            },
            TP_ADDONS: {
                label: 'TP Add-ons',
                icon: Scale,
                description:
                    'Third Party liability add-on covers and extensions',
                gradient:
                    'from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-800/20',
                iconColor: 'text-amber-600 dark:text-amber-400',
            },
            DISCOUNTS: {
                label: 'Discounts & Loadings',
                icon: Percent,
                description: 'Applicable discounts and loadings on premium',
                gradient:
                    'from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/20',
                iconColor: 'text-emerald-600 dark:text-emerald-400',
            },
            COVERAGE_DATA: {
                label: 'Coverage Details',
                icon: Shield,
                gradient:
                    'from-primary-100 to-primary-50 dark:from-primary-900/40 dark:to-primary-800/20',
                iconColor: 'text-primary-600 dark:text-primary-400',
            },
            COVERSECTION: {
                label: 'Coverages',
                icon: Shield,
                gradient:
                    'from-primary-100 to-primary-50 dark:from-primary-900/40 dark:to-primary-800/20',
                iconColor: 'text-primary-600 dark:text-primary-400',
            },
            PRODUCTINPUTSECTION: {
                label: 'Product Details',
                icon: FileText,
                gradient:
                    'from-slate-100 to-slate-50 dark:from-slate-900/40 dark:to-slate-800/20',
                iconColor: 'text-primary-600 dark:text-primary-400',
            },
            UW_ADDL_DETAIL: {
                label: 'Underwriting Details',
                icon: FileText,
                gradient:
                    'from-violet-100 to-violet-50 dark:from-violet-900/40 dark:to-violet-800/20',
                iconColor: 'text-violet-600 dark:text-violet-400',
            },
        }),
        []
    )

    // Fallback icons for sections not in the map
    const fallbackIcons = [
        Layers,
        Shield,
        FileText,
        CreditCard,
        Heart,
        Car,
        Building2,
        Receipt,
        Scale,
        Percent,
    ]

    // Build coverage card items for card sections
    type CardItem = { field: ProductKeyword; childKeywords: string[] }
    const cardSectionData = useMemo(() => {
        if (!config)
            return new Map<
                string,
                {
                    required: CardItem[]
                    optional: CardItem[]
                    allKeywords: string[]
                }
            >()

        const result = new Map<
            string,
            {
                required: CardItem[]
                optional: CardItem[]
                allKeywords: string[]
            }
        >()

        for (const section of sections) {
            if (!CARD_SECTIONS.has(section)) continue

            const allFields = getSectionFields(section, {
                excludeParentedFields: false,
            })
            const allKws = allFields.map((f) => f.keyword)

            // Separate flags (YesNo) from non-flags
            const flagFields: ProductKeyword[] = []
            const nonFlagKeywords: string[] = []
            for (const f of allFields) {
                const uiType = getFieldUIType(f)
                if (uiType === 'yesno') {
                    flagFields.push(f)
                } else {
                    nonFlagKeywords.push(f.keyword)
                }
            }

            if (flagFields.length === 0) continue

            // Match children to flags by keyword prefix:
            // PADRV_FLAG → children are PADRV_CVRAMT, PADRV_COUNT (prefix = PADRV)
            const required: CardItem[] = []
            const optional: CardItem[] = []
            const assignedChildren = new Set<string>()

            for (const f of flagFields) {
                const options = getKeywordOptions(f.keyword)
                const hasYes = options.some(
                    (o: ProductKeywordValue) =>
                        o.keywordvalue === 'Y' || o.keywordvalue === 'YES'
                )
                const hasNo = options.some(
                    (o: ProductKeywordValue) =>
                        o.keywordvalue === 'N' || o.keywordvalue === 'NO'
                )
                const isReq = hasYes && !hasNo

                // Get keyword prefix (e.g., PADRV from PADRV_FLAG)
                const prefix = f.keyword.replace(/_FLAG$/, '')

                // Find children: non-flag fields whose keyword starts with the same prefix
                const childKws = nonFlagKeywords.filter((kw) => {
                    if (assignedChildren.has(kw)) return false
                    return kw.startsWith(prefix + '_')
                })
                childKws.forEach((c) => assignedChildren.add(c))

                const item: CardItem = { field: f, childKeywords: childKws }
                if (isReq) {
                    required.push(item)
                } else {
                    optional.push(item)
                }
            }

            if (required.length > 0 || optional.length > 0) {
                result.set(section, { required, optional, allKeywords: allKws })
            }
        }

        return result
    }, [config, sections, getSectionFields, getFieldUIType, getKeywordOptions])

    return (
        <div className="space-y-4">
            {sections.map((section, idx) => {
                const display = SECTION_DISPLAY[section]
                const IconComp =
                    display?.icon || fallbackIcons[idx % fallbackIcons.length]
                const gradient =
                    display?.gradient ||
                    'from-primary-100 to-primary-50 dark:from-primary-900/40 dark:to-primary-800/20'
                const iconColor =
                    display?.iconColor ||
                    'text-primary-600 dark:text-primary-400'
                const sectionLabel =
                    display?.label || section.replace(/_/g, ' ')

                // Check if this section should render as coverage cards
                const cardData = cardSectionData.get(section)

                if (cardData) {
                    // Count selected optional items
                    const selectedOptional = cardData.optional.filter(
                        (item) => {
                            const v = formValues[item.field.keyword] || ''
                            return v === 'true' || v === 'Y' || v === 'YES'
                        }
                    ).length
                    const totalOptional = cardData.optional.length
                    const isCollapsed = collapsedSections.has(section)

                    // Filter cards by search query
                    const query = searchQuery.toLowerCase().trim()
                    const filterCard = (item: CardItem) => {
                        if (!query) return true
                        const caption =
                            item.field.keywordcaption?.toLowerCase() || ''
                        const kw = item.field.keyword.toLowerCase()
                        return caption.includes(query) || kw.includes(query)
                    }
                    const filteredRequired =
                        cardData.required.filter(filterCard)
                    const filteredOptional =
                        cardData.optional.filter(filterCard)

                    // Card-based layout for coverage/addon/discount sections
                    return (
                        <div
                            key={section}
                            className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800 shadow-sm overflow-hidden"
                        >
                            {/* Section header — clickable to collapse */}
                            <button
                                type="button"
                                onClick={() => toggleSection(section)}
                                className="w-full flex items-center gap-3 px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/90 border-b border-slate-200/60 dark:border-slate-700/50 hover:bg-slate-100/80 dark:hover:bg-slate-700/50 transition-colors text-left"
                            >
                                <div
                                    className={clsx(
                                        'w-8 h-8 rounded-lg bg-linear-to-br border border-primary-200/50 dark:border-primary-700/40 flex items-center justify-center shrink-0',
                                        gradient
                                    )}
                                >
                                    <IconComp
                                        className={clsx('w-4 h-4', iconColor)}
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                                        {sectionLabel}
                                    </h3>
                                    {display?.description && (
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                            {display.description}
                                        </p>
                                    )}
                                </div>
                                {/* Selected count badge */}
                                {totalOptional > 0 && (
                                    <span
                                        className={clsx(
                                            'text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0',
                                            selectedOptional > 0
                                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                                : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                        )}
                                    >
                                        {selectedOptional} of {totalOptional}{' '}
                                        selected
                                    </span>
                                )}
                                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full shrink-0">
                                    {idx + 1}/{totalSections}
                                </span>
                                <ChevronDown
                                    className={clsx(
                                        'w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-300 shrink-0',
                                        isCollapsed && '-rotate-90'
                                    )}
                                />
                            </button>
                            {/* Collapsible card grid with smooth animation */}
                            <div
                                className={clsx(
                                    'transition-all duration-300 ease-in-out overflow-hidden',
                                    isCollapsed
                                        ? 'max-h-0 opacity-0'
                                        : 'max-h-[5000px] opacity-100'
                                )}
                            >
                                <div className="px-5 py-4">
                                    {/* Search filter for card sections */}
                                    {totalOptional + cardData.required.length >
                                        4 && (
                                        <div className="mb-4 relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                            <input
                                                type="text"
                                                placeholder="Filter coverages..."
                                                value={searchQuery}
                                                onChange={(e) =>
                                                    setSearchQuery(
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:focus:ring-primary-400/30 focus:border-primary-300 dark:focus:border-primary-600 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                            />
                                            {searchQuery && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSearchQuery('')
                                                    }
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    )}
                                    {/* Required / Included items */}
                                    {filteredRequired.length > 0 && (
                                        <div className="mb-4">
                                            <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                                <ShieldCheck className="w-3.5 h-3.5" />
                                                Included Coverages
                                            </h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {filteredRequired.map(
                                                    (item, i) => (
                                                        <EndorsementCoverageCard
                                                            key={
                                                                item.field
                                                                    .keyword
                                                            }
                                                            field={item.field}
                                                            childKeywords={
                                                                item.childKeywords
                                                            }
                                                            allSectionKeywords={
                                                                cardData.allKeywords
                                                            }
                                                            values={formValues}
                                                            onChange={
                                                                onFieldChange
                                                            }
                                                            errorFields={
                                                                errorFields
                                                            }
                                                            readOnly={readOnly}
                                                            isRequired
                                                            index={i}
                                                            sectionName={
                                                                section
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {/* Optional items */}
                                    {filteredOptional.length > 0 && (
                                        <div>
                                            {filteredRequired.length > 0 && (
                                                <h4 className="text-xs font-semibold text-primary-700 dark:text-primary-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                                    <ShieldPlus className="w-3.5 h-3.5" />
                                                    {section === 'DISCOUNTS'
                                                        ? 'Applicable Discounts & Loadings'
                                                        : 'Add On'}
                                                </h4>
                                            )}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {filteredOptional.map(
                                                    (item, i) => (
                                                        <EndorsementCoverageCard
                                                            key={
                                                                item.field
                                                                    .keyword
                                                            }
                                                            field={item.field}
                                                            childKeywords={
                                                                item.childKeywords
                                                            }
                                                            allSectionKeywords={
                                                                cardData.allKeywords
                                                            }
                                                            values={formValues}
                                                            onChange={
                                                                onFieldChange
                                                            }
                                                            errorFields={
                                                                errorFields
                                                            }
                                                            readOnly={readOnly}
                                                            isRequired={false}
                                                            index={i}
                                                            sectionName={
                                                                section
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {/* Empty state when search has no results */}
                                    {query &&
                                        filteredRequired.length === 0 &&
                                        filteredOptional.length === 0 && (
                                            <div className="py-8 text-center">
                                                <Filter className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    No coverages match &ldquo;
                                                    {searchQuery}&rdquo;
                                                </p>
                                            </div>
                                        )}
                                    {/* Empty state for sections with no items */}
                                    {!query &&
                                        cardData.required.length === 0 &&
                                        cardData.optional.length === 0 && (
                                            <div className="py-8 text-center">
                                                <ShieldPlus className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                                    No coverages configured
                                                </p>
                                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                                    This section has no coverage
                                                    options available
                                                </p>
                                            </div>
                                        )}
                                </div>
                            </div>
                        </div>
                    )
                }

                // Regular section rendering (non-card)
                const isRegCollapsed = collapsedSections.has(section)
                return (
                    <div
                        key={section}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800 shadow-sm overflow-hidden"
                    >
                        {/* Section header — clickable to collapse */}
                        <button
                            type="button"
                            onClick={() => toggleSection(section)}
                            className="w-full flex items-center gap-3 px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/90 border-b border-slate-200/60 dark:border-slate-700/50 hover:bg-slate-100/80 dark:hover:bg-slate-700/50 transition-colors text-left"
                        >
                            <div
                                className={clsx(
                                    'w-8 h-8 rounded-lg bg-linear-to-br border border-primary-200/50 dark:border-primary-700/40 flex items-center justify-center shrink-0',
                                    gradient
                                )}
                            >
                                <IconComp
                                    className={clsx('w-4 h-4', iconColor)}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                                    {sectionLabel}
                                </h3>
                                {display?.description && (
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                        {display.description}
                                    </p>
                                )}
                            </div>
                            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full shrink-0">
                                {idx + 1}/{totalSections}
                            </span>
                            <ChevronDown
                                className={clsx(
                                    'w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-300 shrink-0',
                                    isRegCollapsed && '-rotate-90'
                                )}
                            />
                        </button>
                        {/* Collapsible section body */}
                        <div
                            className={clsx(
                                'transition-all duration-300 ease-in-out overflow-hidden',
                                isRegCollapsed
                                    ? 'max-h-0 opacity-0'
                                    : 'max-h-[5000px] opacity-100'
                            )}
                        >
                            <div className="px-5 py-4">
                                <DynamicSectionRenderer
                                    sections={section}
                                    values={formValues}
                                    onChange={onFieldChange}
                                    columns={3}
                                    errorFields={errorFields}
                                    nestedYesNoMode
                                    readOnly={readOnly}
                                />
                            </div>
                        </div>
                    </div>
                )
            })}
            {/* Group for keywords with no keywordsection set in DB */}
            {hasUnassignedFields && (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
                    <div className="flex items-center gap-3 px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/90 border-b border-slate-200/60 dark:border-slate-700/50">
                        <div className="w-8 h-8 rounded-lg bg-linear-to-br from-primary-100 to-primary-50 dark:from-primary-900/40 dark:to-primary-800/20 border border-primary-200/50 dark:border-primary-700/40 flex items-center justify-center shrink-0">
                            <Layers className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                                Additional Details
                            </h3>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full shrink-0">
                            {totalSections}/{totalSections}
                        </span>
                    </div>
                    <div className="px-5 py-4">
                        <DynamicSectionRenderer
                            sections="__UNASSIGNED__"
                            values={formValues}
                            onChange={onFieldChange}
                            columns={3}
                            errorFields={errorFields}
                            nestedYesNoMode
                            readOnly={readOnly}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

// ===== OTP Verification Section =====
const OtpVerificationSection: React.FC<{
    otpStatus: string
    otpMessage: string
    otpExpirySeconds: number
    maskedMobile: string
    originalMobile: string
    otpMobile: string
    isMobileEdited: boolean
    onMobileChange: (mobile: string) => void
    onResetMobile: () => void
    onSendOtp: () => Promise<void>
    onVerifyOtp: (otp: string) => Promise<void>
    onResendOtp: () => Promise<void>
}> = ({
    otpStatus,
    otpMessage,
    otpExpirySeconds,
    maskedMobile,
    originalMobile,
    otpMobile,
    isMobileEdited,
    onMobileChange,
    onResetMobile,
    onSendOtp,
    onVerifyOtp,
    onResendOtp,
}) => {
    const { t } = useTranslation()
    const [otpValue, setOtpValue] = useState('')
    const [isEditingMobile, setIsEditingMobile] = useState(false)
    const [mobileInput, setMobileInput] = useState('')

    const handleOtpInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.value.replace(/\D/g, '').slice(0, 6)
            setOtpValue(val)
        },
        []
    )

    const handleVerify = useCallback(() => {
        if (otpValue.length >= 4) onVerifyOtp(otpValue)
    }, [otpValue, onVerifyOtp])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && otpValue.length >= 4) onVerifyOtp(otpValue)
        },
        [otpValue, onVerifyOtp]
    )

    const handleStartEditMobile = useCallback(() => {
        setMobileInput(otpMobile)
        setIsEditingMobile(true)
    }, [otpMobile])

    const handleSaveMobile = useCallback(() => {
        const cleaned = mobileInput.replace(/\D/g, '')
        if (cleaned.length >= 10) {
            onMobileChange(cleaned)
            setIsEditingMobile(false)
        }
    }, [mobileInput, onMobileChange])

    const handleCancelEditMobile = useCallback(() => {
        setIsEditingMobile(false)
        setMobileInput('')
    }, [])

    const handleResetToOriginal = useCallback(() => {
        onResetMobile()
        setIsEditingMobile(false)
        setMobileInput('')
    }, [onResetMobile])

    const formatTimer = (seconds: number): string => {
        const m = Math.floor(seconds / 60)
        const s = seconds % 60
        return `${m}:${s.toString().padStart(2, '0')}`
    }

    const hasOriginal = originalMobile.length >= 4
    const hasMobile = otpMobile.length >= 4
    const isOtpSent = otpStatus === 'sent' || otpStatus === 'verifying'
    const isSending = otpStatus === 'sending'
    const isVerifying = otpStatus === 'verifying'
    const isError =
        otpMessage?.includes('Invalid') ||
        otpMessage?.includes('blocked') ||
        otpMessage?.includes('failed')

    // ── Verified state — compact success bar ──
    if (otpStatus === 'verified') {
        return (
            <div
                className={clsx(
                    'relative overflow-hidden rounded-xl border',
                    'bg-linear-to-r from-emerald-50 via-emerald-50/50 to-white',
                    'dark:from-emerald-950/30 dark:via-emerald-950/15 dark:to-slate-800/80',
                    'border-emerald-200/80 dark:border-emerald-800/50'
                )}
            >
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 dark:bg-emerald-400" />
                <div className="flex items-center gap-3 px-5 py-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center ring-4 ring-emerald-50 dark:ring-emerald-900/20">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                            {t(
                                'endorsements.otp.mobileVerified',
                                'Mobile verified'
                            )}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                            {maskedMobile && (
                                <span className="text-xs text-emerald-600/70 dark:text-emerald-500 font-mono">
                                    {maskedMobile}
                                </span>
                            )}
                            {isMobileEdited ? (
                                <Badge variant="warning" size="xs">
                                    {t('endorsements.otp.changed', 'Changed')}
                                </Badge>
                            ) : hasOriginal ? (
                                <Badge variant="default" size="xs">
                                    {t('endorsements.otp.original', 'Original')}
                                </Badge>
                            ) : null}
                        </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                </div>
            </div>
        )
    }

    // ── Pre-send state: idle / sending / failed ──
    if (!isOtpSent) {
        return (
            <Card className="p-5">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700/60 dark:to-slate-700/40 flex items-center justify-center shrink-0">
                        <Smartphone className="w-4.5 h-4.5 text-slate-500 dark:text-slate-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t('endorsements.otp.title', 'Mobile Verification')}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {t(
                                'endorsements.otp.description',
                                "An OTP will be sent to the customer's registered mobile for verification"
                            )}
                        </p>
                    </div>
                </div>

                {/* Mobile number + Send OTP */}
                <div className="mt-4 flex items-center gap-3 flex-wrap">
                    {isEditingMobile ? (
                        <>
                            <div className="relative flex-1 max-w-xs">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                                <input
                                    type="tel"
                                    inputMode="numeric"
                                    value={mobileInput}
                                    onChange={(e) =>
                                        setMobileInput(
                                            e.target.value
                                                .replace(/\D/g, '')
                                                .slice(
                                                    0,
                                                    VALIDATION.PHONE_LENGTH
                                                )
                                        )
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter')
                                            handleSaveMobile()
                                        if (e.key === 'Escape')
                                            handleCancelEditMobile()
                                    }}
                                    placeholder={t(
                                        'endorsements.otp.enterMobile',
                                        'Enter mobile number'
                                    )}
                                    autoFocus
                                    className={clsx(
                                        'w-full pl-9 pr-3 py-2 text-sm rounded-lg border',
                                        'bg-white dark:bg-slate-800/80',
                                        'border-primary-300 dark:border-primary-600',
                                        'text-slate-900 dark:text-white',
                                        'placeholder:text-slate-400 dark:placeholder:text-slate-600',
                                        'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30',
                                        'transition-all duration-200'
                                    )}
                                />
                            </div>
                            <Button
                                size="sm"
                                variant="primary"
                                onClick={handleSaveMobile}
                                disabled={
                                    mobileInput.replace(/\D/g, '').length <
                                    VALIDATION.PHONE_LENGTH
                                }
                            >
                                {t('common.save', 'Save')}
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={handleCancelEditMobile}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                        </>
                    ) : hasMobile ? (
                        <>
                            <div
                                className={clsx(
                                    'inline-flex items-center gap-2 px-3 py-2 rounded-lg',
                                    'bg-slate-50 dark:bg-slate-800/60',
                                    'border border-slate-200/60 dark:border-slate-700/40'
                                )}
                            >
                                <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                <span className="text-sm font-mono text-slate-700 dark:text-slate-300">
                                    {maskedMobile}
                                </span>
                                {isMobileEdited ? (
                                    <Badge variant="warning" size="xs">
                                        {t(
                                            'endorsements.otp.changed',
                                            'Changed'
                                        )}
                                    </Badge>
                                ) : (
                                    <Badge variant="default" size="xs">
                                        {t(
                                            'endorsements.otp.original',
                                            'Original'
                                        )}
                                    </Badge>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={handleStartEditMobile}
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                            >
                                <PenLine className="w-3 h-3" />
                                {t('endorsements.otp.editMobile', 'Edit')}
                            </button>
                            {isMobileEdited && (
                                <button
                                    type="button"
                                    onClick={handleResetToOriginal}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                >
                                    <RotateCcw className="w-3 h-3" />
                                    {t(
                                        'endorsements.otp.useOriginal',
                                        'Use original'
                                    )}
                                </button>
                            )}
                            <div className="ml-auto">
                                <Button
                                    size="sm"
                                    onClick={onSendOtp}
                                    loading={isSending}
                                    disabled={isSending || isEditingMobile}
                                    icon={<Send className="w-3.5 h-3.5" />}
                                >
                                    {t('endorsements.otp.sendOtp', 'Send OTP')}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={handleStartEditMobile}
                            className={clsx(
                                'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
                                'text-primary-600 dark:text-primary-400',
                                'bg-primary-50/80 dark:bg-primary-900/15',
                                'hover:bg-primary-100 dark:hover:bg-primary-900/25',
                                'border border-dashed border-primary-300/60 dark:border-primary-700/40',
                                'transition-colors'
                            )}
                        >
                            <Phone className="w-3.5 h-3.5" />
                            {t(
                                'endorsements.otp.addMobile',
                                'Add mobile number'
                            )}
                        </button>
                    )}
                </div>

                {/* Failed message */}
                {otpStatus === 'failed' && otpMessage && (
                    <div className="flex items-center gap-2 mt-3 text-xs text-rose-600 dark:text-rose-400 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {otpMessage}
                    </div>
                )}
            </Card>
        )
    }

    // ── OTP Sent — enter & verify state ──
    return (
        <Card className="p-5">
            {/* Sent header row */}
            <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-lg bg-linear-to-br from-primary-100 to-primary-50 dark:from-primary-900/40 dark:to-primary-900/20 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {t('endorsements.otp.enterOtp', 'Enter OTP')}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {t(
                            'endorsements.otp.otpSentTo',
                            'OTP sent to {{mobile}}',
                            { mobile: maskedMobile }
                        )}
                    </p>
                </div>
                {/* Timer badge */}
                <div
                    className={clsx(
                        'shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums',
                        otpExpirySeconds > 0
                            ? 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300'
                            : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'
                    )}
                >
                    <Clock className="w-3 h-3" />
                    {otpExpirySeconds > 0
                        ? formatTimer(otpExpirySeconds)
                        : t('endorsements.otp.expired', 'Expired')}
                </div>
            </div>

            {/* Error inline */}
            {otpMessage && isError && (
                <div className="flex items-center gap-2 mb-3 text-xs text-rose-600 dark:text-rose-400 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {otpMessage}
                </div>
            )}

            {/* OTP input row */}
            <div className="flex items-center gap-3">
                <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otpValue}
                    onChange={handleOtpInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="• • • • • •"
                    maxLength={6}
                    className={clsx(
                        'w-36 px-3 py-2 text-center text-lg font-medium tracking-[0.2em] rounded-lg border',
                        'bg-white dark:bg-slate-800/80',
                        'text-slate-600 dark:text-slate-300',
                        'placeholder:text-slate-300 dark:placeholder:text-slate-600 placeholder:text-sm placeholder:font-normal placeholder:tracking-[0.1em]',
                        'focus:outline-hidden transition-all duration-200',
                        isError
                            ? 'border-rose-300 dark:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 dark:focus:border-primary-500'
                    )}
                />
                <Button
                    size="sm"
                    onClick={handleVerify}
                    loading={isVerifying}
                    disabled={otpValue.length < 4 || isVerifying}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                >
                    {t('endorsements.otp.verify', 'Verify')}
                </Button>
                <span className="text-slate-200 dark:text-slate-700">|</span>
                <button
                    type="button"
                    onClick={onResendOtp}
                    disabled={isVerifying || isSending}
                    className={clsx(
                        'inline-flex items-center gap-1.5 text-xs font-semibold',
                        'text-primary-600 dark:text-primary-400',
                        'hover:text-primary-700 dark:hover:text-primary-300',
                        'disabled:opacity-50 disabled:cursor-not-allowed',
                        'transition-colors'
                    )}
                >
                    <RefreshCw className="w-3 h-3" />
                    {t('endorsements.otp.resend', 'Resend')}
                </button>
            </div>
        </Card>
    )
}

// ===== View Toggle Button =====
const ViewToggle: React.FC<{
    viewMode: 'tabs' | 'stacked'
    onToggle: () => void
    t: (key: string, fallback: string) => string
}> = ({ viewMode, onToggle, t }) => (
    <button
        type="button"
        onClick={onToggle}
        className={clsx(
            'shrink-0 p-1.5 rounded-lg transition-colors ml-auto',
            'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300',
            'hover:bg-slate-100 dark:hover:bg-slate-700/60'
        )}
        title={
            viewMode === 'tabs'
                ? t('endorsements.showAll', 'Show all categories')
                : t('endorsements.showTabs', 'Show as tabs')
        }
    >
        {viewMode === 'tabs' ? (
            <Layers className="w-4 h-4" />
        ) : (
            <LayoutGrid className="w-4 h-4" />
        )}
    </button>
)

// ===== Collapsed Endorsement Summary =====
const CollapsedEndorsementSummary: React.FC<{
    selectedType: EndorsementTypeOption
    colorIndex: number
    onExpand: () => void
}> = ({ selectedType, colorIndex, onExpand }) => {
    const { t } = useTranslation()
    const isFin = selectedType.financialtype === 'FIN'
    const scheme = CARD_COLOR_SCHEMES[colorIndex % CARD_COLOR_SCHEMES.length]

    return (
        <div
            className={clsx(
                'relative flex items-center gap-4 p-4 rounded-xl border',
                'bg-linear-to-br from-white via-slate-50/30 to-white',
                'dark:from-slate-800/90 dark:via-slate-800/70 dark:to-slate-850/90',
                'border-slate-200/70 dark:border-slate-700/50',
                'shadow-xs',
                'transition-all duration-300'
            )}
        >
            {/* Top accent line matching selected category */}
            <div
                className={clsx(
                    'absolute top-0 inset-x-0 h-[2px] rounded-t-xl',
                    isFin
                        ? 'bg-linear-to-r from-amber-400 via-amber-500 to-orange-400'
                        : 'bg-linear-to-r from-sky-400 via-sky-500 to-blue-400'
                )}
            />

            {/* Icon */}
            <div
                className={clsx(
                    'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                    'bg-linear-to-br shadow-xs',
                    scheme.bg,
                    scheme.shadow
                )}
            >
                <TransactionIcon
                    code={selectedType.transactioncode}
                    name={selectedType.transactionname}
                    financialtype={selectedType.financialtype}
                    className={clsx('w-[18px] h-[18px]', scheme.text)}
                />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                    {selectedType.transactionname}
                </p>
                {selectedType.description && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed mt-0.5 line-clamp-1">
                        {selectedType.description}
                    </p>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                    <Badge variant={isFin ? 'warning' : 'info'} size="xs">
                        {isFin
                            ? t(
                                  'endorsements.categories.financial',
                                  'Financial'
                              )
                            : t(
                                  'endorsements.categories.nonFinancial',
                                  'Non-Financial'
                              )}
                    </Badge>
                    <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        {t('endorsements.eligible', 'Eligible')}
                    </span>
                    <span className="text-[10px] text-slate-400/70 dark:text-slate-600">
                        {selectedType.transactioncode}
                    </span>
                </div>
            </div>

            {/* Change button */}
            <button
                type="button"
                onClick={onExpand}
                className={clsx(
                    'shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium',
                    'text-primary-600 dark:text-primary-400',
                    'bg-primary-50 dark:bg-primary-900/20',
                    'hover:bg-primary-100 dark:hover:bg-primary-900/30',
                    'border border-primary-200/60 dark:border-primary-700/40',
                    'transition-colors duration-200'
                )}
            >
                <PenLine className="w-3 h-3" />
                {t('endorsements.changeType', 'Change')}
            </button>
        </div>
    )
}

// ===== Main Content =====
const InitiateEndorsementContent: React.FC<{
    editEndorsementId?: string | null
    urlMode?: string
    prefillPolicyId?: string
}> = ({ editEndorsementId, urlMode, prefillPolicyId }) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/product/operations/endorsements')

    const isEditMode = urlMode === 'edit' && !!editEndorsementId
    const isViewMode = urlMode === 'view'

    const {
        isEditLoading,
        policies,
        isPoliciesLoading,
        selectedPolicyId,
        selectedPolicy,
        policyDetail,
        isPolicyDetailLoading,
        handlePolicyChange,
        isTypesLoading,
        categories,
        selectedTransactionCode,
        selectedType,
        handleTransactionCodeSelect,
        isCardsCollapsed,
        toggleCardsCollapsed,
        eligibilityStatus,
        eligibilityMessage,
        hasInputFields,
        formValues,
        errorFields,
        isConfigLoading,
        handleFieldChange,
        otpStatus,
        otpMessage,
        otpExpirySeconds,
        maskedMobile,
        originalMobile,
        otpMobile,
        isMobileEdited,
        handleMobileChange,
        handleResetMobile,
        handleSendOtp,
        handleVerifyOtp,
        handleResendOtp,
        isSubmitting,
        handleSubmit,
        submittedEndorsementId,
        submittedWfRequestId,
        submittedAllowedActions,
        submittedValidationResult,
        calcOutputValues,
        isLoadingCalcOutput,
        handleWorkflowAction,
        handleDismissResult,
    } = useInitiateEndorsement(
        isEditMode ? editEndorsementId : null,
        prefillPolicyId
    )

    // ── Actions Modal state ──
    const [showActionsModal, setShowActionsModal] = useState(false)

    // User clicks "Proceed" after reviewing premium to open actions modal
    const handleProceedToActions = useCallback(() => {
        if (submittedAllowedActions.length > 0) {
            setShowActionsModal(true)
        }
    }, [submittedAllowedActions])

    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    const policyOptions = useMemo(() => {
        const opts = policies.map((p) => {
            const lobName = getLobDisplay(lobSubLobData, p.lob) || p.lob
            const subLobName =
                getSubLobDisplay(lobSubLobData, p.sublob) || p.sublob
            return {
                value: p.policyId,
                label:
                    p.proposerName && p.proposerName !== '-'
                        ? `${p.policyId} - ${p.proposerName}`
                        : p.policyId,
                description: p.productName
                    ? `${p.productName} (${lobName}/${subLobName})`
                    : `${lobName}/${subLobName}`,
            }
        })
        // In edit/view mode inject a synthetic option so the Select displays the policy id
        if ((isEditMode || isViewMode) && selectedPolicy) {
            const lobName =
                getLobDisplay(lobSubLobData, selectedPolicy.lob) ||
                selectedPolicy.lob
            const subLobName =
                getSubLobDisplay(lobSubLobData, selectedPolicy.sublob) ||
                selectedPolicy.sublob
            opts.push({
                value: selectedPolicy.policyId,
                label:
                    selectedPolicy.proposerName &&
                    selectedPolicy.proposerName !== '-'
                        ? `${selectedPolicy.policyId} - ${selectedPolicy.proposerName}`
                        : selectedPolicy.policyId,
                description: selectedPolicy.productName
                    ? `${selectedPolicy.productName} (${lobName}/${subLobName})`
                    : `${lobName}/${subLobName}`,
            })
        }
        return opts
    }, [policies, lobSubLobData, isEditMode, isViewMode, selectedPolicy])

    const [activeCategoryTab, setActiveCategoryTab] = useState(0)
    const [viewMode, setViewMode] = useState<'tabs' | 'stacked'>('stacked')
    const [typeSearchQuery, setTypeSearchQuery] = useState('')

    // Reset tab index and search when categories change (policy/product change)
    useEffect(() => {
        setActiveCategoryTab(0)
        setTypeSearchQuery('')
    }, [categories])

    // Filter categories by search query
    const filteredCategories = useMemo(() => {
        const q = typeSearchQuery.trim().toLowerCase()
        if (!q) return categories
        return categories
            .map((cat) => ({
                ...cat,
                types: cat.types.filter(
                    (et) =>
                        et.transactionname.toLowerCase().includes(q) ||
                        et.transactioncode.toLowerCase().includes(q)
                ),
            }))
            .filter((cat) => cat.types.length > 0)
    }, [categories, typeSearchQuery])

    // Find the color index of the selected type within its category for consistent icon color
    const selectedTypeColorIndex = useMemo(() => {
        if (!selectedType) return 0
        for (const cat of categories) {
            const idx = cat.types.findIndex(
                (et) => et.transactioncode === selectedType.transactioncode
            )
            if (idx >= 0) return idx
        }
        return 0
    }, [selectedType, categories])

    // Show loading while edit mode data is loading
    if (isEditMode && isEditLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    const activeCategory =
        filteredCategories[activeCategoryTab] ?? filteredCategories[0]
    const isEligible = eligibilityStatus === 'eligible'
    const isOtpVerified = otpStatus === 'verified'

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            {/* ── Header ── */}
            <div className="flex items-center gap-3">
                <IconButton
                    variant="outline"
                    size="md"
                    onClick={goBack}
                    icon={<ArrowLeft />}
                    aria-label={t('common.back', 'Back')}
                    className="shrink-0"
                />
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30">
                    <FileEdit className="w-5 h-5" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight font-display">
                        {isEditMode
                            ? t('endorsements.editTitle', 'Edit Endorsement')
                            : isViewMode
                              ? t('endorsements.viewTitle', 'View Endorsement')
                              : t(
                                    'endorsements.initiateTitle',
                                    'Initiate Endorsement'
                                )}
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isEditMode
                            ? t(
                                  'endorsements.editSubtitle',
                                  'Modify endorsement details and resubmit'
                              )
                            : isViewMode
                              ? t(
                                    'endorsements.viewSubtitle',
                                    'Read-only view of endorsement details'
                                )
                              : t(
                                    'endorsements.initiateSubtitle',
                                    'Select a policy and endorsement type to proceed'
                                )}
                    </p>
                </div>
            </div>

            {/* ── Two-column layout ── */}
            <div className="flex flex-col lg:flex-row gap-6">
                {/* Left Column - Main content */}
                <div className="flex-1 lg:w-2/3 space-y-5">
                    {/* ── Step 1: Policy Search ── */}
                    <Card className="p-5">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/80 flex items-center justify-center">
                                <Search className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            </div>
                            <div>
                                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                    {t(
                                        'endorsements.searchPolicy',
                                        'Search Policy'
                                    )}
                                </h2>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    {t(
                                        'endorsements.searchPolicyDesc',
                                        'Find and select the policy to endorse'
                                    )}
                                </p>
                            </div>
                        </div>
                        <Select
                            value={selectedPolicyId}
                            onChange={(val) =>
                                handlePolicyChange(val as string)
                            }
                            options={policyOptions}
                            placeholder={t(
                                'endorsements.policyPlaceholder',
                                'Search and select a policy...'
                            )}
                            searchable
                            disabled={
                                isPoliciesLoading ||
                                isEditMode ||
                                isViewMode ||
                                !!prefillPolicyId
                            }
                            required
                        />
                        {isPoliciesLoading && (
                            <div className="flex items-center gap-2 mt-3 text-sm text-slate-500 dark:text-slate-400">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {t(
                                    'endorsements.loadingPolicies',
                                    'Loading policies...'
                                )}
                            </div>
                        )}
                    </Card>

                    {/* ── Policy info bar (compact, below lg only) ── */}
                    {selectedPolicyId && selectedPolicy && (
                        <PolicyInfoBar
                            policy={selectedPolicy}
                            policyDetail={policyDetail}
                            isLoading={isPolicyDetailLoading}
                        />
                    )}

                    {/* ── Step 2: Endorsement Types ── */}
                    {selectedPolicyId && (
                        <>
                            {isTypesLoading ? (
                                <SectionLoader />
                            ) : categories.length > 0 ? (
                                <>
                                    {/* Collapsed summary — shown when eligible and cards are collapsed */}
                                    {isCardsCollapsed && selectedType ? (
                                        <CollapsedEndorsementSummary
                                            selectedType={selectedType}
                                            colorIndex={selectedTypeColorIndex}
                                            onExpand={toggleCardsCollapsed}
                                        />
                                    ) : (
                                        /* Expanded card grid */
                                        <div className="space-y-5">
                                            {/* Collapse button when eligible and expanded */}
                                            {isEligible && selectedType && (
                                                <div className="flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            toggleCardsCollapsed
                                                        }
                                                        className={clsx(
                                                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium',
                                                            'text-slate-500 dark:text-slate-400',
                                                            'hover:text-slate-700 dark:hover:text-slate-200',
                                                            'hover:bg-slate-100 dark:hover:bg-slate-700/60',
                                                            'transition-colors duration-200'
                                                        )}
                                                    >
                                                        <ChevronUp className="w-3.5 h-3.5" />
                                                        {t(
                                                            'endorsements.collapseCards',
                                                            'Collapse'
                                                        )}
                                                    </button>
                                                </div>
                                            )}

                                            {/* Search + view toggle bar (always visible) */}
                                            <div className="flex items-center gap-2">
                                                {/* Tabs (only in tab mode with results) */}
                                                {viewMode === 'tabs' &&
                                                    filteredCategories.length >
                                                        0 &&
                                                    filteredCategories.map(
                                                        (cat, idx) => (
                                                            <TabButton
                                                                key={cat.key}
                                                                active={
                                                                    activeCategoryTab ===
                                                                    idx
                                                                }
                                                                onClick={() =>
                                                                    setActiveCategoryTab(
                                                                        idx
                                                                    )
                                                                }
                                                                icon={
                                                                    cat.key ===
                                                                    'FIN' ? (
                                                                        <span className="text-xs font-bold leading-none">
                                                                            {getCurrentCurrencySymbol()}
                                                                        </span>
                                                                    ) : (
                                                                        <FileText className="w-3.5 h-3.5" />
                                                                    )
                                                                }
                                                                label={
                                                                    cat.label
                                                                }
                                                                badge={
                                                                    cat.types
                                                                        .length
                                                                }
                                                                size="sm"
                                                            />
                                                        )
                                                    )}
                                                {/* Stacked header: category icon + label (only first category in stacked mode, no results still shows search) */}
                                                {viewMode === 'stacked' &&
                                                    filteredCategories.length >
                                                        0 &&
                                                    (() => {
                                                        const cat =
                                                            filteredCategories[0]
                                                        return (
                                                            <>
                                                                <div
                                                                    className={clsx(
                                                                        'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                                                                        cat.key ===
                                                                            'FIN'
                                                                            ? 'bg-linear-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-900/20'
                                                                            : 'bg-linear-to-br from-sky-100 to-sky-50 dark:from-sky-900/40 dark:to-sky-900/20'
                                                                    )}
                                                                >
                                                                    {cat.key ===
                                                                    'FIN' ? (
                                                                        <span className="text-sm font-bold text-amber-600 dark:text-amber-400 leading-none">
                                                                            {getCurrentCurrencySymbol()}
                                                                        </span>
                                                                    ) : (
                                                                        <FileText className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center gap-2">
                                                                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-tight">
                                                                            {
                                                                                cat.label
                                                                            }
                                                                        </h3>
                                                                        <Badge
                                                                            variant={
                                                                                cat.key ===
                                                                                'FIN'
                                                                                    ? 'warning'
                                                                                    : 'info'
                                                                            }
                                                                            size="xs"
                                                                        >
                                                                            {
                                                                                cat
                                                                                    .types
                                                                                    .length
                                                                            }
                                                                        </Badge>
                                                                    </div>
                                                                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                                                        {
                                                                            cat.description
                                                                        }
                                                                    </p>
                                                                </div>
                                                            </>
                                                        )
                                                    })()}
                                                <div className="relative ml-auto flex items-center gap-1 shrink-0">
                                                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
                                                    <input
                                                        type="text"
                                                        value={typeSearchQuery}
                                                        onChange={(e) =>
                                                            setTypeSearchQuery(
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder={t(
                                                            'endorsements.searchTypes',
                                                            'Search...'
                                                        )}
                                                        className={clsx(
                                                            'w-44 pl-8 pr-2 py-1.5 text-xs rounded-md border',
                                                            'bg-white dark:bg-slate-800/80',
                                                            'border-slate-200 dark:border-slate-700',
                                                            'text-slate-700 dark:text-slate-300',
                                                            'placeholder:text-slate-400 dark:placeholder:text-slate-600',
                                                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 dark:focus:border-primary-500',
                                                            'transition-all duration-200'
                                                        )}
                                                    />
                                                    {categories.length > 1 && (
                                                        <ViewToggle
                                                            viewMode={viewMode}
                                                            onToggle={() =>
                                                                setViewMode(
                                                                    viewMode ===
                                                                        'tabs'
                                                                        ? 'stacked'
                                                                        : 'tabs'
                                                                )
                                                            }
                                                            t={t}
                                                        />
                                                    )}
                                                </div>
                                            </div>

                                            {/* No results */}
                                            {typeSearchQuery &&
                                                filteredCategories.length ===
                                                    0 && (
                                                    <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-6">
                                                        {t(
                                                            'endorsements.noSearchResults',
                                                            'No transactions match "{{query}}"',
                                                            {
                                                                query: typeSearchQuery,
                                                            }
                                                        )}
                                                    </p>
                                                )}

                                            {/* Tabbed view */}
                                            {viewMode === 'tabs' &&
                                                filteredCategories.length >
                                                    0 && (
                                                    <>
                                                        {activeCategory && (
                                                            <>
                                                                <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                                                                    {
                                                                        activeCategory.description
                                                                    }
                                                                </p>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                    {activeCategory.types.map(
                                                                        (
                                                                            et,
                                                                            idx
                                                                        ) => (
                                                                            <EndorsementTypeCard
                                                                                key={
                                                                                    et.transactioncode
                                                                                }
                                                                                endorsementType={
                                                                                    et
                                                                                }
                                                                                isSelected={
                                                                                    selectedTransactionCode ===
                                                                                    et.transactioncode
                                                                                }
                                                                                isChecking={
                                                                                    eligibilityStatus ===
                                                                                        'checking' &&
                                                                                    selectedTransactionCode ===
                                                                                        et.transactioncode
                                                                                }
                                                                                isIneligible={
                                                                                    eligibilityStatus ===
                                                                                        'ineligible' &&
                                                                                    selectedTransactionCode ===
                                                                                        et.transactioncode
                                                                                }
                                                                                colorIndex={
                                                                                    idx
                                                                                }
                                                                                onSelect={
                                                                                    handleTransactionCodeSelect
                                                                                }
                                                                            />
                                                                        )
                                                                    )}
                                                                </div>
                                                            </>
                                                        )}
                                                    </>
                                                )}

                                            {/* Stacked view */}
                                            {viewMode === 'stacked' &&
                                                filteredCategories.length > 0 &&
                                                filteredCategories.map(
                                                    (cat, catIdx) => (
                                                        <div
                                                            key={cat.key}
                                                            className="space-y-3"
                                                        >
                                                            {/* Show header for 2nd+ categories only (first is in the shared bar) */}
                                                            {catIdx > 0 && (
                                                                <div className="flex items-center gap-3">
                                                                    <div
                                                                        className={clsx(
                                                                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                                                                            cat.key ===
                                                                                'FIN'
                                                                                ? 'bg-linear-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-900/20'
                                                                                : 'bg-linear-to-br from-sky-100 to-sky-50 dark:from-sky-900/40 dark:to-sky-900/20'
                                                                        )}
                                                                    >
                                                                        {cat.key ===
                                                                        'FIN' ? (
                                                                            <span className="text-sm font-bold text-amber-600 dark:text-amber-400 leading-none">
                                                                                {getCurrentCurrencySymbol()}
                                                                            </span>
                                                                        ) : (
                                                                            <FileText className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                                                        )}
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="flex items-center gap-2">
                                                                            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-tight">
                                                                                {
                                                                                    cat.label
                                                                                }
                                                                            </h3>
                                                                            <Badge
                                                                                variant={
                                                                                    cat.key ===
                                                                                    'FIN'
                                                                                        ? 'warning'
                                                                                        : 'info'
                                                                                }
                                                                                size="xs"
                                                                            >
                                                                                {
                                                                                    cat
                                                                                        .types
                                                                                        .length
                                                                                }
                                                                            </Badge>
                                                                        </div>
                                                                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                                                            {
                                                                                cat.description
                                                                            }
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                {cat.types.map(
                                                                    (
                                                                        et,
                                                                        idx
                                                                    ) => (
                                                                        <EndorsementTypeCard
                                                                            key={
                                                                                et.transactioncode
                                                                            }
                                                                            endorsementType={
                                                                                et
                                                                            }
                                                                            isSelected={
                                                                                selectedTransactionCode ===
                                                                                et.transactioncode
                                                                            }
                                                                            isChecking={
                                                                                eligibilityStatus ===
                                                                                    'checking' &&
                                                                                selectedTransactionCode ===
                                                                                    et.transactioncode
                                                                            }
                                                                            isIneligible={
                                                                                eligibilityStatus ===
                                                                                    'ineligible' &&
                                                                                selectedTransactionCode ===
                                                                                    et.transactioncode
                                                                            }
                                                                            colorIndex={
                                                                                idx
                                                                            }
                                                                            onSelect={
                                                                                handleTransactionCodeSelect
                                                                            }
                                                                        />
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <Card className="p-8 text-center">
                                    <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 dark:bg-slate-700/80 flex items-center justify-center mb-3">
                                        <FileText className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                                    </div>
                                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                        {t(
                                            'endorsements.noTypesAvailable',
                                            'No transactions available for this product'
                                        )}
                                    </p>
                                </Card>
                            )}
                        </>
                    )}

                    {/* ── Ineligible message ── */}
                    {eligibilityStatus === 'ineligible' &&
                        eligibilityMessage && (
                            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-900/15 border border-rose-200 dark:border-rose-800/60">
                                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                                <p className="text-sm text-rose-600 dark:text-rose-400">
                                    {eligibilityMessage}
                                </p>
                            </div>
                        )}

                    {/* ── FIN Post-submit: Premium diff view ── */}
                    {submittedEndorsementId && (
                        <EndorsementPremiumDiff
                            calcOutputValues={calcOutputValues}
                            isLoading={isLoadingCalcOutput}
                            endorsementId={submittedEndorsementId}
                            onDismiss={handleDismissResult}
                            onProceed={handleProceedToActions}
                            hasAllowedActions={
                                submittedAllowedActions.length > 0
                            }
                        />
                    )}

                    {/* ── Step 3: Eligible flow ── */}
                    {isEligible && !submittedEndorsementId && (
                        <>
                            {/* Eligibility passed banner */}
                            <div className="relative overflow-hidden flex items-center gap-3 px-5 py-4 rounded-xl bg-linear-to-r from-emerald-50 via-emerald-50/70 to-teal-50/50 dark:from-emerald-900/20 dark:via-emerald-900/10 dark:to-teal-900/10 border border-emerald-200/80 dark:border-emerald-800/50">
                                <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
                                    <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                                        {t(
                                            'endorsements.eligibilityPassed',
                                            'Eligibility check passed'
                                        )}
                                    </p>
                                    <p className="text-xs text-emerald-600/70 dark:text-emerald-500/60 mt-0.5">
                                        {t(
                                            'endorsements.eligibilityPassedDesc',
                                            'You can now configure and submit this endorsement'
                                        )}
                                    </p>
                                </div>
                                <CheckCircle2 className="w-5 h-5 text-emerald-400 dark:text-emerald-500 shrink-0" />
                            </div>

                            {/* Dynamic form / no-inputs */}
                            {isConfigLoading ? (
                                <SectionLoader />
                            ) : hasInputFields ? (
                                <EndorsementDynamicForm
                                    formValues={formValues}
                                    errorFields={errorFields}
                                    onFieldChange={handleFieldChange}
                                    readOnly={isViewMode}
                                />
                            ) : (
                                <Card className="p-6 text-center">
                                    <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-3">
                                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                    </div>
                                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            'endorsements.noInputsRequired',
                                            'No additional inputs required'
                                        )}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        {t(
                                            'endorsements.noInputsRequiredDesc',
                                            'This endorsement can be submitted directly'
                                        )}
                                    </p>
                                </Card>
                            )}

                            {/* ── Remarks ── */}
                            <Card className="p-5 sm:p-6">
                                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                                    {t('endorsements.remarks', 'Remarks')}
                                </label>
                                <textarea
                                    rows={3}
                                    value={formValues['REMARKS'] || ''}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'REMARKS',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'endorsements.remarksPlaceholder',
                                        'Enter remarks for this service request...'
                                    )}
                                    className={clsx(
                                        'w-full px-3 py-2 text-sm rounded-lg border',
                                        'bg-white dark:bg-slate-800/80',
                                        'border-slate-200 dark:border-slate-700',
                                        'text-slate-700 dark:text-slate-300',
                                        'placeholder:text-slate-400 dark:placeholder:text-slate-600',
                                        'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 dark:focus:border-primary-500',
                                        'transition-all duration-200 resize-none'
                                    )}
                                />
                            </Card>

                            {/* ── Step 4: OTP Verification (hidden in edit mode) ── */}
                            {!isConfigLoading && !isEditMode && !isViewMode && (
                                <OtpVerificationSection
                                    otpStatus={otpStatus}
                                    otpMessage={otpMessage}
                                    otpExpirySeconds={otpExpirySeconds}
                                    maskedMobile={maskedMobile}
                                    originalMobile={originalMobile}
                                    otpMobile={otpMobile}
                                    isMobileEdited={isMobileEdited}
                                    onMobileChange={handleMobileChange}
                                    onResetMobile={handleResetMobile}
                                    onSendOtp={handleSendOtp}
                                    onVerifyOtp={handleVerifyOtp}
                                    onResendOtp={handleResendOtp}
                                />
                            )}

                            {/* ── Footer actions ── */}
                            {!isViewMode && (
                                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700/40">
                                    <Button
                                        variant="ghost"
                                        onClick={() =>
                                            navigate(
                                                '/product/operations/endorsements'
                                            )
                                        }
                                    >
                                        {t('common.cancel', 'Cancel')}
                                    </Button>
                                    <Button
                                        onClick={handleSubmit}
                                        loading={isSubmitting}
                                        disabled={
                                            isSubmitting ||
                                            isConfigLoading ||
                                            (!isEditMode && !isOtpVerified)
                                        }
                                        icon={<Send className="w-4 h-4" />}
                                    >
                                        {isEditMode
                                            ? t(
                                                  'endorsements.updateEndorsement',
                                                  'Update Endorsement'
                                              )
                                            : t(
                                                  'endorsements.submit',
                                                  'Submit Endorsement'
                                              )}
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Right Column - Policy Sidebar */}
                {selectedPolicyId && selectedPolicy && (
                    <div className="hidden lg:block lg:w-1/3 shrink-0">
                        <PolicySidebar
                            policy={selectedPolicy}
                            policyDetail={policyDetail}
                            isLoading={isPolicyDetailLoading}
                            selectedType={selectedType}
                            categories={categories}
                        />
                    </div>
                )}
            </div>

            {/* Workflow Actions Modal — same as quotation page */}
            <QuoteActionsModal
                isOpen={showActionsModal}
                onClose={() => setShowActionsModal(false)}
                onActionSelect={async (action, wfRequestId, comment) => {
                    const status = await handleWorkflowAction(
                        action,
                        wfRequestId,
                        comment
                    )
                    if (status === 'COMPLETE') {
                        setShowActionsModal(false)
                    }
                    return status
                }}
                submitQuoteResponse={
                    submittedValidationResult
                        ? ({
                              stpevaluationresponse: submittedValidationResult,
                          } as unknown as SubmitQuoteResponse)
                        : undefined
                }
                allowedActions={submittedAllowedActions}
                wfRequestId={submittedWfRequestId ?? undefined}
                onReferralComplete={() => {
                    setShowActionsModal(false)
                    handleDismissResult()
                }}
            />
        </div>
    )
}

// ===== Outer Wrapper =====
export const InitiateEndorsement: React.FC = () => {
    // Check for encrypted ID param (edit/view mode)
    const {
        id: editEndorsementId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')
    const urlMode = context?.mode as string | undefined

    // When mode=create, the encrypted ID is a policyId to prefill (from policy detail page)
    const prefillPolicyId =
        urlMode === 'create' && editEndorsementId
            ? String(editEndorsementId)
            : undefined

    // Only treat as edit when mode is edit/view (not create)
    const actualEditId =
        urlMode !== 'create' && editEndorsementId
            ? String(editEndorsementId)
            : null

    if (isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    return (
        <ProductConfigProvider>
            <InitiateEndorsementContent
                editEndorsementId={actualEditId}
                urlMode={urlMode}
                prefillPolicyId={prefillPolicyId}
            />
        </ProductConfigProvider>
    )
}
