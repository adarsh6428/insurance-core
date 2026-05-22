import React, { useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import type {
    ICommunicationSectionProps,
    ICommunicationRuleItem,
    IChannelBadge,
} from '../types'
import { SectionCard } from './SectionCard'
import { RadioButton } from '@/components/ui/RadioButton'

export const CommunicationSection: React.FC<ICommunicationSectionProps> = ({
    communicationType,
    onCommunicationTypeChange,
    communicationRules,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const toggleOptions = useMemo(
        () => [
            {
                label: t('config.execution.notRequired', 'Not Required'),
                value: 'not-required',
            },
            {
                label: t('config.execution.required', 'Required'),
                value: 'required',
            },
        ],
        [t]
    )

    const commColumns: IDraggableColumn<ICommunicationRuleItem>[] = useMemo(
        () => [
            {
                key: 'ruleName',
                header: t('config.execution.commRule.ruleName', 'Rule Name'),
                minWidth: '140px',
                render: (item: ICommunicationRuleItem) => (
                    <span className="text-sm text-slate-800 dark:text-slate-200">
                        {item.ruleName}
                    </span>
                ),
            },
            {
                key: 'ruleType',
                header: t('config.execution.commRule.ruleType', 'Rule Type'),
                minWidth: '120px',
                render: (item: ICommunicationRuleItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {item.ruleType}
                    </span>
                ),
            },
            {
                key: 'condition',
                header: t('config.execution.commRule.condition', 'Condition'),
                minWidth: '180px',
                render: (item: ICommunicationRuleItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {item.condition}
                    </span>
                ),
            },
            {
                key: 'channels',
                header: t(
                    'config.execution.commRule.channels',
                    'Content & Channels'
                ),
                minWidth: '250px',
                render: (item: ICommunicationRuleItem) => (
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {item.channels.map((ch: IChannelBadge, idx: number) => {
                            const dotColor =
                                ch.status === 'active'
                                    ? 'bg-emerald-500'
                                    : ch.status === 'pending'
                                      ? 'bg-amber-500'
                                      : ''
                            return (
                                <span
                                    key={`${ch.name}-${idx}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-600/40"
                                >
                                    {dotColor ? (
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${dotColor}`}
                                        />
                                    ) : (
                                        <span className="w-3 h-3 rounded-full border border-slate-300 dark:border-slate-500" />
                                    )}
                                    {ch.name}
                                </span>
                            )
                        })}
                    </div>
                ),
            },
        ],
        [t]
    )

    const handleManageSetup = useCallback(() => {}, [])

    const handleTypeChange = useCallback(
        (value: string) => {
            onCommunicationTypeChange(value)
            if (value === 'required') {
                navigate('/config/execution-setup/communication-rules', {
                    state: { existingRules: communicationRules },
                })
            }
        },
        [onCommunicationTypeChange, navigate, communicationRules]
    )

    return (
        <SectionCard
            title={t('config.execution.communication', 'Communication')}
            actionLabel={t('config.execution.manageSetup', 'Manage Setup')}
            onAction={handleManageSetup}
            toggleGroup={
                <RadioButton
                    options={toggleOptions}
                    value={communicationType}
                    onChange={handleTypeChange}
                    className="[&>button]:flex-none [&>button]:px-4"
                />
            }
        >
            {communicationType === 'required' &&
                communicationRules.length > 0 && (
                    <DraggableTable<ICommunicationRuleItem>
                        data={communicationRules}
                        columns={commColumns}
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
