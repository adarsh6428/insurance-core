/**
 * Reinsurers Tab - Participants table with share %, broker, bank accounts
 */
import type { Treaty, TreatyReinsurer } from '@/types/reinsurance'
import {
    Building,
    ChevronDown,
    ChevronRight,
    CreditCard,
    Percent,
    Star,
    User,
    Users,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { formatTreatyDate } from '../../../utils'

interface ReinsurersTabProps {
    treaty: Treaty
}

interface ReinsurerRowProps {
    reinsurer: TreatyReinsurer
    isLeader: boolean
}

function ReinsurerRow({ reinsurer, isLeader }: ReinsurerRowProps) {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const hasBankAccounts =
        reinsurer.bankAccounts && reinsurer.bankAccounts.length > 0

    return (
        <>
            <tr
                className={`border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                    isLeader ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                }`}
            >
                {/* Expand button */}
                <td className="py-3 px-4 w-10">
                    {hasBankAccounts && (
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                        >
                            {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                            ) : (
                                <ChevronRight className="w-4 h-4 text-slate-500" />
                            )}
                        </button>
                    )}
                </td>

                {/* Reinsurer */}
                <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                        {isLeader && (
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                        )}
                        <div>
                            <div className="font-medium text-slate-800 dark:text-slate-100">
                                {reinsurer.reinsurerName}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                {reinsurer.reinsurerCode}
                            </div>
                        </div>
                    </div>
                </td>

                {/* Share */}
                <td className="py-3 px-4 text-right">
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-sm font-medium rounded-lg">
                        <Percent className="w-3 h-3" />
                        {reinsurer.sharePercentage}%
                    </span>
                </td>

                {/* Broker */}
                <td className="py-3 px-4">
                    {reinsurer.brokerName ? (
                        <div>
                            <div className="text-sm text-slate-700 dark:text-slate-300">
                                {reinsurer.brokerName}
                            </div>
                            {reinsurer.brokeragePercentage && (
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {reinsurer.brokeragePercentage}%{' '}
                                    {t(
                                        'reinsurance.pages.treaties.brokerage',
                                        'brokerage'
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <span className="text-slate-400 dark:text-slate-500">
                            —
                        </span>
                    )}
                </td>

                {/* Effective From */}
                <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {formatTreatyDate(reinsurer.effectiveFrom)}
                </td>

                {/* Effective To */}
                <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {reinsurer.effectiveTo
                        ? formatTreatyDate(reinsurer.effectiveTo)
                        : '—'}
                </td>

                {/* Role Badge */}
                <td className="py-3 px-4">
                    {isLeader && (
                        <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                            {t('reinsurance.pages.treaties.leader', 'Leader')}
                        </span>
                    )}
                </td>
            </tr>

            {/* Bank Accounts Expansion */}
            {isExpanded && hasBankAccounts && (
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <td colSpan={7} className="py-3 px-4 pl-14">
                        <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5" />
                            {t(
                                'reinsurance.pages.treaties.bankAccounts',
                                'Bank Accounts'
                            )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {reinsurer.bankAccounts.map((account, idx) => (
                                <div
                                    key={idx}
                                    className="bg-white dark:bg-slate-700 rounded-lg p-3 border border-slate-200 dark:border-slate-600"
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <Building className="w-4 h-4 text-slate-400" />
                                        <span className="font-medium text-slate-800 dark:text-slate-100 text-sm">
                                            {account.bankName}
                                        </span>
                                    </div>
                                    <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                        <div>
                                            <span className="text-slate-400 dark:text-slate-500">
                                                {t(
                                                    'reinsurance.pages.treaties.accountNo',
                                                    'Account'
                                                )}
                                                :
                                            </span>{' '}
                                            <span className="font-mono">
                                                {account.accountNumber}
                                            </span>
                                        </div>
                                        {account.ifscCode && (
                                            <div>
                                                <span className="text-slate-400 dark:text-slate-500">
                                                    IFSC:
                                                </span>{' '}
                                                <span className="font-mono">
                                                    {account.ifscCode}
                                                </span>
                                            </div>
                                        )}
                                        {account.swiftCode && (
                                            <div>
                                                <span className="text-slate-400 dark:text-slate-500">
                                                    SWIFT:
                                                </span>{' '}
                                                <span className="font-mono">
                                                    {account.swiftCode}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </td>
                </tr>
            )}
        </>
    )
}

export function ReinsurersTab({ treaty }: ReinsurersTabProps) {
    const { t } = useTranslation()

    const totalShare = treaty.reinsurers.reduce(
        (sum, r) => sum + r.sharePercentage,
        0
    )

    if (treaty.reinsurers.length === 0) {
        return (
            <div className="animate-fade-in">
                <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 p-8 text-center">
                    <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t(
                            'reinsurance.pages.treaties.noReinsurers',
                            'No Reinsurers'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.treaties.noReinsurersDesc',
                            'No reinsurers have been added to this treaty yet.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {/* Top gradient accent line */}
                <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />

                {/* Header */}
                <div className="p-5 sm:p-6 border-b border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-slate-700 dark:to-slate-800 border border-emerald-100/50 dark:border-slate-600/50 shadow-xs text-emerald-600 dark:text-emerald-400">
                                <Users className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                                    {t(
                                        'reinsurance.pages.treaties.reinsurers',
                                        'Reinsurers'
                                    )}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                    {treaty.reinsurers.length}{' '}
                                    {t(
                                        'reinsurance.pages.treaties.participants',
                                        'participant(s)'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Total Share */}
                        <div className="text-right">
                            <div className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                {t(
                                    'reinsurance.pages.treaties.totalShare',
                                    'Total Share'
                                )}
                            </div>
                            <div
                                className={`text-xl font-bold tabular-nums ${
                                    totalShare === 100
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-amber-600 dark:text-amber-400'
                                }`}
                            >
                                {totalShare}%
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                                <th className="w-10"></th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                    <div className="flex items-center gap-1.5">
                                        <User className="w-3.5 h-3.5" />
                                        {t(
                                            'reinsurance.pages.treaties.reinsurer',
                                            'Reinsurer'
                                        )}
                                    </div>
                                </th>
                                <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                    {t(
                                        'reinsurance.pages.treaties.share',
                                        'Share'
                                    )}
                                </th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                    {t(
                                        'reinsurance.pages.treaties.broker',
                                        'Broker'
                                    )}
                                </th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                    {t(
                                        'reinsurance.pages.treaties.from',
                                        'From'
                                    )}
                                </th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                    {t('reinsurance.pages.treaties.to', 'To')}
                                </th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                    {t(
                                        'reinsurance.pages.treaties.role',
                                        'Role'
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {treaty.reinsurers.map((reinsurer) => (
                                <ReinsurerRow
                                    key={reinsurer.id}
                                    reinsurer={reinsurer}
                                    isLeader={reinsurer.isLeader}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
