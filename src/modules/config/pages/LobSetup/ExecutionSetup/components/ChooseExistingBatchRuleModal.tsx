import { useState, useMemo, useCallback } from 'react'
import { PlusCircle, Search } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IBatchRuleSelectable,
    IChooseExistingBatchRuleModalProps,
} from '../types'

// ============ MOCK DATA ============

const MOCK_EXISTING_RULES: IBatchRuleSelectable[] = [
    {
        id: '1',
        table: 'Policy_Master',
        frequency: 'Monthly',
        condition: 'PaidtoDate=Today AND PolicyStatus = Inforce',
        selected: false,
    },
    {
        id: '2',
        table: 'Claim_Master',
        frequency: 'Monthly',
        condition: 'Transaction ID = TL006 AND Status = Pending',
        selected: false,
    },
    {
        id: '3',
        table: 'Proposal_Table',
        frequency: 'Monthly',
        condition:
            'Claim_Decision="Accepted" AND claim _status="Pending" AND Policy_Coverage_ID',
        selected: false,
    },
    {
        id: '4',
        table: 'Policy_Master',
        frequency: 'Monthly',
        condition: 'PaidtoDate=Today AND PolicyStatus = Inforce',
        selected: false,
    },
    {
        id: '5',
        table: 'Claim_Master',
        frequency: 'Monthly',
        condition: 'Transaction ID = TL006 AND Status = Pending',
        selected: false,
    },
    {
        id: '6',
        table: 'Policy_Schedule',
        frequency: 'Annually',
        condition:
            'Claim_Decision="Accepted" AND claim_status="Pending" AND Policy_Coverage_ID',
        selected: false,
    },
    {
        id: '7',
        table: 'Proposal_Table',
        frequency: 'Monthly',
        condition:
            'Claim_Decision="Accepted" AND claim _status="Pending" AND Policy_Coverage_ID',
        selected: false,
    },
    {
        id: '8',
        table: 'Policy_Schedule',
        frequency: 'Annually',
        condition:
            'Claim_Decision="Accepted" AND claim_status="Pending" AND Policy_Coverage_ID',
        selected: false,
    },
    {
        id: '9',
        table: 'Claim_Master',
        frequency: 'Annually',
        condition:
            'PaidtoDate <=Today AND PolicyStatus = Inforce AND PolicySuspense > 0',
        selected: false,
    },
]

// ============ COMPONENT ============

export function ChooseExistingBatchRuleModal({
    isOpen,
    onClose,
    onSave,
}: IChooseExistingBatchRuleModalProps) {
    const { t } = useTranslation()
    const [rules, setRules] =
        useState<IBatchRuleSelectable[]>(MOCK_EXISTING_RULES)
    const [searchTerm, setSearchTerm] = useState('')

    const filteredRules = useMemo(() => {
        if (!searchTerm) return rules
        const lower = searchTerm.toLowerCase()
        return rules.filter(
            (r) =>
                r.table.toLowerCase().includes(lower) ||
                r.condition.toLowerCase().includes(lower) ||
                r.frequency.toLowerCase().includes(lower)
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
        onSave(
            selected.map((r) => ({
                table: r.table,
                frequency: r.frequency,
                condition: r.condition,
            }))
        )
        setRules((prev) => prev.map((r) => ({ ...r, selected: false })))
    }, [rules, onSave])

    const handleClose = useCallback(() => {
        setRules((prev) => prev.map((r) => ({ ...r, selected: false })))
        onClose()
    }, [onClose])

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
                <PlusCircle className="w-5 h-5 text-slate-400 dark:text-slate-500" />
            ),
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t(
                'config.execution.batchRule.chooseExistingTitle',
                'Choose from existing batch rules'
            )}
            size="3xl"
            showCloseButton={false}
            className="max-h-screen"
            customHeader={
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {t(
                            'config.execution.batchRule.chooseExistingTitle',
                            'Choose from existing batch rules'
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
                        <span>Execution</span>
                        <span>&gt;</span>
                        <span>Select from existing batch rules</span>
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
                                'config.execution.batchRule.saveChanges',
                                'Save Changes'
                            )}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-2">
                <DraggableTable<IBatchRuleSelectable>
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
                        'config.execution.batchRule.noExistingRules',
                        'No existing batch rules found'
                    )}
                />

                {/* Floating action bar when items selected */}
                {selectedCount > 0 && (
                    <div className="flex items-center justify-end rounded-lg bg-slate-100 dark:bg-slate-700/50 px-4 py-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSave}
                        >
                            {t(
                                'config.execution.batchRule.addSelectedToCurrent',
                                'Add Selected To Current Batches'
                            )}
                        </Button>
                    </div>
                )}
            </div>
        </Modal>
    )
}
