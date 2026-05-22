/**
 * Stamp Duty Detail Page - View stamp duty record
 * Tabs: Details, Statement
 */
import {
    Stamp,
    ArrowLeft,
    FileText,
    TrendingUp,
    Calendar,
    Hash,
    Banknote,
    CheckCircle2,
    XCircle,
    Clock,
    RefreshCw,
    IndianRupee,
    FileCheck,
    AlertTriangle,
    BookOpen,
} from 'lucide-react'
import React, { useState, useCallback, useEffect, useMemo } from 'react'

import {
    TabButton,
    ScrollableTabBar,
    PageLoader,
    InfoRow,
} from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useDecryptedParam } from '@/hooks/useSecureUrl'
import {
    StatementTab,
    AccountingEntriesTab,
} from '@/modules/banking/components'
import { logger } from '@/utils/logger'
import { useMasterKeywords } from '@/hooks/queries/useMasterKeywords'
import {
    getStampDutyById,
    calculateStampDutyStatus,
    getStampDutyStatusColor,
    mapStampDutyStatement,
    type StampDutyRecord,
} from '@modules/banking/services/stampDutyService'

// Tab types
type TabType = 'details' | 'statement' | 'accounting'

// Status badge component
const StatusBadge: React.FC<{ status: 'ACTIVE' | 'EXPIRED' | 'PENDING' }> = ({
    status,
}) => {
    const { t } = useTranslation()
    const colors = getStampDutyStatusColor(status)
    const icons = {
        ACTIVE: <CheckCircle2 className="w-3.5 h-3.5" />,
        EXPIRED: <XCircle className="w-3.5 h-3.5" />,
        PENDING: <Clock className="w-3.5 h-3.5" />,
    }
    const labels = {
        ACTIVE: t('stampDuty.statuses.ACTIVE', 'Active'),
        EXPIRED: t('stampDuty.statuses.EXPIRED', 'Expired'),
        PENDING: t('stampDuty.statuses.PENDING', 'Pending'),
    }

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText}`}
        >
            {icons[status]}
            {labels[status]}
        </span>
    )
}

export const StampDutyDetail: React.FC = () => {
    const goBack = useGoBack('/banking/stamp-duty')
    const { t } = useTranslation()

    // Decrypt the URL parameter
    const { id: decodedId, isLoading: isDecrypting } = useDecryptedParam('id')
    const stampId = decodedId !== null ? String(decodedId) : null

    // State
    const [stampDuty, setStampDuty] = useState<StampDutyRecord | null>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<TabType>('details')

    // Fetch stamp duty data
    const fetchStampDuty = useCallback(async () => {
        if (!stampId) return
        setLoading(true)
        try {
            const data = await getStampDutyById(stampId)
            setStampDuty(data)
        } catch (error) {
            logger.error(
                'StampDutyDetail',
                'Failed to fetch stamp duty:',
                error
            )
        } finally {
            setLoading(false)
        }
    }, [stampId])

    useEffect(() => {
        if (isDecrypting) return
        if (stampId) {
            fetchStampDuty()
        } else {
            setLoading(false)
        }
    }, [stampId, isDecrypting, fetchStampDuty])

    // Calculate status
    const status = useMemo(() => {
        if (!stampDuty) return 'ACTIVE'
        return calculateStampDutyStatus(
            stampDuty.validfrom,
            stampDuty.validtill
        )
    }, [stampDuty])

    // Calculate utilization percentage
    const utilizationPercent = useMemo(() => {
        if (!stampDuty || !stampDuty.stampamount) return 0
        return Math.round(
            (stampDuty.utilizedamount / stampDuty.stampamount) * 100
        )
    }, [stampDuty])

    // Map statement entries to format expected by StatementTab
    const mappedStatement = useMemo(() => {
        if (!stampDuty?.statement?.entries)
            return { openingbalance: 0, closingbalance: 0, entries: [] }
        return {
            openingbalance: stampDuty.statement.openingbalance || 0,
            closingbalance: stampDuty.statement.closingbalance || 0,
            entries: stampDuty.statement.entries.map(mapStampDutyStatement),
        }
    }, [stampDuty?.statement])

    // Fetch TRANSACTIONTYPE master keywords for selection criteria display
    const { data: keywordData } = useMasterKeywords(['TRANSACTIONTYPE'])

    // Map selection criteria codes to full display names
    // API returns "stampselectioncriteria" as object or array
    const selectionCriteriaDisplay = useMemo(() => {
        const raw =
            stampDuty?.stampselectioncriteria || stampDuty?.selectioncriteria
        if (!raw) return []
        // Normalize to array (API may return single object or array)
        const criteria = Array.isArray(raw) ? raw : [raw]
        if (!criteria.length) return []
        const transactionTypes = keywordData?.TRANSACTIONTYPE || []

        return criteria
            .filter((c) => c.transactiontypecode)
            .map((c) => {
                const code = c.transactiontypecode!
                const matched = transactionTypes.find(
                    (opt) => opt.value === code
                )
                return {
                    code,
                    displayName: matched?.label || code,
                }
            })
    }, [
        stampDuty?.selectioncriteria,
        stampDuty?.stampselectioncriteria,
        keywordData,
    ])

    if (isDecrypting || loading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    if (!stampDuty) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col items-center justify-center gap-4 py-16">
                    <XCircle className="w-12 h-12 text-slate-400" />
                    <p className="text-slate-500 dark:text-slate-400">
                        {t('common.notFound', 'Record not found')}
                    </p>
                    <button
                        onClick={goBack}
                        className="text-primary-600 dark:text-primary-400 hover:underline text-sm"
                    >
                        {t('common.backToList', 'Back to list')}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            {/* Premium Header Card */}
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {/* Top gradient line */}
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-amber-400 via-orange-400 to-amber-500 pointer-events-none" />
                {/* Subtle dot pattern */}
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
                {/* Decorative blur */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-amber-400/10 to-transparent rounded-full blur-2xl pointer-events-none" />

                <div className="relative p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-6">
                        {/* Left side - Title and info */}
                        <div className="flex items-start gap-4">
                            <button
                                onClick={goBack}
                                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-500 shadow-xs hover:shadow-md transition-all duration-200"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500-30">
                                <Stamp className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {stampDuty.stampid}
                                    </h1>
                                    <StatusBadge status={status} />
                                </div>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                    {stampDuty.metadata?.certificateno && (
                                        <>
                                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                                <FileCheck className="w-4 h-4" />
                                                <span className="text-sm font-medium font-mono">
                                                    {
                                                        stampDuty.metadata
                                                            .certificateno
                                                    }
                                                </span>
                                            </div>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        </>
                                    )}
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Calendar className="w-4 h-4" />
                                        <span className="text-sm">
                                            {stampDuty.stampdutydate
                                                ? new Date(
                                                      stampDuty.stampdutydate
                                                  ).toLocaleDateString(
                                                      'en-IN',
                                                      {
                                                          day: '2-digit',
                                                          month: 'short',
                                                          year: 'numeric',
                                                      }
                                                  )
                                                : '-'}
                                        </span>
                                    </div>
                                    {stampDuty.currencycode && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <Banknote className="w-4 h-4" />
                                                <span className="text-sm">
                                                    {stampDuty.currencycode}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right side - Quick stats and actions */}
                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-3">
                            {/* Quick Stats */}
                            <div className="flex items-center gap-4">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                        {t(
                                            'stampDuty.stampAmount',
                                            'Stamp Amount'
                                        )}
                                    </p>
                                    <p className="text-lg font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                        {formatCurrency(
                                            stampDuty.stampamount ?? 0
                                        )}
                                    </p>
                                </div>
                                <div className="w-px h-10 bg-slate-200 dark:bg-slate-700" />
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                        {t('stampDuty.balance', 'Balance')}
                                    </p>
                                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {formatCurrency(
                                            stampDuty.balanceamount ?? 0
                                        )}
                                    </p>
                                </div>
                            </div>
                            {/* Actions */}
                            <button
                                onClick={fetchStampDuty}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
                            >
                                <RefreshCw className="w-4 h-4" />
                                {t('common.refresh', 'Refresh')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    {/* Tabs Card */}
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <ScrollableTabBar>
                                <TabButton
                                    active={activeTab === 'details'}
                                    icon={<FileText className="w-4 h-4" />}
                                    label={t('finance.tabs.details', 'Details')}
                                    onClick={() => setActiveTab('details')}
                                />
                                <TabButton
                                    active={activeTab === 'statement'}
                                    icon={<TrendingUp className="w-4 h-4" />}
                                    label={t(
                                        'finance.tabs.statement',
                                        'Statement'
                                    )}
                                    onClick={() => setActiveTab('statement')}
                                    badge={
                                        mappedStatement.entries?.length ||
                                        undefined
                                    }
                                />
                                <TabButton
                                    active={activeTab === 'accounting'}
                                    icon={<BookOpen className="w-4 h-4" />}
                                    label={t(
                                        'finance.tabs.accounting',
                                        'Accounting'
                                    )}
                                    onClick={() => setActiveTab('accounting')}
                                    badge={stampDuty.accountsentryids?.length}
                                />
                            </ScrollableTabBar>
                        </div>

                        {/* Tab Content */}
                        <div className="p-6 animate-fade-in">
                            {/* Details Tab */}
                            {activeTab === 'details' && (
                                <div className="space-y-6">
                                    {/* Stamp Details Section */}
                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-amber-400/40 to-transparent pointer-events-none" />
                                        <div className="p-5 sm:p-6">
                                            <div className="flex items-center gap-3.5 mb-5">
                                                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-amber-50 to-amber-100/50 dark:from-slate-700 dark:to-slate-800 border border-amber-100/50 dark:border-slate-600/50 shadow-xs text-amber-600 dark:text-amber-400">
                                                    <Stamp className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                        {t(
                                                            'stampDuty.stampDetails',
                                                            'Stamp Details'
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {t(
                                                            'stampDuty.stampDetailsSubtitle',
                                                            'Stamp duty information and amounts'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                <InfoRow
                                                    icon={
                                                        <Calendar className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'stampDuty.stampDate',
                                                        'Stamp Date'
                                                    )}
                                                    value={
                                                        stampDuty.stampdutydate
                                                            ? new Date(
                                                                  stampDuty.stampdutydate
                                                              ).toLocaleDateString(
                                                                  'en-IN',
                                                                  {
                                                                      day: '2-digit',
                                                                      month: 'short',
                                                                      year: 'numeric',
                                                                  }
                                                              )
                                                            : null
                                                    }
                                                    border={false}
                                                />
                                                <InfoRow
                                                    icon={
                                                        <Banknote className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'stampDuty.currency',
                                                        'Currency'
                                                    )}
                                                    value={
                                                        stampDuty.currencycode
                                                    }
                                                    border={false}
                                                />
                                                <InfoRow
                                                    icon={
                                                        <IndianRupee className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'stampDuty.thresholdAmount',
                                                        'Threshold Amount'
                                                    )}
                                                    value={
                                                        stampDuty.thresholdamount
                                                            ? formatCurrency(
                                                                  stampDuty.thresholdamount
                                                              )
                                                            : null
                                                    }
                                                    border={false}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Validity Period Section */}
                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400-40 to-transparent pointer-events-none" />
                                        <div className="p-5 sm:p-6">
                                            <div className="flex items-center gap-3.5 mb-5">
                                                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100-50 dark:from-slate-700 dark:to-slate-800 border border-primary-100-50 dark:border-slate-600/50 shadow-xs text-primary-600 dark:text-primary-400">
                                                    <Calendar className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                        {t(
                                                            'stampDuty.validityPeriod',
                                                            'Validity Period'
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {t(
                                                            'stampDuty.validityPeriodSubtitle',
                                                            'When the stamp duty is valid'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <InfoRow
                                                    icon={
                                                        <Calendar className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'stampDuty.validFrom',
                                                        'Valid From'
                                                    )}
                                                    value={
                                                        stampDuty.validfrom
                                                            ? new Date(
                                                                  stampDuty.validfrom
                                                              ).toLocaleDateString(
                                                                  'en-IN',
                                                                  {
                                                                      day: '2-digit',
                                                                      month: 'short',
                                                                      year: 'numeric',
                                                                  }
                                                              )
                                                            : null
                                                    }
                                                    border={false}
                                                />
                                                <InfoRow
                                                    icon={
                                                        <Calendar className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'stampDuty.validTill',
                                                        'Valid Till'
                                                    )}
                                                    value={
                                                        stampDuty.validtill
                                                            ? new Date(
                                                                  stampDuty.validtill
                                                              ).toLocaleDateString(
                                                                  'en-IN',
                                                                  {
                                                                      day: '2-digit',
                                                                      month: 'short',
                                                                      year: 'numeric',
                                                                  }
                                                              )
                                                            : null
                                                    }
                                                    border={false}
                                                />
                                            </div>

                                            {/* Status indicator */}
                                            {status && (
                                                <div
                                                    className={`mt-4 p-3 rounded-lg flex items-center gap-2 ${
                                                        status === 'ACTIVE'
                                                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                                            : status ===
                                                                'EXPIRED'
                                                              ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                                              : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                                    }`}
                                                >
                                                    {status === 'ACTIVE' ? (
                                                        <CheckCircle2 className="w-4 h-4" />
                                                    ) : status === 'EXPIRED' ? (
                                                        <AlertTriangle className="w-4 h-4" />
                                                    ) : (
                                                        <Clock className="w-4 h-4" />
                                                    )}
                                                    <span className="text-sm font-medium">
                                                        {status === 'ACTIVE'
                                                            ? t(
                                                                  'stampDuty.validityActive',
                                                                  'This stamp duty is currently active'
                                                              )
                                                            : status ===
                                                                'EXPIRED'
                                                              ? t(
                                                                    'stampDuty.validityExpired',
                                                                    'This stamp duty has expired'
                                                                )
                                                              : t(
                                                                    'stampDuty.validityPending',
                                                                    'This stamp duty is not yet active'
                                                                )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Certificate Details Section */}
                                    {(stampDuty.metadata?.certificateno ||
                                        stampDuty.metadata?.defaceno) && (
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-cyan-50 to-cyan-100/50 dark:from-slate-700 dark:to-slate-800 border border-cyan-100/50 dark:border-slate-600/50 shadow-xs text-cyan-600 dark:text-cyan-400">
                                                        <FileCheck className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'stampDuty.certificateDetails',
                                                                'Certificate Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'stampDuty.certificateDetailsSubtitle',
                                                                'Certificate and deface numbers'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <InfoRow
                                                        icon={
                                                            <FileCheck className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'stampDuty.certificateNumber',
                                                            'Certificate Number'
                                                        )}
                                                        value={
                                                            stampDuty.metadata
                                                                ?.certificateno
                                                        }
                                                        border={false}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'stampDuty.defaceNumber',
                                                            'Deface Number'
                                                        )}
                                                        value={
                                                            stampDuty.metadata
                                                                ?.defaceno
                                                        }
                                                        border={false}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Statement Tab */}
                            {activeTab === 'statement' && (
                                <StatementTab
                                    statement={mappedStatement}
                                    accountNo={stampId || undefined}
                                    instrumentType="stampduty"
                                />
                            )}

                            {/* Accounting Tab */}
                            {activeTab === 'accounting' && (
                                <AccountingEntriesTab
                                    entries={stampDuty.accounting}
                                    accountsentryids={
                                        stampDuty.accountsentryids
                                    }
                                />
                            )}
                        </div>
                    </Card>
                </div>

                {/* Right Column - Summary Sidebar */}
                <div className="xl:col-span-1">
                    <div className="xl:sticky xl:top-24 space-y-4">
                        {/* Quick Summary Card */}
                        <Card className="overflow-hidden">
                            <div className="relative -m-5 mb-5 p-5 bg-linear-to-br from-primary-500-10 via-primary-500-5 to-transparent">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white shadow-lg shadow-primary-500-30">
                                        <Stamp className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                            {t(
                                                'stampDuty.quickSummary',
                                                'Quick Summary'
                                            )}
                                        </h3>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t(
                                                'stampDuty.atAGlance',
                                                'At a glance'
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {/* Status */}
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('common.status', 'Status')}
                                    </span>
                                    <StatusBadge status={status} />
                                </div>

                                {/* Transaction Type */}
                                {selectionCriteriaDisplay.length > 0 && (
                                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {t(
                                                'stampDuty.transactionType',
                                                'Transaction Type'
                                            )}
                                        </span>
                                        <div className="flex flex-wrap gap-1.5 justify-end">
                                            {selectionCriteriaDisplay.map(
                                                (item) => (
                                                    <span
                                                        key={item.code}
                                                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400"
                                                    >
                                                        {item.displayName}
                                                    </span>
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Stamp Date */}
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('stampDuty.stampDate', 'Stamp Date')}
                                    </span>
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {stampDuty.stampdutydate
                                            ? new Date(
                                                  stampDuty.stampdutydate
                                              ).toLocaleDateString('en-IN', {
                                                  day: '2-digit',
                                                  month: 'short',
                                                  year: 'numeric',
                                              })
                                            : '—'}
                                    </span>
                                </div>

                                {/* Validity Period */}
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('stampDuty.validity', 'Validity')}
                                    </span>
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {stampDuty.validfrom &&
                                        stampDuty.validtill
                                            ? `${new Date(stampDuty.validfrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })} - ${new Date(stampDuty.validtill).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}`
                                            : '—'}
                                    </span>
                                </div>

                                {/* Utilization */}
                                <div className="py-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {t(
                                                'stampDuty.utilization',
                                                'Utilization'
                                            )}
                                        </span>
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                            {utilizationPercent}%
                                        </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-linear-to-r from-primary-500 to-primary-600 transition-all duration-500"
                                            style={{
                                                width: `${utilizationPercent}%`,
                                            }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between mt-2 text-sm font-semibold">
                                        <span className="text-rose-600 dark:text-rose-400">
                                            {t(
                                                'stampDuty.utilized',
                                                'Utilized'
                                            )}
                                            :{' '}
                                            {formatCurrency(
                                                stampDuty.utilizedamount
                                            )}
                                        </span>
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            {t('stampDuty.balance', 'Bal')}:{' '}
                                            {formatCurrency(
                                                stampDuty.balanceamount
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default StampDutyDetail
