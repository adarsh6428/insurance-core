/**
 * Accounting Entry Detail Page
 * 2-Pane layout: Left (entries list) + Right (summary sidebar)
 */
import { logger } from '@/utils/logger'
import { useTranslation } from '@/context/LanguageContext'
import { useDecryptedParam } from '@/hooks/useSecureUrl'
import { useGoBack } from '@/hooks'

import {
    BookOpen,
    ArrowLeft,
    ArrowUpRight,
    ArrowDownLeft,
    Calendar,
    Building2,
    AlertCircle,
    Layers,
    RefreshCw,
    User,
    CheckCircle2,
    LayoutList,
    ArrowRightLeft,
    Tag,
} from 'lucide-react'
import React, { useState, useEffect, useCallback } from 'react'

import { PageLoader } from '@/components/ui'
import { Card } from '@/components/ui/Card'

// No tab types needed — COA is inline per entry row
import { formatCurrency } from '@/constants/currency'
import { ReferenceDetailsBlock } from '@/modules/banking/components'
import type { AccountingRuleMaster } from '@/types/accountingConfig.types'
import type { AccountingEntry } from '@/types/accounts.types'
import { ruleMasterService } from '@modules/banking/services/accountingConfigService'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { useMasterKeywords } from '@/hooks/queries/useMasterKeywords'
import { getAccountingInfoById } from '@modules/banking/services/accountsService'

// Grouped entries by acccode
interface AccCodeGroup {
    acccode: string
    rulename: string | null
    entries: AccountingEntry[]
    totalDebit: number
    totalCredit: number
}

export const AccountingDetail: React.FC = () => {
    const { t } = useTranslation()
    const { id: accountsentryid, isLoading: isDecrypting } =
        useDecryptedParam('id')
    const goBack = useGoBack('/banking/accounting')

    const [entry, setEntry] = useState<AccountingEntry | null>(null)
    const [relatedEntries, setRelatedEntries] = useState<AccountingEntry[]>([])
    const [ruleMasters, setRuleMasters] = useState<AccountingRuleMaster[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Resolve transaction code to name and transaction type to display name
    const { getTransactionLabel } = useTransactionNames(
        entry?.transactioncode ? [entry.transactioncode] : []
    )
    const { data: transactionTypeKeywords } = useMasterKeywords([
        'TRANSACTIONTYPE',
    ])
    const transactionTypeLabel = React.useMemo(() => {
        if (!entry?.transactiontypecode) return ''
        const options = transactionTypeKeywords?.['TRANSACTIONTYPE'] || []
        const match = options.find(
            (opt) => opt.value === entry.transactiontypecode
        )
        return match?.label || entry.transactiontypecode
    }, [entry?.transactiontypecode, transactionTypeKeywords])

    // Fetch entry data using GetAccountingInfo API and rule masters
    const fetchData = useCallback(async () => {
        if (!accountsentryid) return
        setLoading(true)
        setError(null)
        try {
            // Fetch accounting entries and rule masters in parallel
            const [entries, rules] = await Promise.all([
                getAccountingInfoById(String(accountsentryid)),
                ruleMasterService.getAll(),
            ])

            setRuleMasters(rules)

            if (entries.length > 0) {
                setEntry(entries[0])
                setRelatedEntries(entries)
            } else {
                setError(t('accounting.notFound', 'Accounting entry not found'))
            }
        } catch (err) {
            logger.error(
                'AccountingDetail',
                'Failed to fetch accounting entry:',
                err
            )
            setError(
                t('accounting.fetchError', 'Failed to load accounting entry')
            )
        } finally {
            setLoading(false)
        }
    }, [accountsentryid, t])

    useEffect(() => {
        if (isDecrypting || !accountsentryid) return
        fetchData()
    }, [accountsentryid, isDecrypting, fetchData])

    // Calculate totals
    const totals = relatedEntries.reduce(
        (acc, e) => ({
            debit:
                acc.debit +
                (e.accountingtransactiontype === 'DR' ? e.amount : 0),
            credit:
                acc.credit +
                (e.accountingtransactiontype === 'CR' ? e.amount : 0),
        }),
        { debit: 0, credit: 0 }
    )
    const isBalanced = Math.abs(totals.debit - totals.credit) < 0.01

    // Create acccode -> accrulename lookup map
    const ruleNameMap = React.useMemo(() => {
        const map = new Map<string, string>()
        ruleMasters.forEach((rule) => {
            if (rule.acccode && rule.accrulename) {
                map.set(rule.acccode, rule.accrulename)
            }
        })
        return map
    }, [ruleMasters])

    // Group entries by acccode
    const groupedByAccCode = React.useMemo((): AccCodeGroup[] => {
        const groupMap = new Map<string, AccountingEntry[]>()

        relatedEntries.forEach((entry) => {
            const key = entry.acccode || 'UNKNOWN'
            if (!groupMap.has(key)) {
                groupMap.set(key, [])
            }
            groupMap.get(key)!.push(entry)
        })

        const groups: AccCodeGroup[] = []
        groupMap.forEach((entries, acccode) => {
            const totalDebit = entries.reduce(
                (sum, e) =>
                    sum + (e.accountingtransactiontype === 'DR' ? e.amount : 0),
                0
            )
            const totalCredit = entries.reduce(
                (sum, e) =>
                    sum + (e.accountingtransactiontype === 'CR' ? e.amount : 0),
                0
            )
            // Get rulename from rulemaster lookup
            const rulename = ruleNameMap.get(acccode) || null

            groups.push({
                acccode,
                rulename,
                entries,
                totalDebit,
                totalCredit,
            })
        })

        return groups
    }, [relatedEntries, ruleNameMap])

    const ledgerDate = entry?.ledgerdate
        ? new Date(entry.ledgerdate).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : '-'

    // Loading state
    if (loading || isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Error state
    if (error || !entry) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className="w-10 h-10 rounded-xl flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('common.error', 'Error')}
                    </h1>
                </div>
                <div className="relative overflow-hidden rounded-2xl p-12 text-center bg-linear-to-br from-rose-50 via-white to-slate-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-rose-200/60 dark:border-rose-800/40">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-500/30">
                        <AlertCircle className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-rose-900 dark:text-rose-100 mb-2">
                        {error || t('accounting.notFound', 'Entry not found')}
                    </h3>
                    <button
                        onClick={goBack}
                        className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('accounting.goToList', 'Go to Accounting')}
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
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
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
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400-10 to-transparent rounded-full blur-2xl pointer-events-none" />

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
                                <BookOpen className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {entry.accountsentryid}
                                    </h1>
                                    {/* Balance indicator badge */}
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                                            isBalanced
                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                        }`}
                                    >
                                        {isBalanced ? (
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        ) : (
                                            <div className="w-2 h-2 rounded-full bg-amber-500" />
                                        )}
                                        {isBalanced
                                            ? t(
                                                  'accounting.balanced',
                                                  'Balanced'
                                              )
                                            : t(
                                                  'accounting.unbalanced',
                                                  'Unbalanced'
                                              )}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                        <Calendar className="w-4 h-4" />
                                        <span className="text-sm font-medium">
                                            {ledgerDate}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Layers className="w-4 h-4" />
                                        <span className="text-sm">
                                            {relatedEntries.length}{' '}
                                            {t('accounting.entries', 'entries')}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Building2 className="w-4 h-4" />
                                        <span className="text-sm">
                                            {entry.currencycode || 'INR'}
                                        </span>
                                    </div>
                                    {entry.transactioncode && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <ArrowRightLeft className="w-4 h-4" />
                                                <span className="text-sm">
                                                    {entry.transactioncode} -{' '}
                                                    {getTransactionLabel(
                                                        entry.transactioncode
                                                    )}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                    {entry.transactiontypecode && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <Tag className="w-4 h-4" />
                                                <span className="text-sm">
                                                    {transactionTypeLabel}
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
                                        {t('accounting.debit', 'Debit')}
                                    </p>
                                    <p className="text-lg font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                                        {formatCurrency(totals.debit)}
                                    </p>
                                </div>
                                <div className="w-px h-10 bg-slate-200 dark:bg-slate-700" />
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                        {t('accounting.credit', 'Credit')}
                                    </p>
                                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {formatCurrency(totals.credit)}
                                    </p>
                                </div>
                            </div>
                            {/* Actions */}
                            <button
                                onClick={fetchData}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
                            >
                                <RefreshCw className="w-4 h-4" />
                                {t('common.refresh', 'Refresh')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid - Two Column Layout */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    {/* Ledger Entries Card */}
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-center gap-2">
                                <BookOpen className="w-4 h-4 text-primary-500" />
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {t(
                                        'accounting.ledgerEntries',
                                        'Ledger Entries'
                                    )}
                                </h3>
                                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400">
                                    {relatedEntries.length}
                                </span>
                            </div>
                        </div>

                        <div className="p-5 animate-fade-in">
                            <div className="space-y-6">
                                {groupedByAccCode.map((group) => (
                                    <div
                                        key={group.acccode}
                                        className="space-y-3"
                                    >
                                        {/* AccCode Group Header */}
                                        <div className="flex items-center justify-between px-1">
                                            <div className="flex items-center gap-3">
                                                <span className="px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-sm font-semibold">
                                                    {group.acccode}
                                                </span>
                                                {group.rulename && (
                                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                                        {group.rulename}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-4 text-sm">
                                                {group.totalDebit > 0 && (
                                                    <span className="text-rose-600 dark:text-rose-400 font-medium tabular-nums">
                                                        DR:{' '}
                                                        {formatCurrency(
                                                            group.totalDebit
                                                        )}
                                                    </span>
                                                )}
                                                {group.totalCredit > 0 && (
                                                    <span className="text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                                                        CR:{' '}
                                                        {formatCurrency(
                                                            group.totalCredit
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Entries in Group */}
                                        <div className="space-y-2">
                                            {group.entries.map((e, idx) => {
                                                const isDebit =
                                                    e.accountingtransactiontype ===
                                                    'DR'
                                                const entryKey = `${e.ledgercode}-${idx}`
                                                const coa = e.coainfo
                                                const coaComponents =
                                                    coa?.componentvalues &&
                                                    Object.keys(
                                                        coa.componentvalues
                                                    ).length > 0
                                                        ? coa.componentvalues
                                                        : null

                                                return (
                                                    <div
                                                        key={entryKey}
                                                        className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-4 min-w-0">
                                                            {/* DR/CR Badge */}
                                                            <div
                                                                className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                                                                    isDebit
                                                                        ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400'
                                                                        : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                                }`}
                                                            >
                                                                {isDebit ? (
                                                                    <ArrowUpRight className="w-4 h-4" />
                                                                ) : (
                                                                    <ArrowDownLeft className="w-4 h-4" />
                                                                )}
                                                            </div>

                                                            {/* Ledger Info + COA inline */}
                                                            <div className="min-w-0">
                                                                <p className="font-medium text-slate-800 dark:text-slate-100">
                                                                    {
                                                                        e.ledgername
                                                                    }
                                                                </p>
                                                                <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                    <span className="text-xs">
                                                                        {
                                                                            e.ledgercode
                                                                        }
                                                                    </span>
                                                                    {e.ledgerdate && (
                                                                        <>
                                                                            <span className="text-slate-300 dark:text-slate-600">
                                                                                •
                                                                            </span>
                                                                            <span className="inline-flex items-center gap-1">
                                                                                <Calendar className="w-3 h-3" />
                                                                                {new Date(
                                                                                    e.ledgerdate
                                                                                ).toLocaleDateString(
                                                                                    'en-IN',
                                                                                    {
                                                                                        day: '2-digit',
                                                                                        month: 'short',
                                                                                        year: 'numeric',
                                                                                    }
                                                                                )}
                                                                            </span>
                                                                        </>
                                                                    )}
                                                                </div>
                                                                {/* COA — subtle third line */}
                                                                {(coa?.groupedcoa ||
                                                                    coa?.coagroupcode ||
                                                                    coaComponents) && (
                                                                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                                        {coa?.groupedcoa && (
                                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-900/20 text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400">
                                                                                <LayoutList className="w-3 h-3" />
                                                                                {
                                                                                    coa.groupedcoa
                                                                                }
                                                                            </span>
                                                                        )}
                                                                        {coa?.coagroupcode && (
                                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700/50 text-[10px] font-mono font-medium text-slate-500 dark:text-slate-400">
                                                                                {
                                                                                    coa.coagroupcode
                                                                                }
                                                                            </span>
                                                                        )}
                                                                        {coaComponents &&
                                                                            Object.entries(
                                                                                coaComponents
                                                                            ).map(
                                                                                ([
                                                                                    key,
                                                                                    val,
                                                                                ]) => (
                                                                                    <span
                                                                                        key={
                                                                                            key
                                                                                        }
                                                                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-primary-50 dark:bg-primary-900/20 text-[10px]"
                                                                                    >
                                                                                        <span className="text-slate-400 dark:text-slate-500">
                                                                                            {
                                                                                                key
                                                                                            }

                                                                                            :
                                                                                        </span>
                                                                                        <span className="font-medium text-primary-600 dark:text-primary-400">
                                                                                            {String(
                                                                                                val
                                                                                            )}
                                                                                        </span>
                                                                                    </span>
                                                                                )
                                                                            )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Amount */}
                                                        <div className="text-right shrink-0">
                                                            <p
                                                                className={`text-lg font-semibold tabular-nums ${
                                                                    isDebit
                                                                        ? 'text-rose-700 dark:text-rose-300'
                                                                        : 'text-emerald-700 dark:text-emerald-300'
                                                                }`}
                                                            >
                                                                {
                                                                    e.accountingtransactiontype
                                                                }{' '}
                                                                {formatCurrency(
                                                                    e.amount
                                                                )}
                                                            </p>
                                                            <p className="text-xs text-slate-500 dark:text-slate-400 uppercase">
                                                                {e.currencycode}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Card>

                    {/* Audit Info Card */}
                    {entry.auditdetails && (
                        <Card padding="md" variant="default">
                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
                                {entry.auditdetails.addedby && (
                                    <div className="flex items-center gap-2">
                                        <User className="w-4 h-4" />
                                        <span>
                                            {t(
                                                'common.createdBy',
                                                'Created by'
                                            )}
                                            : {entry.auditdetails.addedby}
                                        </span>
                                    </div>
                                )}
                                {entry.auditdetails.addeddate && (
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        <span>
                                            {new Date(
                                                entry.auditdetails.addeddate
                                            ).toLocaleString('en-IN')}
                                        </span>
                                    </div>
                                )}
                                {entry.auditdetails.updatedby && (
                                    <div className="flex items-center gap-2">
                                        <User className="w-4 h-4" />
                                        <span>
                                            {t(
                                                'common.updatedBy',
                                                'Updated by'
                                            )}
                                            : {entry.auditdetails.updatedby}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}
                </div>

                {/* Sidebar - Right Column - Sticky */}
                <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
                    {/* Financial Summary Card */}
                    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                        <div className="absolute -top-16 -right-16 w-32 h-32 bg-linear-to-br from-primary-400-10 to-transparent rounded-full blur-xl pointer-events-none" />
                        <div className="relative p-5">
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 border border-primary-200 dark:border-slate-600">
                                    <Layers className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                    {t('accounting.totals', 'Totals')}
                                </h3>
                            </div>

                            {/* Debit Total */}
                            <div className="mb-3 p-3 rounded-xl bg-linear-to-br from-rose-50 to-rose-100/50 dark:from-rose-900/20 dark:to-slate-800 border border-rose-100 dark:border-rose-800/30">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <ArrowUpRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                                        <span className="text-sm font-medium text-rose-700 dark:text-rose-300">
                                            {t(
                                                'accounting.totalDebit',
                                                'Total Debit'
                                            )}
                                        </span>
                                    </div>
                                    <span className="text-lg font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                                        {formatCurrency(totals.debit)}
                                    </span>
                                </div>
                            </div>

                            {/* Credit Total */}
                            <div className="mb-4 p-3 rounded-xl bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-900/20 dark:to-slate-800 border border-emerald-100 dark:border-emerald-800/30">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                        <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                            {t(
                                                'accounting.totalCredit',
                                                'Total Credit'
                                            )}
                                        </span>
                                    </div>
                                    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                        {formatCurrency(totals.credit)}
                                    </span>
                                </div>
                            </div>

                            {/* Balance Status */}
                            <div className="pt-4 border-t border-slate-200/60 dark:border-slate-700/60">
                                <div
                                    className={`flex items-center justify-between p-3 rounded-xl ${
                                        isBalanced
                                            ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30'
                                            : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30'
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        {isBalanced ? (
                                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                        ) : (
                                            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                        )}
                                        <span
                                            className={`text-sm font-semibold ${
                                                isBalanced
                                                    ? 'text-emerald-700 dark:text-emerald-300'
                                                    : 'text-amber-700 dark:text-amber-300'
                                            }`}
                                        >
                                            {isBalanced
                                                ? t(
                                                      'accounting.balanced',
                                                      'Balanced'
                                                  )
                                                : t(
                                                      'accounting.unbalanced',
                                                      'Unbalanced'
                                                  )}
                                        </span>
                                    </div>
                                    {!isBalanced && (
                                        <span className="text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                            {formatCurrency(
                                                Math.abs(
                                                    totals.debit - totals.credit
                                                )
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Reference Details Card */}
                    <ReferenceDetailsBlock
                        referenceData={entry.referencedetails}
                        variant="card"
                    />
                </div>
            </div>
        </div>
    )
}

export default AccountingDetail
