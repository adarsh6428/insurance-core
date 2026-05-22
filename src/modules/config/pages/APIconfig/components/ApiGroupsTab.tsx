/**
 * ApiGroupsTab - Accordion listing of API groups
 */

import { useTranslation } from '@/context/LanguageContext'
import { Layers } from 'lucide-react'
import { LoadingPlaceholder, Accordion } from '@/components/ui'
import { useApiGroups } from '../../../hooks'
import { ApiGroupCard } from './ApiGroupCard'
import type {
    ApiGroupApiItem,
    ApiGroupItem,
    ApiParams,
} from '../../../types/apiConfig/apiConfig.types'

export function ApiGroupsTab({
    apiParams,
    onOpenMapping,
    onOpenPartnerMapping,
    onAddApi,
    onEditGroup,
}: {
    apiParams: ApiParams
    onOpenMapping: (item: ApiGroupApiItem) => void
    onOpenPartnerMapping: (item: ApiGroupApiItem) => void
    onAddApi: (group: ApiGroupItem) => void
    onEditGroup: (group: ApiGroupItem) => void
}) {
    const { t } = useTranslation()
    const { data: apiGroups = [], isLoading } = useApiGroups(
        apiParams,
        'EXTERNALSEND'
    )

    return isLoading ? (
        <div className="flex items-center justify-center min-h-[300px]">
            <LoadingPlaceholder
                size="lg"
                message={t(
                    'config.apiConfig.loadingGroups',
                    'Loading API groups...'
                )}
            />
        </div>
    ) : apiGroups.length === 0 ? (
        <div className="py-20 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
            <Layers className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">
                {t('config.apiConfig.noGroups', 'No API Groups')}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
                {t(
                    'config.apiConfig.noGroupsDesc',
                    'No API groups configured yet.'
                )}
            </p>
        </div>
    ) : (
        <Accordion multiple>
            {({ isOpen, toggle }) => (
                <div className="space-y-4">
                    {apiGroups.map((group) => (
                        <ApiGroupCard
                            key={group.groupname}
                            group={group}
                            isOpen={isOpen(group.groupname)}
                            onToggle={() => toggle(group.groupname)}
                            onOpenMapping={onOpenMapping}
                            onOpenPartnerMapping={onOpenPartnerMapping}
                            onAddApi={onAddApi}
                            onEditGroup={onEditGroup}
                        />
                    ))}
                </div>
            )}
        </Accordion>
    )
}
