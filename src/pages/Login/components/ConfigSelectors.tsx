import { Select, type SelectValue } from '@/components/ui/form-inputs'
import { getActiveEnvironments } from '@/config/environments'
import { useTranslation } from '@/context/LanguageContext'
import type { CompanyConfig } from '@/services/engagementService'
import { Building2, Loader2, Server } from 'lucide-react'

interface ConfigSelectorsProps {
    showRegCodeSelector: boolean
    showEnvSelector: boolean
    configsLoading: boolean
    availableConfigs: CompanyConfig[]
    selectedRegCode: string
    envId: string
    onConfigChange: (value: string) => void
    onEnvChange: (value: string) => void
}

export const ConfigSelectors = ({
    showRegCodeSelector,
    showEnvSelector,
    configsLoading,
    availableConfigs,
    selectedRegCode,
    envId,
    onConfigChange,
    onEnvChange,
}: ConfigSelectorsProps) => {
    const { t } = useTranslation()

    const colCount = (showRegCodeSelector ? 1 : 0) + (showEnvSelector ? 1 : 0)
    const gridClass = colCount >= 2 ? 'grid-cols-2' : 'grid-cols-1'

    return (
        <div className={`mb-4 grid gap-3 ${gridClass}`}>
            {/* Registered User Selector */}
            {showRegCodeSelector && (
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-500 mb-1.5 uppercase tracking-wide">
                        <Building2 className="w-3.5 h-3.5 text-primary-500" />
                        {t('auth.registeredUser', 'Registered User')}
                    </label>

                    {configsLoading ? (
                        <div className="flex items-center justify-center h-9 rounded-md border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700">
                            <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                {t('common.loading', 'Loading...')}
                            </span>
                        </div>
                    ) : availableConfigs.length === 0 ? (
                        <div className="flex items-center justify-center h-9 rounded-md border border-dashed border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50">
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {t(
                                    'auth.noCompaniesFound',
                                    'No companies available'
                                )}
                            </p>
                        </div>
                    ) : (
                        <Select
                            options={availableConfigs.map((config) => ({
                                value: config.regCode,
                                label: `${config.name} (${config.regCode})`,
                            }))}
                            value={selectedRegCode}
                            onChange={(v: SelectValue | SelectValue[]) =>
                                onConfigChange(String(v))
                            }
                            placeholder={t(
                                'auth.selectCompany',
                                'Select company'
                            )}
                            searchable={availableConfigs.length > 5}
                            size="sm"
                        />
                    )}
                </div>
            )}

            {/* Environment Selector */}
            {showEnvSelector && (
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wide">
                        <Server className="w-3.5 h-3.5 text-secondary-500" />
                        {t('auth.environment', 'Environment')}
                    </label>
                    <Select
                        options={getActiveEnvironments().map((env) => ({
                            value: env.id,
                            label: `${env.shortName} - ${env.name}`,
                        }))}
                        value={envId}
                        onChange={(v: SelectValue | SelectValue[]) =>
                            onEnvChange(String(v))
                        }
                        placeholder={t(
                            'auth.selectEnvironment',
                            'Select environment'
                        )}
                        size="sm"
                    />
                </div>
            )}
        </div>
    )
}
