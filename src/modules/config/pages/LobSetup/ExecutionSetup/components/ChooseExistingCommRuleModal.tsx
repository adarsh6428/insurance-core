import { useState, useMemo, useCallback } from 'react'
import { MoreVertical, Search } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button, IconButton } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type { ICommunicationRuleSelectable, IChannelBadge } from '../types'

// ============ MOCK DATA ============

const MOCK_EXISTING_COMM_RULES: ICommunicationRuleSelectable[] = [
    {
        id: '1',
        ruleName: 'Renewal 60',
        ruleType: 'System based',
        condition: '60 days before renewal',
        channels: [{ name: 'Email', status: 'inactive' }],
        selected: false,
    },
    {
        id: '2',
        ruleName: 'Renewal 30',
        ruleType: 'System based',
        condition: '30 days before renewal',
        channels: [
            { name: 'Email', status: 'inactive' },
            { name: 'WhatsApp', status: 'inactive' },
        ],
        selected: false,
    },
    {
        id: '3',
        ruleName: 'Renewal 10',
        ruleType: 'System based',
        condition: '10 days before renewal',
        channels: [
            { name: 'Email', status: 'inactive' },
            { name: 'WhatsApp', status: 'inactive' },
            { name: 'SMS', status: 'inactive' },
        ],
        selected: false,
    },
    {
        id: '4',
        ruleName: 'Renewal 1',
        ruleType: 'Trigger based',
        condition: '1 day before renewal',
        channels: [
            { name: 'Email', status: 'inactive' },
            { name: 'WhatsApp', status: 'inactive' },
            { name: 'SMS', status: 'inactive' },
        ],
        selected: false,
    },
    {
        id: '5',
        ruleName: 'Renewal Trigger',
        ruleType: 'Trigger based',
        condition: 'After renewal',
        channels: [
            { name: 'WhatsApp', status: 'inactive' },
            { name: 'SMS', status: 'inactive' },
        ],
        selected: false,
    },
    {
        id: '6',
        ruleName: 'Renewal 60',
        ruleType: 'System based',
        condition: '60 days before renewal',
        channels: [{ name: 'Email', status: 'inactive' }],
        selected: false,
    },
    {
        id: '7',
        ruleName: 'Renewal 30',
        ruleType: 'System based',
        condition: '30 days before renewal',
        channels: [
            { name: 'Email', status: 'inactive' },
            { name: 'WhatsApp', status: 'inactive' },
        ],
        selected: false,
    },
    {
        id: '8',
        ruleName: 'Renewal 10',
        ruleType: 'System based',
        condition: '10 days before renewal',
        channels: [
            { name: 'Email', status: 'inactive' },
            { name: 'WhatsApp', status: 'inactive' },
            { name: 'SMS', status: 'inactive' },
        ],
        selected: false,
    },
    {
        id: '9',
        ruleName: 'Renewal 1',
        ruleType: 'Trigger based',
        condition: '1 day before renewal',
        channels: [
            { name: 'Email', status: 'inactive' },
            { name: 'WhatsApp', status: 'inactive' },
            { name: 'SMS', status: 'inactive' },
        ],
        selected: false,
    },
]

// ============ HELPERS ============

function ChannelBadges({ channels }: { channels: IChannelBadge[] }) {
    return (
        <div className="flex items-center gap-1.5 flex-wrap">
            {channels.map((ch, idx) => {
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
    )
}

// ============ COMPONENT ============

interface IChooseExistingCommRuleModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (rules: ICommunicationRuleSelectable[]) => void
}

export function ChooseExistingCommRuleModal({
    isOpen,
    onClose,
    onSave,
}: IChooseExistingCommRuleModalProps) {
    const { t } = useTranslation()
    const [rules, setRules] = useState<ICommunicationRuleSelectable[]>(
        MOCK_EXISTING_COMM_RULES
    )
    const [searchTerm, setSearchTerm] = useState('')

    const filteredRules = useMemo(() => {
        if (!searchTerm) return rules
        const lower = searchTerm.toLowerCase()
        return rules.filter(
            (r) =>
                r.ruleName.toLowerCase().includes(lower) ||
                r.ruleType.toLowerCase().includes(lower) ||
                r.condition.toLowerCase().includes(lower)
        )
    }, [rules, searchTerm])

    const toggleSelect = useCallback((id: string) => {
        setRules((prev) =>
            prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
        )
    }, [])

    const toggleSelectAll = useCallback(() => {
        setRules((prev) => {
            const allSelected = prev.every((r) => r.selected)
            return prev.map((r) => ({ ...r, selected: !allSelected }))
        })
    }, [])

    const selectedCount = rules.filter((r) => r.selected).length
    const allSelected = rules.length > 0 && rules.every((r) => r.selected)

    const handleSave = useCallback(() => {
        const selected = rules.filter((r) => r.selected)
        onSave(selected)
        setRules((prev) => prev.map((r) => ({ ...r, selected: false })))
        setSearchTerm('')
    }, [rules, onSave])

    const handleClose = useCallback(() => {
        setRules((prev) => prev.map((r) => ({ ...r, selected: false })))
        setSearchTerm('')
        onClose()
    }, [onClose])

    const columns: IDraggableColumn<ICommunicationRuleSelectable>[] = [
        {
            key: '_select',
            header: (
                <Checkbox checked={allSelected} onChange={toggleSelectAll} />
            ),
            width: '50px',
            render: (item: ICommunicationRuleSelectable) => (
                <Checkbox
                    checked={item.selected}
                    onChange={() => toggleSelect(item.id)}
                />
            ),
        },
        {
            key: 'ruleName',
            header: t('config.execution.commRule.ruleName', 'Rule Name'),
            sortable: true,
            minWidth: '140px',
            render: (item: ICommunicationRuleSelectable) => (
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.ruleName}
                </span>
            ),
        },
        {
            key: 'ruleType',
            header: t('config.execution.commRule.ruleType', 'Rule Type'),
            minWidth: '120px',
            render: (item: ICommunicationRuleSelectable) => (
                <span className="text-sm text-slate-600 dark:text-slate-300">
                    {item.ruleType}
                </span>
            ),
        },
        {
            key: 'condition',
            header: t('config.execution.commRule.condition', 'Condition'),
            minWidth: '180px',
            render: (item: ICommunicationRuleSelectable) => (
                <span className="text-sm text-slate-600 dark:text-slate-300">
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
            minWidth: '200px',
            render: (item: ICommunicationRuleSelectable) => (
                <ChannelBadges channels={item.channels} />
            ),
        },
        {
            key: 'actions',
            header: '',
            width: '50px',
            render: () => (
                <IconButton
                    icon={<MoreVertical className="w-4 h-4" />}
                    variant="ghost"
                    size="sm"
                    aria-label="More actions"
                    onClick={() => {}}
                />
            ),
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t(
                'config.execution.commRule.chooseExistingTitle',
                'Choose from existing communication rules'
            )}
            size="3xl"
            showCloseButton={false}
            className="max-h-screen"
            customHeader={
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {t(
                            'config.execution.commRule.chooseExistingTitle',
                            'Choose from existing communication rules'
                        )}
                    </h3>
                    <div className="w-48">
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t('common.search', 'Search')}
                            size="sm"
                            leftIcon={<Search className="w-4 h-4" />}
                        />
                    </div>
                </div>
            }
            footer={
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>&lt;Transaction Name&gt;</span>
                        <span>&gt;</span>
                        <span>Communication</span>
                        <span>&gt;</span>
                        <span>Select from existing communication rules</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleClose}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSave}
                        >
                            {t(
                                'config.execution.commRule.saveChanges',
                                'Save Changes'
                            )}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-2">
                <DraggableTable<ICommunicationRuleSelectable>
                    data={filteredRules}
                    columns={columns}
                    keyExtractor={(item) => item.id}
                    config={{
                        enableDragDrop: false,
                        enableSearch: false,
                        enablePagination: false,
                        enableSort: true,
                    }}
                    emptyMessage={t(
                        'config.execution.commRule.noExistingRules',
                        'No existing communication rules found'
                    )}
                />

                {selectedCount > 0 && (
                    <div className="flex items-center justify-end rounded-lg bg-slate-100 dark:bg-slate-700/50 px-4 py-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSave}
                        >
                            {t(
                                'config.execution.commRule.addSelectedToCurrent',
                                'Add Selected To Current Rules'
                            )}
                        </Button>
                    </div>
                )}
            </div>
        </Modal>
    )
}
