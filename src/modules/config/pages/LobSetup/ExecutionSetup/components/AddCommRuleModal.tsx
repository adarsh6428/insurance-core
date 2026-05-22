import { useState, useMemo, useCallback, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { ArrowLeft, Info, Search } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    RHFTextInput,
    RHFDropdown,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { RadioButton } from '@/components/ui/RadioButton'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { useTranslation } from '@/context/LanguageContext'
import { EmailContentModal } from './EmailContentModal'
import { SmsContentModal } from './SmsContentModal'
import type { IAddCommRuleModalProps } from '../types'
import {
    KEYWORD_GROUPS,
    FREQUENCY_OPTIONS,
    CHANNELS,
    TRIGGER_OPTIONS,
} from '../constants'

// ============ COMPONENT ============

export function AddCommRuleModal({
    isOpen,
    onClose,
    onSave,
}: IAddCommRuleModalProps) {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [triggerType, setTriggerType] = useState('rule-based')
    const [selectedChannels, setSelectedChannels] = useState<Set<string>>(
        new Set()
    )
    const [isEmailContentOpen, setIsEmailContentOpen] = useState(false)
    const [isSmsContentOpen, setIsSmsContentOpen] = useState(false)
    const [isWhatsAppContentOpen, setIsWhatsAppContentOpen] = useState(false)

    const DEFAULT_VALUES = { ruleName: '', frequency: '', condition: '' }
    const form = useForm({ defaultValues: DEFAULT_VALUES })

    useEffect(() => {
        if (isOpen) {
            form.reset(DEFAULT_VALUES)
            setSearchTerm('')
            setTriggerType('rule-based')
            setSelectedChannels(new Set())
        }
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

    const toggleChannel = useCallback((channelId: string) => {
        setSelectedChannels((prev) => {
            if (prev.has(channelId)) return new Set()
            return new Set([channelId])
        })
    }, [])

    const onValid = useCallback(
        (data: typeof DEFAULT_VALUES) => {
            onSave({
                ruleName: data.ruleName,
                ruleType:
                    triggerType === 'rule-based'
                        ? 'System based'
                        : 'Trigger based',
                frequency: data.frequency,
                condition: data.condition,
                channels: Array.from(selectedChannels),
            })
            form.reset(DEFAULT_VALUES)
            setSearchTerm('')
            setTriggerType('rule-based')
            setSelectedChannels(new Set())
        },
        [triggerType, selectedChannels, onSave, form]
    )

    const handleClose = useCallback(() => {
        form.reset(DEFAULT_VALUES)
        setSearchTerm('')
        setTriggerType('rule-based')
        setSelectedChannels(new Set())
        onClose()
    }, [onClose, form])

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={handleClose}
                title={t(
                    'config.execution.commRule.addNewTitle',
                    'New Communication Rule'
                )}
                size="3xl"
                showCloseButton={false}
                customHeader={
                    <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                        <IconButton
                            icon={<ArrowLeft className="w-5 h-5" />}
                            variant="ghost"
                            size="sm"
                            aria-label="Go back"
                            onClick={handleClose}
                        />
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'config.execution.commRule.addNewTitle',
                                'New Communication Rule'
                            )}
                        </h3>
                    </div>
                }
                footer={
                    <div className="flex justify-end gap-3">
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
                            onClick={form.handleSubmit(onValid)}
                        >
                            {t(
                                'config.execution.commRule.saveCommRule',
                                'Save Communication Rule'
                            )}
                        </Button>
                    </div>
                }
            >
                <div className="flex gap-6 min-h-112.5">
                    {/* Left Panel — Keywords */}
                    <div className="w-70 shrink-0 border-r border-slate-200 dark:border-slate-700 pr-6">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                            {t(
                                'config.execution.commRule.keywords',
                                'Keywords'
                            )}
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
                                                    handleKeywordClick(
                                                        item.label
                                                    )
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
                    <div className="flex-1 space-y-5">
                        {/* Communication Trigger */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {t(
                                    'config.execution.commRule.communicationTrigger',
                                    'Communication Trigger'
                                )}
                            </label>
                            <RadioButton
                                options={TRIGGER_OPTIONS}
                                value={triggerType}
                                onChange={setTriggerType}
                                className="[&>button]:flex-1"
                            />
                        </div>

                        {/* Rule Name + Frequency */}
                        <FormProvider {...form}>
                            <div className="grid grid-cols-2 gap-4">
                                <RHFTextInput
                                    name="ruleName"
                                    label={t(
                                        'config.execution.commRule.ruleName',
                                        'Rule Name'
                                    )}
                                    placeholder={t(
                                        'config.execution.commRule.enterRuleName',
                                        'Enter rule name'
                                    )}
                                    size="sm"
                                />
                                <RHFDropdown
                                    name="frequency"
                                    label={t(
                                        'config.execution.commRule.frequency',
                                        'Frequency'
                                    )}
                                    options={FREQUENCY_OPTIONS}
                                    placeholder={t(
                                        'config.execution.commRule.chooseFrequency',
                                        'Choose frequency'
                                    )}
                                    size="sm"
                                />
                            </div>

                            {/* Condition */}
                            <RHFTextarea
                                name="condition"
                                label={t(
                                    'config.execution.commRule.condition',
                                    'Condition'
                                )}
                                placeholder={t(
                                    'config.execution.commRule.defineCondition',
                                    'Define condition'
                                )}
                                rows={4}
                            />
                        </FormProvider>

                        {/* Communication Channels */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {t(
                                    'config.execution.commRule.communicationChannels',
                                    'Communication Channels'
                                )}
                            </label>
                            <div className="grid grid-cols-3 gap-3">
                                {CHANNELS.map((channel) => {
                                    const isSelected = selectedChannels.has(
                                        channel.id
                                    )
                                    return (
                                        <div
                                            key={channel.id}
                                            className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                                                isSelected
                                                    ? 'border-slate-900 dark:border-slate-100 bg-white dark:bg-slate-800'
                                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50'
                                            }`}
                                            onClick={() =>
                                                toggleChannel(channel.id)
                                            }
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {channel.label}
                                                </span>
                                                <Checkbox
                                                    checked={isSelected}
                                                    onChange={() =>
                                                        toggleChannel(
                                                            channel.id
                                                        )
                                                    }
                                                />
                                            </div>
                                            <Button
                                                variant={
                                                    isSelected
                                                        ? 'primary'
                                                        : 'ghost'
                                                }
                                                size="sm"
                                                disabled={!isSelected}
                                                className="text-xs"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    if (isSelected) {
                                                        if (
                                                            channel.id ===
                                                            'email'
                                                        )
                                                            setIsEmailContentOpen(
                                                                true
                                                            )
                                                        if (
                                                            channel.id === 'sms'
                                                        )
                                                            setIsSmsContentOpen(
                                                                true
                                                            )
                                                        if (
                                                            channel.id ===
                                                            'whatsapp'
                                                        )
                                                            setIsWhatsAppContentOpen(
                                                                true
                                                            )
                                                    }
                                                }}
                                            >
                                                {t(
                                                    'config.execution.commRule.addContent',
                                                    'Add Content'
                                                )}
                                            </Button>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Email Content Modal — rendered outside parent Modal */}
            <EmailContentModal
                isOpen={isEmailContentOpen}
                onClose={() => setIsEmailContentOpen(false)}
                onSave={() => setIsEmailContentOpen(false)}
                ruleName={form.getValues('ruleName') || undefined}
            />

            {/* SMS Content Modal — rendered outside parent Modal */}
            <SmsContentModal
                isOpen={isSmsContentOpen}
                onClose={() => setIsSmsContentOpen(false)}
                onSave={() => setIsSmsContentOpen(false)}
                ruleName={form.getValues('ruleName') || undefined}
            />

            {/* WhatsApp Content Modal — rendered outside parent Modal */}
            <SmsContentModal
                isOpen={isWhatsAppContentOpen}
                onClose={() => setIsWhatsAppContentOpen(false)}
                onSave={() => setIsWhatsAppContentOpen(false)}
                ruleName={form.getValues('ruleName') || undefined}
                channelName="WhatsApp"
            />
        </>
    )
}
