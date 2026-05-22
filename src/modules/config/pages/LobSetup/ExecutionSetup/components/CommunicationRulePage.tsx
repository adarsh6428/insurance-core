import { useState, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, MoreVertical, Plus } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type { ICommunicationRuleSelectable, IChannelBadge } from '../types'
import { ChooseExistingCommRuleModal } from './ChooseExistingCommRuleModal'
import { AddCommRuleModal } from './AddCommRuleModal'

// ============ MOCK DATA ============

const MOCK_COMMUNICATION_RULES: ICommunicationRuleSelectable[] = [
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
            { name: 'Email (Pending)', status: 'pending' },
            { name: 'WhatsApp (Pending)', status: 'pending' },
        ],
        selected: false,
    },
    {
        id: '3',
        ruleName: 'Renewal 10',
        ruleType: 'System based',
        condition: '10 days before renewal',
        channels: [
            { name: 'Email (Pending)', status: 'pending' },
            { name: 'WhatsApp (Pending)', status: 'pending' },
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
            { name: 'Email (Pending)', status: 'pending' },
            { name: 'WhatsApp', status: 'active' },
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
            { name: 'WhatsApp (Pending)', status: 'pending' },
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

export function CommunicationRulePage() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()

    const [rules, setRules] = useState<ICommunicationRuleSelectable[]>(() => {
        const state = location.state as {
            existingRules?: ICommunicationRuleSelectable[]
        } | null
        if (state?.existingRules && state.existingRules.length > 0) {
            return state.existingRules.map((r) => ({ ...r, selected: false }))
        }
        return MOCK_COMMUNICATION_RULES
    })
    const [isChooseExistingOpen, setIsChooseExistingOpen] = useState(false)
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)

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

    const handleAddRule = useCallback(
        (data: {
            ruleName: string
            ruleType: string
            frequency: string
            condition: string
            channels: string[]
        }) => {
            const newRule: ICommunicationRuleSelectable = {
                id: `new-${Date.now()}`,
                ruleName: data.ruleName,
                ruleType: data.ruleType,
                condition: data.condition,
                channels: data.channels.map((ch) => ({
                    name: ch.charAt(0).toUpperCase() + ch.slice(1),
                    status: 'pending' as const,
                })),
                selected: false,
            }
            setRules((prev) => [...prev, newRule])
            setIsAddModalOpen(false)
        },
        []
    )

    const handleChooseExisting = useCallback(
        (selected: ICommunicationRuleSelectable[]) => {
            const savedRules = selected.map((r) => ({
                id: r.id,
                ruleName: r.ruleName,
                ruleType: r.ruleType,
                condition: r.condition,
                channels: r.channels,
            }))
            setIsChooseExistingOpen(false)
            navigate('/config/execution-setup', {
                state: { communicationRules: savedRules },
            })
        },
        [navigate]
    )

    const allSelected = rules.length > 0 && rules.every((r) => r.selected)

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
            minWidth: '160px',
            render: (item: ICommunicationRuleSelectable) => (
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.ruleName}
                </span>
            ),
        },
        {
            key: 'ruleType',
            header: t('config.execution.commRule.ruleType', 'Rule Type'),
            minWidth: '140px',
            render: (item: ICommunicationRuleSelectable) => (
                <span className="text-sm text-slate-600 dark:text-slate-300">
                    {item.ruleType}
                </span>
            ),
        },
        {
            key: 'condition',
            header: t('config.execution.commRule.condition', 'Condition'),
            minWidth: '200px',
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
            minWidth: '250px',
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
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft className="w-5 h-5" />}
                        variant="ghost"
                        aria-label="Go back"
                        onClick={() => navigate(-1)}
                    />
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {t(
                            'config.execution.commRule.pageTitle',
                            'Listing Header'
                        )}
                    </h1>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsChooseExistingOpen(true)}
                    >
                        {t(
                            'config.execution.commRule.chooseExisting',
                            'Choose from existing'
                        )}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => setIsAddModalOpen(true)}
                    >
                        {t(
                            'config.execution.commRule.addNew',
                            'Add New Communication Rule'
                        )}
                    </Button>
                </div>
            </div>

            {/* Table */}
            <div className="p-6">
                <DraggableTable<ICommunicationRuleSelectable>
                    data={rules}
                    columns={columns}
                    keyExtractor={(item) => item.id}
                    config={{
                        enableDragDrop: false,
                        enableSearch: false,
                        enablePagination: false,
                        enableSort: true,
                    }}
                    emptyMessage={t(
                        'config.execution.commRule.noRules',
                        'No communication rules configured'
                    )}
                />
            </div>

            {/* Footer */}
            <div className="fixed bottom-0 left-0 right-0 flex justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(-1)}
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                        const savedRules = rules.map(
                            ({
                                id,
                                ruleName,
                                ruleType,
                                condition,
                                channels,
                            }) => ({
                                id,
                                ruleName,
                                ruleType,
                                condition,
                                channels,
                            })
                        )
                        navigate('/config/execution-setup', {
                            state: { communicationRules: savedRules },
                        })
                    }}
                >
                    {t('config.execution.commRule.saveSetup', 'Save Setup')}
                </Button>
            </div>

            {/* Add New Communication Rule Modal */}
            <AddCommRuleModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={handleAddRule}
            />

            {/* Choose from Existing Modal */}
            <ChooseExistingCommRuleModal
                isOpen={isChooseExistingOpen}
                onClose={() => setIsChooseExistingOpen(false)}
                onSave={handleChooseExisting}
            />
        </div>
    )
}
