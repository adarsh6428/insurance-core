import { Trash2, AlertTriangle, Key, Server, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import { ManageSection } from './ManageSection'
import type { IManageTabProps } from '../types'

export const ManageTab = ({
    orphanStats,
    serviceOptions,
    clearService,
    setClearService,
    clearTableService,
    setClearTableService,
    clearTableName,
    setClearTableName,
    clearPatternService,
    setClearPatternService,
    clearPattern,
    setClearPattern,
    handleClearService,
    handleClearByTable,
    handleClearByPattern,
    handleCleanupOrphans,
    handleClearAll,
    setConfirmAction,
}: IManageTabProps) => {
    const { t } = useTranslation()

    const selectOptionsWithAll = [
        { value: 'all', label: t('config.cache.allServices', 'All Services') },
        ...serviceOptions.map((o) => ({ value: o.value, label: o.label })),
    ]
    const selectOptionsWithSelect = [
        {
            value: 'none',
            label: t('config.cache.selectAService', 'Select a service...'),
        },
        ...serviceOptions.map((o) => ({ value: o.value, label: o.label })),
    ]

    const handleSelect =
        (setter: (v: string) => void, emptyVal = 'all') =>
        (val: SelectValue | SelectValue[]) => {
            const str = String(val ?? '')
            setter(str === emptyVal ? '' : str)
        }

    return (
        <div className="space-y-5">
            <ManageSection
                icon={
                    <Server className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                }
                title={t('config.cache.clearByService', 'Clear by Service')}
                iconColor="bg-blue-100 dark:bg-blue-900/30"
            >
                <div className="flex items-end gap-3">
                    <div className="flex-1 max-w-xs">
                        <Select
                            label={t(
                                'config.cache.selectService',
                                'Select Service'
                            )}
                            value={clearService || 'none'}
                            onChange={handleSelect(setClearService, 'none')}
                            options={selectOptionsWithSelect}
                            size="sm"
                        />
                    </div>
                    <Button
                        variant="warning"
                        size="sm"
                        onClick={() =>
                            setConfirmAction({
                                message: `Clear all cache for service "${clearService}"?`,
                                onConfirm: handleClearService,
                            })
                        }
                        disabled={!clearService}
                    >
                        {t(
                            'config.cache.clearServiceCache',
                            'Clear Service Cache'
                        )}
                    </Button>
                </div>
            </ManageSection>

            <ManageSection
                icon={
                    <BarChart3 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                }
                title={t('config.cache.clearByTable', 'Clear by Table')}
                iconColor="bg-violet-100 dark:bg-violet-900/30"
            >
                <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-44">
                        <Select
                            label={t(
                                'config.cache.serviceOptional',
                                'Service (optional)'
                            )}
                            value={clearTableService || 'all'}
                            onChange={handleSelect(setClearTableService, 'all')}
                            options={selectOptionsWithAll}
                            size="sm"
                        />
                    </div>
                    <div className="min-w-44">
                        <Input
                            label={t('config.cache.tableName', 'Table Name')}
                            value={clearTableName}
                            onChange={(e) => setClearTableName(e.target.value)}
                            placeholder="e.g., masterkeyword"
                            size="sm"
                        />
                    </div>
                    <Button
                        variant="warning"
                        size="sm"
                        onClick={() =>
                            setConfirmAction({
                                message: `Clear cache for table "${clearTableName}"?`,
                                onConfirm: handleClearByTable,
                            })
                        }
                        disabled={!clearTableName.trim()}
                    >
                        {t('config.cache.clearTableCache', 'Clear Table Cache')}
                    </Button>
                </div>
            </ManageSection>

            <ManageSection
                icon={
                    <Key className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                }
                title={t('config.cache.clearByPattern', 'Clear by Pattern')}
                iconColor="bg-emerald-100 dark:bg-emerald-900/30"
            >
                <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-44">
                        <Select
                            label={t('config.cache.service', 'Service')}
                            value={clearPatternService || 'none'}
                            onChange={handleSelect(
                                setClearPatternService,
                                'none'
                            )}
                            options={selectOptionsWithSelect}
                            size="sm"
                        />
                    </div>
                    <div className="min-w-44">
                        <Input
                            label={t(
                                'config.cache.patternGlob',
                                'Pattern (glob)'
                            )}
                            value={clearPattern}
                            onChange={(e) => setClearPattern(e.target.value)}
                            placeholder={t(
                                'config.cache.patternPlaceholderShort',
                                'e.g., product*'
                            )}
                            size="sm"
                        />
                    </div>
                    <Button
                        variant="warning"
                        size="sm"
                        onClick={() =>
                            setConfirmAction({
                                message: `Clear cache matching pattern "${clearPattern}" in ${clearPatternService}?`,
                                onConfirm: handleClearByPattern,
                            })
                        }
                        disabled={!clearPatternService || !clearPattern.trim()}
                    >
                        {t(
                            'config.cache.clearByPatternBtn',
                            'Clear by Pattern'
                        )}
                    </Button>
                </div>
            </ManageSection>

            <ManageSection
                icon={
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                }
                title={t('config.cache.orphanCleanup', 'Orphan Cleanup')}
                iconColor="bg-amber-100 dark:bg-amber-900/30"
            >
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {orphanStats?.totalorphans ?? 0}
                    </span>{' '}
                    {t('config.cache.orphanedKeysFound', 'orphaned keys found')}{' '}
                    (
                    <span className="font-medium">
                        {orphanStats?.totalsizeformatted ?? '0 B'}
                    </span>
                    )
                </p>
                <Button
                    variant="warning"
                    size="sm"
                    onClick={() =>
                        setConfirmAction({
                            message: `Clean up ${orphanStats?.totalorphans ?? 0} orphaned keys?`,
                            onConfirm: handleCleanupOrphans,
                        })
                    }
                    disabled={!orphanStats?.totalorphans}
                >
                    {t('config.cache.cleanupOrphans', 'Cleanup Orphans')}
                </Button>
            </ManageSection>

            <ManageSection
                icon={
                    <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                }
                title={t('config.cache.clearAllCaches', 'Clear All Caches')}
                iconColor="bg-rose-100 dark:bg-rose-900/30"
                danger
            >
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                    {t(
                        'config.cache.clearAllWarning',
                        'This will clear ALL cached data across all services. This action cannot be undone.'
                    )}
                </p>
                <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                        setConfirmAction({
                            message:
                                'Are you sure you want to clear ALL caches? This cannot be undone.',
                            onConfirm: handleClearAll,
                        })
                    }
                >
                    {t('config.cache.clearAllCaches', 'Clear All Caches')}
                </Button>
            </ManageSection>
        </div>
    )
}
