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
import { AddBatchRuleModal } from './AddBatchRuleModal'
import { ChooseExistingBatchRuleModal } from './ChooseExistingBatchRuleModal'
import type { IBatchRuleSelectable } from '../types'

// ============ MOCK DATA ============

const MOCK_BATCH_RULES: IBatchRuleSelectable[] = [
    {
        id: '1',
        table: 'Proposal_Table',
        frequency: 'Monthly',
        condition:
            'Claim_Decision="Accepted" AND claim _status="Pending" AND Policy_Coverage_ID',
        selected: false,
    },
    {
        id: '2',
        table: 'Policy_Master',
        frequency: 'Monthly',
        condition: 'PaidtoDate=Today AND PolicyStatus = Inforce',
        selected: false,
    },
    {
        id: '3',
        table: 'Claim_Master',
        frequency: 'Monthly',
        condition: 'Transaction ID = TL006 AND Status = Pending',
        selected: false,
    },
    {
        id: '4',
        table: 'Policy_Schedule',
        frequency: 'Annually',
        condition:
            'Claim_Decision="Accepted" AND claim_status="Pending" AND Policy_Coverage_ID',
        selected: false,
    },
    {
        id: '5',
        table: 'Claim_Master',
        frequency: 'Annually',
        condition:
            'PaidtoDate <=Today AND PolicyStatus = Inforce AND PolicySuspense > 0',
        selected: false,
    },
]

// ============ COMPONENT ============

export function BatchRulePage() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()

    const [rules, setRules] = useState<IBatchRuleSelectable[]>(() => {
        const state = location.state as {
            existingRules?: IBatchRuleSelectable[]
        } | null
        if (state?.existingRules && state.existingRules.length > 0) {
            return state.existingRules.map((r) => ({ ...r, selected: false }))
        }
        return MOCK_BATCH_RULES
    })
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isChooseExistingOpen, setIsChooseExistingOpen] = useState(false)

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
        (data: { frequency: string; table: string; condition: string }) => {
            const newRule: IBatchRuleSelectable = {
                id: `new-${Date.now()}`,
                table: data.table,
                frequency: data.frequency,
                condition: data.condition,
                selected: false,
            }
            setRules((prev) => [...prev, newRule])
            setIsAddModalOpen(false)
        },
        []
    )

    const handleChooseExisting = useCallback(
        (
            selected: { table: string; frequency: string; condition: string }[]
        ) => {
            const savedRules = selected.map((r, idx) => ({
                id: `existing-${Date.now()}-${idx}`,
                table: r.table,
                frequency: r.frequency,
                condition: r.condition,
            }))
            setIsChooseExistingOpen(false)
            navigate('/config/execution-setup', {
                state: { batchRules: savedRules },
            })
        },
        [navigate]
    )

    const allSelected = rules.length > 0 && rules.every((r) => r.selected)

    const columns: IDraggableColumn<IBatchRuleSelectable>[] = [
        {
            key: '_select',
            header: (
                <Checkbox checked={allSelected} onChange={toggleSelectAll} />
            ),
            width: '50px',
            render: (item: IBatchRuleSelectable) => (
                <Checkbox
                    checked={item.selected}
                    onChange={() => toggleSelect(item.id)}
                />
            ),
        },
        {
            key: 'table',
            header: t('config.execution.batchRule.table', 'Table'),
            sortable: true,
            minWidth: '160px',
            render: (item: IBatchRuleSelectable) => (
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.table}
                </span>
            ),
        },
        {
            key: 'frequency',
            header: t('config.execution.batchRule.frequency', 'Frequency'),
            minWidth: '120px',
            render: (item: IBatchRuleSelectable) => (
                <span className="text-sm text-slate-600 dark:text-slate-300">
                    {item.frequency}
                </span>
            ),
        },
        {
            key: 'condition',
            header: t('config.execution.batchRule.condition', 'Condition'),
            minWidth: '300px',
            render: (item: IBatchRuleSelectable) => (
                <span className="text-sm text-slate-600 dark:text-slate-300">
                    {item.condition}
                </span>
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
                            'config.execution.batchRule.pageTitle',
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
                            'config.execution.batchRule.chooseExisting',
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
                            'config.execution.batchRule.addNew',
                            'Add New Batch Rule'
                        )}
                    </Button>
                </div>
            </div>

            {/* Table */}
            <div className="p-6">
                <DraggableTable<IBatchRuleSelectable>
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
                        'config.execution.batchRule.noRules',
                        'No batch rules configured'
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
                            ({ id, table, frequency, condition }) => ({
                                id,
                                table,
                                frequency,
                                condition,
                            })
                        )
                        navigate('/config/execution-setup', {
                            state: { batchRules: savedRules },
                        })
                    }}
                >
                    {t('config.execution.batchRule.saveSetup', 'Save Setup')}
                </Button>
            </div>

            {/* Add New Batch Rule Modal */}
            <AddBatchRuleModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={handleAddRule}
            />

            {/* Choose from Existing Modal */}
            <ChooseExistingBatchRuleModal
                isOpen={isChooseExistingOpen}
                onClose={() => setIsChooseExistingOpen(false)}
                onSave={handleChooseExisting}
            />
        </div>
    )
}
