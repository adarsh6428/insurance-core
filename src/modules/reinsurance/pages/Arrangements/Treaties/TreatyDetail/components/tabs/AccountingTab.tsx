/**
 * Accounting Tab - Accounting system, basis, reserves
 */
import type { Treaty } from '@/types/reinsurance'
import { Calculator, FileSpreadsheet, Percent, Settings } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface AccountingTabProps {
    treaty: Treaty
}

interface SectionCardProps {
    icon: React.ReactNode
    title: string
    subtitle?: string
    accentColor: 'primary' | 'secondary' | 'emerald' | 'amber'
    children: React.ReactNode
}

function SectionCard({
    icon,
    title,
    subtitle,
    accentColor,
    children,
}: SectionCardProps) {
    const accentColors = {
        primary: {
            line: 'via-blue-400/40',
            iconBg: 'from-blue-50 to-blue-100/50 dark:from-slate-700 dark:to-slate-800 border-blue-100/50 dark:border-slate-600/50',
            iconText: 'text-blue-600 dark:text-blue-400',
        },
        secondary: {
            line: 'via-purple-400/40',
            iconBg: 'from-purple-50 to-purple-100/50 dark:from-slate-700 dark:to-slate-800 border-purple-100/50 dark:border-slate-600/50',
            iconText: 'text-purple-600 dark:text-purple-400',
        },
        emerald: {
            line: 'via-emerald-400/40',
            iconBg: 'from-emerald-50 to-emerald-100/50 dark:from-slate-700 dark:to-slate-800 border-emerald-100/50 dark:border-slate-600/50',
            iconText: 'text-emerald-600 dark:text-emerald-400',
        },
        amber: {
            line: 'via-amber-400/40',
            iconBg: 'from-amber-50 to-amber-100/50 dark:from-slate-700 dark:to-slate-800 border-amber-100/50 dark:border-slate-600/50',
            iconText: 'text-amber-600 dark:text-amber-400',
        },
    }

    const colors = accentColors[accentColor]

    return (
        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            <div
                className={`absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent ${colors.line} to-transparent pointer-events-none`}
            />

            <div className="p-5 sm:p-6">
                <div className="flex items-center gap-3.5 mb-5">
                    <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br ${colors.iconBg} border shadow-xs ${colors.iconText}`}
                    >
                        {icon}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                            {title}
                        </h3>
                        {subtitle && (
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
                {children}
            </div>
        </div>
    )
}

interface FieldProps {
    icon?: React.ReactNode
    label: string
    value: React.ReactNode
}

function Field({ icon, label, value }: FieldProps) {
    return (
        <div className="group">
            <div className="flex items-center gap-2 mb-1.5">
                {icon && (
                    <span className="text-slate-400 dark:text-slate-500 group-hover:text-blue-500 transition-colors">
                        {icon}
                    </span>
                )}
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {label}
                </span>
            </div>
            <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                {value || '—'}
            </div>
        </div>
    )
}

function formatLabel(value: string | undefined): string {
    if (!value) return '—'
    return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function AccountingTab({ treaty }: AccountingTabProps) {
    const { t } = useTranslation()
    const { accountingInfo } = treaty

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Accounting System */}
            <SectionCard
                icon={<Settings className="w-5 h-5" />}
                title={t(
                    'reinsurance.pages.treaties.accountingSystem',
                    'Accounting System'
                )}
                subtitle={t(
                    'reinsurance.pages.treaties.accountingSystemSubtitle',
                    'System and basis configuration'
                )}
                accentColor="primary"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    <Field
                        icon={<FileSpreadsheet className="w-4 h-4" />}
                        label={t(
                            'reinsurance.pages.treaties.accountingSystem',
                            'System'
                        )}
                        value={formatLabel(accountingInfo.accountingSystem)}
                    />
                    <Field
                        icon={<Calculator className="w-4 h-4" />}
                        label={t(
                            'reinsurance.pages.treaties.accountingBasis',
                            'Basis'
                        )}
                        value={formatLabel(accountingInfo.accountingBasis)}
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.accountingPeriod',
                            'Period Type'
                        )}
                        value={formatLabel(accountingInfo.accountingPeriodType)}
                    />
                </div>
            </SectionCard>

            {/* Reserve Percentages */}
            <SectionCard
                icon={<Percent className="w-5 h-5" />}
                title={t(
                    'reinsurance.pages.treaties.reservePercentages',
                    'Reserve Percentages'
                )}
                subtitle={t(
                    'reinsurance.pages.treaties.reservePercentagesSubtitle',
                    'Reserve allocation percentages'
                )}
                accentColor="emerald"
            >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {/* UPR */}
                    <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-blue-50 to-blue-100/50 dark:from-slate-700 dark:to-slate-800 p-4 border border-blue-100/50 dark:border-slate-600/50">
                        <div className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
                            {t(
                                'reinsurance.pages.treaties.uprReserve',
                                'UPR Reserve'
                            )}
                        </div>
                        <div className="text-2xl font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                            {accountingInfo.unearnedPremiumReservePercentage}%
                        </div>
                        <div className="text-xs text-blue-600/70 dark:text-blue-400/70 mt-1">
                            {t(
                                'reinsurance.pages.treaties.unearnedPremium',
                                'Unearned Premium'
                            )}
                        </div>
                    </div>

                    {/* OLR */}
                    <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-amber-50 to-amber-100/50 dark:from-slate-700 dark:to-slate-800 p-4 border border-amber-100/50 dark:border-slate-600/50">
                        <div className="text-xs font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
                            {t(
                                'reinsurance.pages.treaties.olrReserve',
                                'OLR Reserve'
                            )}
                        </div>
                        <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                            {accountingInfo.outstandingLossReservePercentage}%
                        </div>
                        <div className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-1">
                            {t(
                                'reinsurance.pages.treaties.outstandingLoss',
                                'Outstanding Loss'
                            )}
                        </div>
                    </div>

                    {/* IBNR */}
                    <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-purple-50 to-purple-100/50 dark:from-slate-700 dark:to-slate-800 p-4 border border-purple-100/50 dark:border-slate-600/50">
                        <div className="text-xs font-medium uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-1">
                            {t(
                                'reinsurance.pages.treaties.ibnrReserve',
                                'IBNR Reserve'
                            )}
                        </div>
                        <div className="text-2xl font-bold text-purple-700 dark:text-purple-300 tabular-nums">
                            {accountingInfo.ibnrReservePercentage}%
                        </div>
                        <div className="text-xs text-purple-600/70 dark:text-purple-400/70 mt-1">
                            {t(
                                'reinsurance.pages.treaties.incurredButNotReported',
                                'Incurred But Not Reported'
                            )}
                        </div>
                    </div>
                </div>
            </SectionCard>
        </div>
    )
}
