import React, { useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import type { IExecutionSectionProps, IBatchRuleItem } from '../types'
import { SectionCard } from './SectionCard'
import { RadioButton } from '@/components/ui/RadioButton'

export const ExecutionSection: React.FC<IExecutionSectionProps> = ({
    executionType,
    onExecutionTypeChange,
    batchRules,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const toggleOptions = useMemo(
        () => [
            {
                label: t('config.execution.realtime', 'Realtime'),
                value: 'realtime',
            },
            {
                label: t('config.execution.batchWise', 'Batch-wise'),
                value: 'batch-wise',
            },
        ],
        [t]
    )

    const batchColumns: IDraggableColumn<IBatchRuleItem>[] = useMemo(
        () => [
            {
                key: 'table',
                header: t('config.execution.batchRule.table', 'Table'),
                minWidth: '160px',
                render: (item: IBatchRuleItem) => (
                    <span className="text-sm text-slate-800 dark:text-slate-200">
                        {item.table}
                    </span>
                ),
            },
            {
                key: 'frequency',
                header: t('config.execution.batchRule.frequency', 'Frequency'),
                minWidth: '120px',
                render: (item: IBatchRuleItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {item.frequency}
                    </span>
                ),
            },
            {
                key: 'condition',
                header: t('config.execution.batchRule.condition', 'Condition'),
                minWidth: '300px',
                render: (item: IBatchRuleItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {item.condition}
                    </span>
                ),
            },
        ],
        [t]
    )

    const handleManageSetup = useCallback(() => {}, [])

    const handleTypeChange = useCallback(
        (value: string) => {
            onExecutionTypeChange(value)
            if (value === 'batch-wise') {
                navigate('/config/execution-setup/batch-rules', {
                    state: { existingRules: batchRules },
                })
            }
        },
        [onExecutionTypeChange, navigate]
    )

    return (
        <SectionCard
            title={t('config.execution.execution', 'Execution')}
            actionLabel={t('config.execution.manageSetup', 'Manage Setup')}
            onAction={handleManageSetup}
            toggleGroup={
                <RadioButton
                    options={toggleOptions}
                    value={executionType}
                    onChange={handleTypeChange}
                    className="[&>button]:flex-none [&>button]:px-4"
                />
            }
        >
            {executionType === 'batch-wise' && batchRules.length > 0 && (
                <DraggableTable<IBatchRuleItem>
                    data={batchRules}
                    columns={batchColumns}
                    keyExtractor={(item) => item.id}
                    config={{
                        enableDragDrop: false,
                        enableSearch: false,
                        enablePagination: false,
                        enableSort: false,
                    }}
                />
            )}
        </SectionCard>
    )
}
