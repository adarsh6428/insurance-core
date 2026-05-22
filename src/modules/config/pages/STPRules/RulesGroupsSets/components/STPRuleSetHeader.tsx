import { Edit, FolderOpen, Plus, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IRuleSetHeaderProps } from '../../../../types/STPRules/stpRuleDetail.types'

export function STPRuleSetHeader({
    ruleSet,
    onAddGroup,
    onEdit,
    onDelete,
}: IRuleSetHeaderProps) {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-3 w-full">
            <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-50 dark:bg-slate-800 ring-1 ring-primary-100 dark:ring-slate-700 shrink-0">
                <FolderOpen className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
                    {ruleSet?.description || ruleSet?.rulesetcode}
                </span>
                {ruleSet?.description && ruleSet?.rulesetcode ? (
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {ruleSet?.rulesetcode}
                    </span>
                ) : null}
            </div>

            <div className="ml-auto flex items-center gap-1 shrink-0">
                {onAddGroup ? (
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Plus className="w-3.5 h-3.5" />}
                        className="py-1.5! gap-1.5! rounded-lg! font-medium text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/20! hover:bg-primary-100! dark:hover:bg-primary-900/40! shrink-0"
                        onClick={(e) => {
                            e.stopPropagation()
                            onAddGroup(ruleSet)
                        }}
                    >
                        {t('config.stp.addGroup', 'Add Group')}
                    </Button>
                ) : null}
                {onEdit ? (
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Edit className="w-3.5 h-3.5" />}
                        className="py-1.5! gap-1.5! rounded-lg! font-medium text-slate-600! dark:text-slate-400! hover:bg-slate-100! dark:hover:bg-slate-800!"
                        onClick={(e) => {
                            e.stopPropagation()
                            onEdit(ruleSet)
                        }}
                    >
                        {t('common.edit', 'Edit')}
                    </Button>
                ) : null}
                {onDelete ? (
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        className="py-1.5! gap-1.5! rounded-lg! font-medium text-rose-600! dark:text-rose-400! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                        onClick={(e) => {
                            e.stopPropagation()
                            onDelete(ruleSet)
                        }}
                    >
                        {t('common.delete', 'Delete')}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}
