/**
 * Reinsurance Dashboard
 * Main dashboard with KPIs, charts, and quick actions
 */
import { useState } from 'react'
import {
    Shield,
    AlertTriangle,
    IndianRupee,
    Building2,
    FileText,
    Calendar,
    Clock,
    ArrowUpRight,
    ArrowDownRight,
    BarChart3,
    Wallet,
    PieChart,
    RefreshCcw,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { PageHeader } from '@/components/ui/PageHeader'

const formatCurrency = (value: number): string => {
    if (value >= 10000000) {
        return `₹${(value / 10000000).toFixed(2)} Cr`
    }
    if (value >= 100000) {
        return `₹${(value / 100000).toFixed(2)} L`
    }
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value)
}

type TimeRange = 'mtd' | 'qtd' | 'ytd'

interface KpiCard {
    title: string
    value: string | number
    change?: number
    changeLabel?: string
    icon: React.ComponentType<{ className?: string }>
    color: string
}

interface TreatyActivity {
    id: string
    treatyName: string
    action: string
    timestamp: string
    user: string
    status: 'success' | 'pending' | 'warning'
}

interface PendingTask {
    id: string
    title: string
    type: 'settlement' | 'claim' | 'bordereau' | 'report'
    dueDate: string
    priority: 'high' | 'medium' | 'low'
    count?: number
}

// Mock data
const kpis: KpiCard[] = [
    {
        title: 'Total Premium Ceded',
        value: formatCurrency(2240000000),
        change: 12.5,
        changeLabel: 'vs last year',
        icon: IndianRupee,
        color: 'blue',
    },
    {
        title: 'Claims Recovered',
        value: formatCurrency(1104810000),
        change: 8.2,
        changeLabel: 'vs last year',
        icon: Wallet,
        color: 'emerald',
    },
    {
        title: 'Net Retention',
        value: formatCurrency(4060000000),
        change: -2.1,
        changeLabel: 'vs last year',
        icon: Shield,
        color: 'violet',
    },
    {
        title: 'Active Treaties',
        value: 24,
        change: 4,
        changeLabel: 'new this year',
        icon: FileText,
        color: 'amber',
    },
]

const recentActivity: TreatyActivity[] = [
    {
        id: '1',
        treatyName: 'Fire QS 2024',
        action: 'Premium bordereau submitted',
        timestamp: '2 hours ago',
        user: 'Rahul S.',
        status: 'success',
    },
    {
        id: '2',
        treatyName: 'Marine Surplus 2024',
        action: 'Settlement created',
        timestamp: '4 hours ago',
        user: 'Priya P.',
        status: 'success',
    },
    {
        id: '3',
        treatyName: 'Engineering QS 2024',
        action: 'SOA disputed',
        timestamp: '6 hours ago',
        user: 'Amit K.',
        status: 'warning',
    },
    {
        id: '4',
        treatyName: 'Fire Cat XOL 2024',
        action: 'Claim recovery pending',
        timestamp: '1 day ago',
        user: 'System',
        status: 'pending',
    },
    {
        id: '5',
        treatyName: 'Motor Fac Obligatory',
        action: 'Treaty renewed',
        timestamp: '2 days ago',
        user: 'Vikram M.',
        status: 'success',
    },
]

const pendingTasks: PendingTask[] = [
    {
        id: '1',
        title: 'Premium Settlements Due',
        type: 'settlement',
        dueDate: '2024-10-15',
        priority: 'high',
        count: 3,
    },
    {
        id: '2',
        title: 'Claim Recovery Pending',
        type: 'claim',
        dueDate: '2024-10-12',
        priority: 'high',
        count: 5,
    },
    {
        id: '3',
        title: 'Monthly Bordereau Generation',
        type: 'bordereau',
        dueDate: '2024-10-10',
        priority: 'medium',
        count: 8,
    },
    {
        id: '4',
        title: 'IRDA Reports Due',
        type: 'report',
        dueDate: '2024-10-20',
        priority: 'medium',
        count: 2,
    },
]

const cessionBreakdown = [
    { name: 'Quota Share', value: 45, color: 'bg-blue-500' },
    { name: 'Surplus', value: 28, color: 'bg-violet-500' },
    { name: 'Facultative', value: 15, color: 'bg-amber-500' },
    { name: 'XOL', value: 12, color: 'bg-emerald-500' },
]

const lossRatioTrend = [
    { period: 'Q1', value: 48.5 },
    { period: 'Q2', value: 52.3 },
    { period: 'Q3', value: 45.8 },
    { period: 'Q4 YTD', value: 51.2 },
]

export function ReinsuranceDashboard() {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [timeRange, setTimeRange] = useState<TimeRange>('ytd')

    const getColorClasses = (color: string) => {
        const colors: Record<
            string,
            { bg: string; text: string; icon: string; border: string }
        > = {
            blue: {
                bg: 'bg-blue-50 dark:bg-blue-900/20',
                text: 'text-blue-700 dark:text-blue-300',
                icon: 'text-blue-600 dark:text-blue-400',
                border: 'border-blue-200 dark:border-blue-800',
            },
            emerald: {
                bg: 'bg-emerald-50 dark:bg-emerald-900/20',
                text: 'text-emerald-700 dark:text-emerald-300',
                icon: 'text-emerald-600 dark:text-emerald-400',
                border: 'border-emerald-200 dark:border-emerald-800',
            },
            violet: {
                bg: 'bg-violet-50 dark:bg-violet-900/20',
                text: 'text-violet-700 dark:text-violet-300',
                icon: 'text-violet-600 dark:text-violet-400',
                border: 'border-violet-200 dark:border-violet-800',
            },
            amber: {
                bg: 'bg-amber-50 dark:bg-amber-900/20',
                text: 'text-amber-700 dark:text-amber-300',
                icon: 'text-amber-600 dark:text-amber-400',
                border: 'border-amber-200 dark:border-amber-800',
            },
        }
        return colors[color] || colors.blue
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'success':
                return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
            case 'pending':
                return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
            case 'warning':
                return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
            default:
                return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'high':
                return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
            case 'medium':
                return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
            case 'low':
                return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
            default:
                return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
        }
    }

    return (
        <div className="space-y-6">
            {/* Header with geometric design */}
            <PageHeader
                title={t(
                    'reinsurance.dashboard.title',
                    'Reinsurance Dashboard'
                )}
                subtitle={t(
                    'reinsurance.dashboard.subtitle',
                    'Overview of reinsurance operations and performance'
                )}
                label={t(
                    'reinsurance.dashboard.label',
                    'Treaty management & analytics'
                )}
                icon={Shield}
                gradient="violet"
                actions={
                    <div className="flex items-center gap-3">
                        <div className="flex rounded-lg bg-white/10 backdrop-blur-xs p-1">
                            {(['mtd', 'qtd', 'ytd'] as TimeRange[]).map(
                                (range) => (
                                    <button
                                        key={range}
                                        onClick={() => setTimeRange(range)}
                                        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                                            timeRange === range
                                                ? 'bg-white/20 text-white shadow-xs'
                                                : 'text-white/70 hover:text-white'
                                        }`}
                                    >
                                        {t(
                                            `reinsurance.dashboard.timeRange.${range}`,
                                            range.toUpperCase()
                                        )}
                                    </button>
                                )
                            )}
                        </div>
                        <button className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                            <RefreshCcw className="w-5 h-5" />
                        </button>
                    </div>
                }
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpis.map((kpi, idx) => {
                    const colors = getColorClasses(kpi.color)
                    const Icon = kpi.icon
                    return (
                        <div
                            key={idx}
                            className={`${colors.bg} rounded-xl p-5 border ${colors.border} transition-transform hover:scale-[1.02]`}
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className={`p-2 rounded-lg ${colors.bg}`}>
                                    <Icon
                                        className={`w-5 h-5 ${colors.icon}`}
                                    />
                                </div>
                                {kpi.change !== undefined && (
                                    <div
                                        className={`flex items-center gap-1 text-sm ${
                                            kpi.change >= 0
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-red-600 dark:text-red-400'
                                        }`}
                                    >
                                        {kpi.change >= 0 ? (
                                            <ArrowUpRight className="w-4 h-4" />
                                        ) : (
                                            <ArrowDownRight className="w-4 h-4" />
                                        )}
                                        {Math.abs(kpi.change)}%
                                    </div>
                                )}
                            </div>
                            <div
                                className={`text-2xl font-bold ${colors.text}`}
                            >
                                {kpi.value}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                {kpi.title}
                            </div>
                            {kpi.changeLabel && (
                                <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                    {kpi.changeLabel}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Charts */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Cession Breakdown & Loss Ratio */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Cession Breakdown */}
                        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <PieChart className="w-5 h-5 text-primary-600" />
                                <h3 className="font-medium text-gray-900 dark:text-white">
                                    {t(
                                        'reinsurance.dashboard.sections.cessionBreakdown',
                                        'Cession Breakdown'
                                    )}
                                </h3>
                            </div>
                            <div className="space-y-3">
                                {cessionBreakdown.map((item, idx) => (
                                    <div key={idx}>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="text-gray-700 dark:text-gray-300">
                                                {item.name}
                                            </span>
                                            <span className="font-medium text-gray-900 dark:text-white">
                                                {item.value}%
                                            </span>
                                        </div>
                                        <div className="h-2 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full ${item.color} rounded-full`}
                                                style={{
                                                    width: `${item.value}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Loss Ratio Trend */}
                        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <BarChart3 className="w-5 h-5 text-primary-600" />
                                <h3 className="font-medium text-gray-900 dark:text-white">
                                    {t(
                                        'reinsurance.dashboard.sections.lossRatioTrend',
                                        'Loss Ratio Trend'
                                    )}
                                </h3>
                            </div>
                            <div className="flex items-end justify-between h-32">
                                {lossRatioTrend.map((item, idx) => (
                                    <div
                                        key={idx}
                                        className="flex flex-col items-center gap-2"
                                    >
                                        <div
                                            className={`w-12 rounded-t-lg ${
                                                item.value < 50
                                                    ? 'bg-emerald-500'
                                                    : item.value < 60
                                                      ? 'bg-amber-500'
                                                      : 'bg-red-500'
                                            }`}
                                            style={{ height: `${item.value}%` }}
                                        />
                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                            {item.period}
                                        </div>
                                        <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                                            {item.value}%
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Recent Activity */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-primary-600" />
                                    <h3 className="font-medium text-gray-900 dark:text-white">
                                        {t(
                                            'reinsurance.dashboard.sections.recentActivity',
                                            'Recent Activity'
                                        )}
                                    </h3>
                                </div>
                                <button className="text-sm text-primary-600 hover:text-primary-700">
                                    {t(
                                        'reinsurance.common.viewAll',
                                        'View All'
                                    )}
                                </button>
                            </div>
                        </div>
                        <div className="divide-y divide-gray-100 dark:divide-slate-700">
                            {recentActivity.map((activity) => (
                                <div
                                    key={activity.id}
                                    className="p-4 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                >
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {activity.treatyName}
                                            </div>
                                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                                {activity.action}
                                            </div>
                                        </div>
                                        <span
                                            className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(activity.status)}`}
                                        >
                                            {activity.status}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500 dark:text-gray-400">
                                        <span>{activity.user}</span>
                                        <span>•</span>
                                        <span>{activity.timestamp}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column - Tasks & Quick Actions */}
                <div className="space-y-6">
                    {/* Pending Tasks */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-amber-500" />
                                <h3 className="font-medium text-gray-900 dark:text-white">
                                    {t(
                                        'reinsurance.dashboard.sections.pendingTasks',
                                        'Pending Tasks'
                                    )}
                                </h3>
                            </div>
                        </div>
                        <div className="divide-y divide-gray-100 dark:divide-slate-700">
                            {pendingTasks.map((task) => (
                                <div
                                    key={task.id}
                                    className="p-4 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="font-medium text-gray-900 dark:text-white">
                                                {task.title}
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Calendar className="w-3 h-3 text-gray-400 dark:text-gray-500" />
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    Due: {task.dueDate}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            <span
                                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${getPriorityColor(task.priority)}`}
                                            >
                                                {task.priority}
                                            </span>
                                            {task.count && (
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    {task.count} items
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                        <h3 className="font-medium text-gray-900 dark:text-white mb-4">
                            {t(
                                'reinsurance.dashboard.sections.quickActions',
                                'Quick Actions'
                            )}
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() =>
                                    navigate('/reinsurance/treaties')
                                }
                                className="flex flex-col items-center gap-2 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                            >
                                <FileText className="w-6 h-6 text-primary-600" />
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                    {t(
                                        'reinsurance.dashboard.quickActions.viewTreaties',
                                        'View Treaties'
                                    )}
                                </span>
                            </button>
                            <button
                                onClick={() =>
                                    navigate(
                                        '/reinsurance/accounting/settlements'
                                    )
                                }
                                className="flex flex-col items-center gap-2 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                            >
                                <IndianRupee className="w-6 h-6 text-emerald-600" />
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                    {t(
                                        'reinsurance.nav.settlement',
                                        'Settlements'
                                    )}
                                </span>
                            </button>
                            <button
                                onClick={() =>
                                    navigate('/reinsurance/claims/details')
                                }
                                className="flex flex-col items-center gap-2 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                            >
                                <AlertTriangle className="w-6 h-6 text-red-600" />
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                    {t(
                                        'reinsurance.nav.groups.claims',
                                        'Claims'
                                    )}
                                </span>
                            </button>
                            <button
                                onClick={() =>
                                    navigate('/reinsurance/reports/irda')
                                }
                                className="flex flex-col items-center gap-2 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                            >
                                <Shield className="w-6 h-6 text-violet-600" />
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                    {t(
                                        'reinsurance.nav.irdaReports',
                                        'IRDA Reports'
                                    )}
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Top Reinsurers */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                        <div className="flex items-center gap-2 mb-4">
                            <Building2 className="w-5 h-5 text-primary-600" />
                            <h3 className="font-medium text-gray-900 dark:text-white">
                                {t(
                                    'reinsurance.dashboard.sections.topReinsurers',
                                    'Top Reinsurers'
                                )}
                            </h3>
                        </div>
                        <div className="space-y-3">
                            {[
                                {
                                    name: 'Swiss Re',
                                    share: 28.5,
                                    amount: 638400000,
                                },
                                {
                                    name: 'Munich Re',
                                    share: 22.3,
                                    amount: 499520000,
                                },
                                {
                                    name: 'Hannover Re',
                                    share: 18.7,
                                    amount: 418880000,
                                },
                                {
                                    name: 'SCOR',
                                    share: 15.2,
                                    amount: 340480000,
                                },
                            ].map((reinsurer, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center justify-between"
                                >
                                    <div>
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                                            {reinsurer.name}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                            {formatCurrency(reinsurer.amount)}
                                        </div>
                                    </div>
                                    <div className="text-sm font-medium text-primary-600 dark:text-primary-400">
                                        {reinsurer.share}%
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ReinsuranceDashboard
