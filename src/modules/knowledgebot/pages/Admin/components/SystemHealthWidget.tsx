/**
 * SystemHealthWidget - Reusable system health monitoring component
 * Features: Real-time health checks, auto-refresh, dependency status cards
 * Can be used on Dashboard (compact) or Admin page (full)
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Activity,
    AlertCircle,
    Bot,
    Cloud,
    Cpu,
    Database,
    HardDrive,
    Pause,
    Play,
    RefreshCw,
    Server,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { useHealthCheck } from '../../../hooks'
import type { HealthCheckDependency } from '../../../types'

interface SystemHealthWidgetProps {
    /** Compact mode for dashboard (fewer details) */
    compact?: boolean
    /** Custom class name */
    className?: string
}

const HEALTH_ICONS: Record<string, React.ReactNode> = {
    database: <Database className="w-4 h-4 text-blue-500" />,
    ollama: <Bot className="w-4 h-4 text-violet-500" />,
    s3: <Cloud className="w-4 h-4 text-sky-500" />,
    aiservices: <Cpu className="w-4 h-4 text-fuchsia-500" />,
    hangfire: <Server className="w-4 h-4 text-emerald-500" />,
    storage: <HardDrive className="w-4 h-4 text-amber-500" />,
}

const formatDependencyName = (name: string): string => {
    const nameMap: Record<string, string> = {
        database: 'Database',
        ollama: 'Ollama LLM',
        s3: 'S3 Storage',
        aiservices: 'AI Services',
        hangfire: 'Background Jobs',
        storage: 'Local Storage',
    }
    return nameMap[name.toLowerCase()] || name
}

export const SystemHealthWidget: React.FC<SystemHealthWidgetProps> = ({
    compact = false,
    className = '',
}) => {
    const { t } = useTranslation()
    const [autoRefresh, setAutoRefresh] = React.useState(true)
    const refreshInterval = 30000

    const {
        data: healthData,
        isLoading,
        isError,
        refetch,
    } = useHealthCheck({
        refetchInterval: autoRefresh ? refreshInterval : false,
    })

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'healthy':
                return {
                    border: 'border-emerald-200/60 dark:border-emerald-800/40',
                    bg: 'bg-linear-to-br from-emerald-50/80 to-emerald-100/40 dark:from-emerald-900/20 dark:to-emerald-950/10',
                    dot: 'bg-emerald-500',
                    text: 'text-emerald-700 dark:text-emerald-400',
                    badge: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400',
                }
            case 'degraded':
                return {
                    border: 'border-amber-200/60 dark:border-amber-800/40',
                    bg: 'bg-linear-to-br from-amber-50/80 to-amber-100/40 dark:from-amber-900/20 dark:to-amber-950/10',
                    dot: 'bg-amber-500',
                    text: 'text-amber-700 dark:text-amber-400',
                    badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400',
                }
            default:
                return {
                    border: 'border-red-200/60 dark:border-red-800/40',
                    bg: 'bg-linear-to-br from-red-50/80 to-red-100/40 dark:from-red-900/20 dark:to-red-950/10',
                    dot: 'bg-red-500',
                    text: 'text-red-700 dark:text-red-400',
                    badge: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400',
                }
        }
    }

    // Compact view for dashboard
    if (compact) {
        const healthyCount = healthData
            ? Object.values(healthData.dependencies).filter(
                  (d) => (d as HealthCheckDependency).status === 'healthy'
              ).length
            : 0
        const totalCount = healthData
            ? Object.keys(healthData.dependencies).length
            : 0
        const overallStatus = healthData?.status || 'unknown'
        const styles = getStatusStyles(overallStatus)

        return (
            <Card
                className={`p-4 ${styles.bg} ${styles.border} border ${className}`}
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${styles.badge}`}>
                            <Activity className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                                {t(
                                    'knowledgehub.health.title',
                                    'System Health'
                                )}
                            </h3>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span
                                    className={`flex items-center gap-1.5 text-xs font-medium ${styles.text}`}
                                >
                                    <span
                                        className={`w-2 h-2 rounded-full ${styles.dot} animate-pulse`}
                                    />
                                    {overallStatus.charAt(0).toUpperCase() +
                                        overallStatus.slice(1)}
                                </span>
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                    {healthyCount}/{totalCount}{' '}
                                    {t(
                                        'knowledgehub.health.services',
                                        'services'
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => refetch()}
                        disabled={isLoading}
                        icon={
                            <RefreshCw
                                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                            />
                        }
                        aria-label={t('common.refresh', 'Refresh')}
                    />
                </div>

                {/* Mini service indicators */}
                {healthData && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                        {Object.entries(healthData.dependencies).map(
                            ([name, dep]) => {
                                const dependency = dep as HealthCheckDependency
                                const depStyles = getStatusStyles(
                                    dependency.status
                                )
                                return (
                                    <Tooltip
                                        key={name}
                                        content={`${formatDependencyName(name)}: ${dependency.status}`}
                                    >
                                        <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${depStyles.badge}`}
                                        >
                                            <span
                                                className={`w-1.5 h-1.5 rounded-full ${depStyles.dot}`}
                                            />
                                            {
                                                formatDependencyName(
                                                    name
                                                ).split(' ')[0]
                                            }
                                        </span>
                                    </Tooltip>
                                )
                            }
                        )}
                    </div>
                )}
            </Card>
        )
    }

    // Full view for Admin page
    return (
        <Card
            className={`p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 ${className}`}
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-sky-100 dark:bg-sky-900/40 rounded-xl ring-1 ring-sky-200/60 dark:ring-sky-800/40">
                        <Activity className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'knowledgehub.admin.systemHealth',
                                'System Health'
                            )}
                        </h2>
                        {healthData && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {t('knowledgehub.admin.checkedAt', 'Checked')}:{' '}
                                {new Date(
                                    healthData.timestamp
                                ).toLocaleTimeString()}{' '}
                                · {healthData.totalDurationMs.toFixed(0)}ms
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {healthData && (
                        <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                                getStatusStyles(healthData.status).badge
                            }`}
                        >
                            <span
                                className={`w-2 h-2 rounded-full animate-pulse ${
                                    getStatusStyles(healthData.status).dot
                                }`}
                            />
                            {healthData.status.charAt(0).toUpperCase() +
                                healthData.status.slice(1)}
                        </span>
                    )}

                    <Tooltip
                        content={
                            autoRefresh
                                ? t(
                                      'knowledgehub.admin.autoRefreshOn',
                                      'Auto-refresh enabled ({{interval}}s)',
                                      {
                                          interval: refreshInterval / 1000,
                                      }
                                  )
                                : t(
                                      'knowledgehub.admin.autoRefreshOff',
                                      'Auto-refresh disabled'
                                  )
                        }
                    >
                        <button
                            type="button"
                            onClick={() => setAutoRefresh(!autoRefresh)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                autoRefresh
                                    ? 'bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-700'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-600'
                            }`}
                        >
                            {autoRefresh ? (
                                <>
                                    <Play className="w-3 h-3" />
                                    <span className="hidden sm:inline">
                                        {refreshInterval / 1000}s
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Pause className="w-3 h-3" />
                                    <span className="hidden sm:inline">
                                        {t('common.paused', 'Paused')}
                                    </span>
                                </>
                            )}
                        </button>
                    </Tooltip>

                    <Button
                        onClick={() => refetch()}
                        variant="outline"
                        size="sm"
                        icon={
                            <RefreshCw
                                className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                            />
                        }
                        disabled={isLoading}
                    />
                </div>
            </div>

            {isError && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl mb-4">
                    <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-sm font-medium">
                            {t(
                                'knowledgehub.admin.healthError',
                                'Unable to reach health endpoint. Service may be offline.'
                            )}
                        </span>
                    </div>
                </div>
            )}

            {isLoading && !healthData && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div
                            key={i}
                            className="p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-xl animate-pulse"
                        >
                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24 mb-3" />
                            <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-16" />
                        </div>
                    ))}
                </div>
            )}

            {healthData && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(healthData.dependencies).map(
                        ([name, dep]) => {
                            const dependency = dep as HealthCheckDependency
                            const icon = HEALTH_ICONS[name.toLowerCase()] || (
                                <Server className="w-4 h-4 text-slate-500" />
                            )
                            const styles = getStatusStyles(dependency.status)

                            return (
                                <div
                                    key={name}
                                    className={`p-4 border rounded-xl transition-all hover:shadow-md ${styles.border} ${styles.bg}`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2.5">
                                            {icon}
                                            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                                                {formatDependencyName(name)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span
                                                className={`w-2 h-2 rounded-full ${styles.dot}`}
                                            />
                                            <span
                                                className={`text-xs font-medium capitalize ${styles.text}`}
                                            >
                                                {dependency.status}
                                            </span>
                                        </div>
                                    </div>

                                    {dependency.description && (
                                        <p
                                            className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 line-clamp-2"
                                            title={dependency.description}
                                        >
                                            {dependency.description}
                                        </p>
                                    )}

                                    {dependency.durationMs != null &&
                                        dependency.durationMs > 0 && (
                                            <p className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                                                {dependency.durationMs.toFixed(
                                                    0
                                                )}
                                                ms
                                            </p>
                                        )}

                                    {dependency.data &&
                                        Object.keys(dependency.data).length >
                                            0 && (
                                            <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 space-y-1">
                                                {Object.entries(
                                                    dependency.data
                                                ).map(([key, value]) => (
                                                    <div
                                                        key={key}
                                                        className="flex flex-wrap justify-between gap-x-2 text-xs"
                                                    >
                                                        <span className="text-slate-400 dark:text-slate-500 capitalize">
                                                            {key}
                                                        </span>
                                                        <span
                                                            className="text-slate-600 dark:text-slate-400 font-medium text-right truncate max-w-[60%]"
                                                            title={String(
                                                                value
                                                            )}
                                                        >
                                                            {Array.isArray(
                                                                value
                                                            )
                                                                ? value.join(
                                                                      ', '
                                                                  )
                                                                : String(value)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                    {dependency.error && (
                                        <p
                                            className="text-xs text-red-600 dark:text-red-400 mt-1.5 line-clamp-2"
                                            title={dependency.error}
                                        >
                                            {dependency.error}
                                        </p>
                                    )}
                                </div>
                            )
                        }
                    )}
                </div>
            )}
        </Card>
    )
}

export default SystemHealthWidget
