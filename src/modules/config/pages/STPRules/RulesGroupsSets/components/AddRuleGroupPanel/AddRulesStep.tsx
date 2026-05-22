import { useMemo } from 'react'
import { ListChecks } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import type {
    AddRulesStepProps,
    ISTPRule,
} from '../../../../../types/STPRules/stpRuleDetail.types'

export function AddRulesStep({
    availableRules,
    isLoadingRules,
    selectedRuleUids,
    onToggleRule,
    onSelectAll,
}: AddRulesStepProps) {
    const { t } = useTranslation()

    const allSelected =
        availableRules.length > 0 &&
        availableRules.every((r) =>
            selectedRuleUids.includes(r.validationruleuid)
        )
    const someSelected = selectedRuleUids.length > 0 && !allSelected

    const columns: IDraggableColumn<ISTPRule>[] = useMemo(
        () => [
            {
                key: 'checkbox',
                header: (
                    <Checkbox
                        checked={allSelected}
                        indeterminate={someSelected}
                        onChange={() =>
                            allSelected
                                ? onSelectAll([])
                                : onSelectAll(
                                      availableRules.map(
                                          (r) => r.validationruleuid
                                      )
                                  )
                        }
                        size="sm"
                    />
                ),
                width: '50px',
                render: (item: ISTPRule) => (
                    <Checkbox
                        checked={selectedRuleUids.includes(
                            item.validationruleuid
                        )}
                        onChange={() => onToggleRule(item.validationruleuid)}
                        size="sm"
                    />
                ),
            },
            {
                key: 'validationcode',
                header: t('config.stp.ruleName', 'RULE NAME'),
                sortable: true,
                width: '200px',
                render: (item: ISTPRule) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.validationcode}
                    </span>
                ),
            },
            {
                key: 'validationkeywordtype',
                header: t('config.stp.type', 'TYPE'),
                sortable: true,
                width: '120px',
                render: (item: ISTPRule) => (
                    <Badge variant="outline">
                        {item.validationkeywordtype}
                    </Badge>
                ),
            },
            {
                key: 'validationkeyword',
                header: t('config.stp.keyword', 'KEYWORD'),
                sortable: true,
                width: '150px',
                render: (item: ISTPRule) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.validationkeyword || '-'}
                    </span>
                ),
            },
            {
                key: 'comparer',
                header: t('config.stp.conditionType', 'CONDITION TYPE'),
                sortable: true,
                width: '150px',
                render: (item: ISTPRule) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.comparer || '-'}
                    </span>
                ),
            },
            {
                key: 'dependencykeywords',
                header: t('config.stp.dependency', 'DEPENDENCY'),
                sortable: false,
                width: '200px',
                render: (item: ISTPRule) => {
                    const deps = item.dependencykeywords
                        ? item.dependencykeywords
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                        : []
                    if (deps.length === 0) {
                        return (
                            <span className="text-sm text-slate-400 dark:text-slate-500">
                                -
                            </span>
                        )
                    }
                    return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {deps.map((dep, idx) => (
                                <Badge
                                    key={`${dep}_${idx}`}
                                    variant="outline"
                                    size="xs"
                                >
                                    {dep}
                                </Badge>
                            ))}
                        </div>
                    )
                },
            },
        ],
        [
            t,
            selectedRuleUids,
            allSelected,
            someSelected,
            onToggleRule,
            onSelectAll,
            availableRules,
        ]
    )

    if (isLoadingRules) return <SectionLoader />

    return (
        <div className="space-y-4">
            <SectionHeader
                icon={<ListChecks />}
                title={t('config.stp.addRuleGroup.selectRules', 'Select Rules')}
                size="sm"
                badge={
                    <Badge variant="info" size="sm">
                        {selectedRuleUids.length}{' '}
                        {t('common.selected', 'selected')}
                    </Badge>
                }
            />

            <DraggableTable<ISTPRule>
                data={availableRules}
                columns={columns}
                keyExtractor={(item) => item.validationruleuid}
                loading={isLoadingRules}
                emptyMessage={t(
                    'config.stp.addRuleGroup.noRules',
                    'No rules available'
                )}
                config={{
                    enablePagination: true,
                    enableSort: true,
                    enableSearch: true,
                    enableDragDrop: false,
                    enableArrowReorder: false,
                    enableSequenceInput: false,
                    enableExpandableRows: false,
                }}
                pagination={{
                    type: 'arrowpage' as const,
                    pageSize: 10,
                }}
                stickyHeader
            />
        </div>
    )
}
