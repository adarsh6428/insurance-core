import { useState, useMemo, useCallback, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { Info, Search } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { RHFDropdown, RHFTextarea } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type { IAddBatchRuleModalProps } from '../types'
import { KEYWORD_GROUPS, FREQUENCY_OPTIONS, TABLE_OPTIONS } from '../constants'

const DEFAULT_VALUES = {
    frequency: '',
    table: '',
    condition: '',
}

// ============ COMPONENT ============

export function AddBatchRuleModal({
    isOpen,
    onClose,
    onSave,
}: IAddBatchRuleModalProps) {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')

    const form = useForm({ defaultValues: DEFAULT_VALUES })

    useEffect(() => {
        if (isOpen) form.reset(DEFAULT_VALUES)
    }, [isOpen, form])

    const filteredGroups = useMemo(() => {
        if (!searchTerm) return KEYWORD_GROUPS
        const lower = searchTerm.toLowerCase()
        return KEYWORD_GROUPS.map((group) => ({
            ...group,
            items: group.items.filter((item) =>
                item.label.toLowerCase().includes(lower)
            ),
        })).filter((group) => group.items.length > 0)
    }, [searchTerm])

    const handleKeywordClick = useCallback(
        (keyword: string) => {
            const current = form.getValues('condition')
            form.setValue(
                'condition',
                current ? `${current} ${keyword}` : keyword
            )
        },
        [form]
    )

    const onValid = useCallback(
        (data: typeof DEFAULT_VALUES) => {
            onSave(data)
            setSearchTerm('')
            form.reset(DEFAULT_VALUES)
        },
        [onSave, form]
    )

    const handleClose = useCallback(() => {
        setSearchTerm('')
        form.reset(DEFAULT_VALUES)
        onClose()
    }, [onClose, form])

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t(
                'config.execution.batchRule.addNewTitle',
                'Add New Batch Rule'
            )}
            size="xl"
            showCloseButton
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" size="sm" onClick={handleClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={form.handleSubmit(onValid)}
                    >
                        {t(
                            'config.execution.batchRule.saveBatchRule',
                            'Save Batch Rule'
                        )}
                    </Button>
                </div>
            }
        >
            <div className="flex gap-6 min-h-100">
                {/* Left Panel — Keywords */}
                <div className="w-70 shrink-0 border-r border-slate-200 dark:border-slate-700 pr-6">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                        {t('config.execution.batchRule.keywords', 'Keywords')}
                    </h4>
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t('common.search', 'Search')}
                        size="sm"
                        leftIcon={<Search className="w-4 h-4" />}
                    />
                    <div className="mt-4 space-y-4 max-h-80 overflow-y-auto">
                        {filteredGroups.map((group) => (
                            <div key={group.name}>
                                <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                                    {group.name}
                                </h5>
                                <div className="space-y-1">
                                    {group.items.map((item, idx) => (
                                        <Button
                                            key={`${group.name}-${idx}`}
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleKeywordClick(item.label)
                                            }
                                            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300"
                                        >
                                            <span>{item.label}</span>
                                            <Info className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Panel — Form */}
                <FormProvider {...form}>
                    <div className="flex-1 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <RHFDropdown
                                name="frequency"
                                label={t(
                                    'config.execution.batchRule.frequency',
                                    'Frequency'
                                )}
                                options={FREQUENCY_OPTIONS}
                                placeholder={t(
                                    'config.execution.batchRule.chooseFrequency',
                                    'Choose frequency'
                                )}
                                size="sm"
                            />
                            <RHFDropdown
                                name="table"
                                label={t(
                                    'config.execution.batchRule.table',
                                    'Table'
                                )}
                                options={TABLE_OPTIONS}
                                placeholder={t(
                                    'config.execution.batchRule.chooseTable',
                                    'Choose table'
                                )}
                                size="sm"
                            />
                        </div>
                        <RHFTextarea
                            name="condition"
                            label={t(
                                'config.execution.batchRule.condition',
                                'Condition'
                            )}
                            placeholder={t(
                                'config.execution.batchRule.defineCondition',
                                'Define condition'
                            )}
                            rows={8}
                        />
                    </div>
                </FormProvider>
            </div>
        </Modal>
    )
}
