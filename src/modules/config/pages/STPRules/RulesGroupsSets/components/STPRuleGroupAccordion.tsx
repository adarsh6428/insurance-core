import { AlertTriangle, Edit, Layers, Plus, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import { RuleGroupAccordion } from '../../../../components/RuleGroupAccordion'
import type {
    ISTPRuleGroup,
    ISTPRuleGroupAccordionHeaderProps,
    STPRuleGroupAccordionProps,
} from '../../../../types/STPRules/stpRuleDetail.types'

import { STPRuleTable } from './STPRuleTable'

export function STPRuleGroupAccordion({
    data,
    isLoading,
    onEdit,
    onDelete,
    onAddGroupRule,
    onEditGroup,
    onDeleteGroup,
}: STPRuleGroupAccordionProps) {
    const { t } = useTranslation()

    return (
        <RuleGroupAccordion<ISTPRuleGroup>
            data={data}
            isLoading={isLoading}
            keyExtractor={(g) => g.validationgroupuid}
            emptyMessageKey="config.stp.noRuleGroups"
            emptyMessageDefault={t(
                'config.stp.noRuleGroups',
                'No rule groups found'
            )}
            renderHeader={(group) => (
                <STPGroupAccordionHeader
                    group={group}
                    onAddRule={onAddGroupRule}
                    onEditGroup={onEditGroup}
                    onDeleteGroup={onDeleteGroup}
                />
            )}
            renderContent={(group) =>
                group.rules.length > 0 ? (
                    <div className="p-4">
                        <STPRuleTable
                            data={group.rules}
                            isLoading={false}
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    </div>
                ) : (
                    <div className="flex items-center justify-center py-8 text-slate-400 dark:text-slate-500 text-sm">
                        {t(
                            'config.stp.noRulesInGroup',
                            'No rules in this group'
                        )}
                    </div>
                )
            }
        />
    )
}

function STPGroupAccordionHeader({
    group,
    onAddRule,
    onEditGroup,
    onDeleteGroup,
}: ISTPRuleGroupAccordionHeaderProps) {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-3 w-full">
            <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-50 dark:bg-slate-800 ring-1 ring-primary-100 dark:ring-slate-700 shrink-0">
                <Layers className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
                    {group.validationgroupcode}
                </span>
                {group.validationgroupdescription ? (
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {group.validationgroupdescription}
                    </span>
                ) : null}
            </div>

            <Badge variant="success" size="xs" className="shrink-0">
                {t('common.active', 'Active')}
            </Badge>

            <Badge
                variant={group.rules.length > 0 ? 'info' : 'default'}
                size="xs"
                dot
                className="shrink-0"
            >
                {group.rules.length} {t('config.stp.rulesCount', 'Rules')}
            </Badge>

            {group.scenariofailtype ? (
                <Badge
                    variant="warning"
                    size="xs"
                    icon={<AlertTriangle className="w-3 h-3" />}
                    className="shrink-0"
                >
                    {t('config.stp.failLabel', 'Fail')}:{' '}
                    {group.scenariofailtype}
                </Badge>
            ) : null}

            <div className="ml-auto flex items-center gap-1 shrink-0">
                {onAddRule ? (
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Plus className="w-3.5 h-3.5" />}
                        className="py-1.5! gap-1.5! rounded-lg! font-medium text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/20! hover:bg-primary-100! dark:hover:bg-primary-900/40! shrink-0"
                        onClick={(e) => {
                            e.stopPropagation()
                            onAddRule(group)
                        }}
                    >
                        {t('config.stp.addNewRule', 'Add New Rule')}
                    </Button>
                ) : null}
                {onEditGroup ? (
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Edit className="w-3.5 h-3.5" />}
                        className="py-1.5! gap-1.5! rounded-lg! font-medium text-slate-600! dark:text-slate-400! hover:bg-slate-100! dark:hover:bg-slate-800!"
                        onClick={(e) => {
                            e.stopPropagation()
                            onEditGroup(group)
                        }}
                    >
                        {t('common.edit', 'Edit')}
                    </Button>
                ) : null}
                {onDeleteGroup ? (
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        className="py-1.5! gap-1.5! rounded-lg! font-medium text-rose-600! dark:text-rose-400! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                        onClick={(e) => {
                            e.stopPropagation()
                            onDeleteGroup(group)
                        }}
                    >
                        {t('common.delete', 'Delete')}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}
