import { ShieldCheck, Plus } from 'lucide-react'

import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DraggableTable } from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IValidationRuleRaw,
    IndividualRidersTableProps,
    IRiderAccordionHeaderProps,
} from '../../../types'
import {
    useValidationRuleColumns,
    useValidationExpandedRow,
    VALIDATION_TABLE_PAGINATION,
} from '../../../hooks/Validation/useValidationRuleColumns'

import { ValidationEmptyState } from './ValidationEmptyState'

export function IndividualRidersTable({
    data,
    isLoading,
    onEdit,
    onDelete,
    onAddRule,
}: IndividualRidersTableProps) {
    const { t } = useTranslation()
    const columns = useValidationRuleColumns(onEdit, onDelete)
    const renderExpandedRow = useValidationExpandedRow()

    if (isLoading) {
        return <SectionLoader />
    }

    if (data?.length === 0) {
        return (
            <ValidationEmptyState
                icon={ShieldCheck}
                messageKey="config.validations.noRiderRules"
                messageDefault="No individual rider rules found"
            />
        )
    }

    return (
        <div className="space-y-3">
            <Accordion multiple defaultOpen={[]}>
                {({ isOpen, toggle }) =>
                    data?.map((rider) => (
                        <AccordionItem
                            key={rider.riderid}
                            id={String(rider.riderid)}
                            isOpen={isOpen(String(rider.riderid))}
                            onToggle={() => toggle(String(rider.riderid))}
                            className="mb-3 rounded-xl border border-slate-200/80 dark:border-slate-700/60 overflow-hidden bg-white dark:bg-slate-900 shadow-xs"
                            headerClassName="px-4 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                            bodyClassName="border-t border-slate-200/80 dark:border-slate-700/60"
                            header={
                                <RiderAccordionHeader
                                    rider={rider}
                                    onAddRule={onAddRule}
                                />
                            }
                        >
                            {rider?.rules?.length > 0 ? (
                                <div className="p-4">
                                    <DraggableTable<IValidationRuleRaw>
                                        data={rider?.rules}
                                        columns={columns}
                                        keyExtractor={(item) =>
                                            `${item.validationruleuid}_${item.ruleseq}`
                                        }
                                        loading={false}
                                        emptyMessage=""
                                        config={{
                                            enablePagination: true,
                                            enableSort: true,
                                            enableSearch: true,
                                            enableExpandableRows: true,
                                        }}
                                        pagination={VALIDATION_TABLE_PAGINATION}
                                        renderExpandedRow={renderExpandedRow}
                                        stickyHeader
                                    />
                                </div>
                            ) : (
                                <div className="flex items-center justify-center py-8 text-slate-400 dark:text-slate-500 text-sm">
                                    {t(
                                        'config.validations.noRulesForRider',
                                        'No validation rules configured for this rider'
                                    )}
                                </div>
                            )}
                        </AccordionItem>
                    ))
                }
            </Accordion>
        </div>
    )
}

function RiderAccordionHeader({
    rider,
    onAddRule,
}: IRiderAccordionHeaderProps) {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-3 w-full">
            <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-50 dark:bg-slate-800 ring-1 ring-primary-100 dark:ring-slate-700 shrink-0">
                <ShieldCheck className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
                    {rider.ridername}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t('config.validations.riderId', 'Rider ID')}:{' '}
                    {rider.riderid}
                </span>
            </div>
            <Badge
                variant={rider.rules.length > 0 ? 'info' : 'default'}
                className="ml-auto shrink-0"
            >
                {rider.rules.length}{' '}
                {t('config.validations.rulesCount', 'rules')}
            </Badge>
            {onAddRule ? (
                <Button
                    variant="ghost"
                    size="xs"
                    icon={<Plus className="w-3.5 h-3.5" />}
                    className="py-1.5! gap-1.5! rounded-lg! font-medium text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/20! hover:bg-primary-100! dark:hover:bg-primary-900/40! shrink-0"
                    onClick={(e) => {
                        e.stopPropagation()
                        onAddRule(rider.riderid)
                    }}
                >
                    {t('config.validations.addNewRule.title', 'Add New Rule')}
                </Button>
            ) : null}
        </div>
    )
}
