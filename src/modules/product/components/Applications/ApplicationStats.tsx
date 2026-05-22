import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { FileText, TrendingUp, CheckCircle, Clock } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { formatCurrencyShort } from '@/constants/currency'
import type { ApplicationItem } from '@/services/applicationService'

interface ApplicationStatsProps {
    applications: ApplicationItem[]
}

interface StatCardProps {
    value: string | number
    label: string
    icon: React.ReactNode
    colorScheme: 'primary' | 'secondary' | 'success' | 'info'
    delay?: number
}

const colorSchemes = {
    primary: {
        icon: 'bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400',
        value: 'text-primary-700 dark:text-primary-300',
        border: 'border-primary-100 dark:border-primary-800-50',
    },
    secondary: {
        icon: 'bg-secondary-100 dark:bg-secondary-900 text-secondary-600 dark:text-secondary-400',
        value: 'text-secondary-700 dark:text-secondary-300',
        border: 'border-secondary-100 dark:border-secondary-800-50',
    },
    success: {
        icon: 'bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-400',
        value: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-100 dark:border-emerald-800/50',
    },
    info: {
        icon: 'bg-sky-100 dark:bg-sky-900 text-sky-600 dark:text-sky-400',
        value: 'text-sky-700 dark:text-sky-300',
        border: 'border-sky-100 dark:border-sky-800/50',
    },
}

const StatCard: React.FC<StatCardProps> = ({
    value,
    label,
    icon,
    colorScheme,
    delay = 0,
}) => {
    const colors = colorSchemes[colorScheme]
    const delayClass =
        delay === 0
            ? ''
            : delay <= 50
              ? 'animate-delay-1'
              : delay <= 100
                ? 'animate-delay-2'
                : 'animate-delay-3'

    return (
        <Card
            className={clsx(
                'relative overflow-hidden group',
                'border-l-4',
                colors.border,
                'animate-fade-in',
                delayClass,
                'hover:shadow-lg dark:hover:shadow-black/20',
                'transition-all duration-300'
            )}
        >
            {/* Subtle gradient overlay on hover */}
            <div
                className={clsx(
                    'absolute inset-0 opacity-0 group-hover:opacity-100',
                    'bg-linear-to-br from-white/50 to-transparent dark:from-white/5',
                    'transition-opacity duration-300'
                )}
            />

            <div className="relative flex items-center gap-4 p-4">
                {/* Icon container */}
                <div
                    className={clsx(
                        'shrink-0 flex items-center justify-center',
                        'w-12 h-12 rounded-xl',
                        colors.icon,
                        'shadow-xs',
                        'transition-transform duration-300 group-hover:scale-110'
                    )}
                >
                    {icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <p
                        className={clsx(
                            'text-2xl font-bold tracking-tight',
                            colors.value,
                            'transition-colors duration-200'
                        )}
                    >
                        {value}
                    </p>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
                        {label}
                    </p>
                </div>
            </div>
        </Card>
    )
}

export const ApplicationStats: React.FC<ApplicationStatsProps> = React.memo(
    ({ applications }) => {
        const { t } = useTranslation()

        // Memoize calculations
        const stats = useMemo(() => {
            // Helper to get UI status from API data
            const getStatus = (app: ApplicationItem) => {
                const status = app.journeystatus || app.status
                if (status === 'PEND') return 'pending_documents'
                if (status === 'APPR') return 'approved'
                if (status === 'ISSU') return 'issued'
                if (status === 'DRAFT' || status === 'draft') return 'draft'
                if (status === 'REJT') return 'rejected'
                return status?.toLowerCase() || 'draft'
            }

            // Calculate total premium with validation
            const totalPremium = applications.reduce((sum, a) => {
                const rawValue = a.premium || a.totalpremium || 0
                let value =
                    typeof rawValue === 'string'
                        ? parseFloat(rawValue) || 0
                        : rawValue
                if (
                    !Number.isFinite(value) ||
                    value < 0 ||
                    value > 1000000000
                ) {
                    value = 0
                }
                return sum + value
            }, 0)

            const issued = applications.filter(
                (a) => getStatus(a) === 'issued'
            ).length
            const pending = applications.filter((a) =>
                [
                    'pending_documents',
                    'pending_payment',
                    'referred_to_uw',
                ].includes(getStatus(a))
            ).length

            return { totalPremium, issued, pending }
        }, [applications])

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    value={applications.length}
                    label={t('dashboard.totalApplications')}
                    icon={<FileText className="w-6 h-6" />}
                    colorScheme="primary"
                    delay={0}
                />
                <StatCard
                    value={formatCurrencyShort(stats.totalPremium)}
                    label={t('dashboard.totalPremium')}
                    icon={<TrendingUp className="w-6 h-6" />}
                    colorScheme="success"
                    delay={50}
                />
                <StatCard
                    value={stats.issued}
                    label={t('dashboard.issuedPolicies')}
                    icon={<CheckCircle className="w-6 h-6" />}
                    colorScheme="info"
                    delay={100}
                />
                <StatCard
                    value={stats.pending}
                    label={t('dashboard.pendingAction')}
                    icon={<Clock className="w-6 h-6" />}
                    colorScheme="secondary"
                    delay={150}
                />
            </div>
        )
    }
)

ApplicationStats.displayName = 'ApplicationStats'
