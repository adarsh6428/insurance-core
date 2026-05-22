import { useState, useMemo, useCallback } from 'react'
import { ArrowLeft, Info, Search } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'

import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { useTranslation } from '@/context/LanguageContext'
import type { ISmsContentModalProps } from '../types'
import { KEYWORD_GROUPS, ROLE_OPTIONS } from '../constants'

// ============ COMPONENT ============

export function SmsContentModal({
    isOpen,
    onClose,
    onSave,
    ruleName,
    channelName = 'SMS',
}: ISmsContentModalProps) {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [smsContent, setSmsContent] = useState('')
    const [sendTo, setSendTo] = useState('')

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

    const handleKeywordClick = useCallback((keyword: string) => {
        setSmsContent((prev) => (prev ? `${prev} ${keyword}` : keyword))
    }, [])

    const resetForm = useCallback(() => {
        setSearchTerm('')
        setSmsContent('')
        setSendTo('')
    }, [])

    const handleSave = useCallback(() => {
        onSave()
        resetForm()
    }, [onSave, resetForm])

    const handleClose = useCallback(() => {
        resetForm()
        onClose()
    }, [onClose, resetForm])

    const title = ruleName
        ? `${channelName} Communication - ${ruleName}`
        : `${channelName} Communication`

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={title}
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
                        {title}
                    </h3>
                </div>
            }
            footer={
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>&lt;Transaction Name&gt;</span>
                        <span>&gt;</span>
                        <span>Communication Rules</span>
                        <span>&gt;</span>
                        <span>Setup New Rule</span>
                        <span>&gt;</span>
                        <span>{channelName} Content</span>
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
                                'config.execution.commRule.saveCommunicationDetails',
                                'Save Communication Details'
                            )}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="flex gap-0 min-h-100">
                {/* Left Panel — Keywords */}
                <div className="w-65 shrink-0 border-r border-slate-200 dark:border-slate-700 p-5">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                        {t('config.execution.commRule.keywords', 'Keywords')}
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

                {/* Right Panel — Content + Send To */}
                <div className="flex-1 p-5 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <Select
                            label={t(
                                'config.execution.commRule.sendTo',
                                'Send To'
                            )}
                            value={sendTo}
                            onChange={(val) => setSendTo(String(val))}
                            options={ROLE_OPTIONS}
                            placeholder={t(
                                'config.execution.commRule.selectRoles',
                                'Select roles'
                            )}
                            size="sm"
                        />
                    </div>

                    <Textarea
                        label={`${channelName} Content`}
                        value={smsContent}
                        onChange={(e) => setSmsContent(e.target.value)}
                        placeholder={`${channelName} content comes here`}
                        rows={12}
                    />
                </div>
            </div>
        </Modal>
    )
}
