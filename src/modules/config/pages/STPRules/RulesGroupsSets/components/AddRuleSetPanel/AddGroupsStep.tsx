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
    IAddGroupsStepProps,
    ISTPRuleGroup,
} from '../../../../../types/STPRules/stpRuleDetail.types'

export function AddGroupsStep({
    availableGroups,
    isLoadingGroups,
    selectedGroupUids,
    onToggleGroup,
    onSelectAll,
}: IAddGroupsStepProps) {
    const { t } = useTranslation()

    const allSelected =
        availableGroups.length > 0 &&
        availableGroups.every((g) =>
            selectedGroupUids.includes(g.validationgroupuid)
        )
    const someSelected = selectedGroupUids.length > 0 && !allSelected

    const columns: IDraggableColumn<ISTPRuleGroup>[] = useMemo(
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
                                      availableGroups.map(
                                          (g) => g.validationgroupuid
                                      )
                                  )
                        }
                        size="sm"
                    />
                ),
                width: '50px',
                render: (item: ISTPRuleGroup) => (
                    <Checkbox
                        checked={selectedGroupUids.includes(
                            item.validationgroupuid
                        )}
                        onChange={() => onToggleGroup(item.validationgroupuid)}
                        size="sm"
                    />
                ),
            },
            {
                key: 'validationgroupcode',
                header: t('config.stp.groupName', 'GROUP NAME'),
                sortable: true,
                width: '200px',
                render: (item: ISTPRuleGroup) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.validationgroupcode}
                    </span>
                ),
            },
            {
                key: 'validationgroupdescription',
                header: t('config.stp.description', 'DESCRIPTION'),
                sortable: true,
                width: '250px',
                render: (item: ISTPRuleGroup) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.validationgroupdescription || '-'}
                    </span>
                ),
            },
            {
                key: 'scenariofailtype',
                header: t('config.stp.failType', 'FAIL TYPE'),
                sortable: true,
                width: '120px',
                render: (item: ISTPRuleGroup) =>
                    item.scenariofailtype ? (
                        <Badge variant="warning" size="xs">
                            {item.scenariofailtype}
                        </Badge>
                    ) : (
                        <span className="text-sm text-slate-400 dark:text-slate-500">
                            -
                        </span>
                    ),
            },
            {
                key: 'rulesCount',
                header: t('config.stp.rulesCount', 'RULES'),
                sortable: false,
                width: '80px',
                render: (item: ISTPRuleGroup) => (
                    <Badge
                        variant={item.rules.length > 0 ? 'info' : 'default'}
                        size="xs"
                    >
                        {item.rules.length}
                    </Badge>
                ),
            },
        ],
        [
            t,
            selectedGroupUids,
            allSelected,
            someSelected,
            onToggleGroup,
            onSelectAll,
            availableGroups,
        ]
    )

    if (isLoadingGroups) return <SectionLoader />

    return (
        <div className="space-y-4">
            <SectionHeader
                icon={<ListChecks />}
                title={t('config.stp.addRuleSet.selectGroups', 'Select Groups')}
                size="sm"
                badge={
                    <Badge variant="info" size="sm">
                        {selectedGroupUids.length}{' '}
                        {t('common.selected', 'selected')}
                    </Badge>
                }
            />

            <DraggableTable<ISTPRuleGroup>
                data={availableGroups}
                columns={columns}
                keyExtractor={(item) => item.validationgroupuid}
                loading={isLoadingGroups}
                emptyMessage={t(
                    'config.stp.addRuleSet.noGroups',
                    'No groups available'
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
