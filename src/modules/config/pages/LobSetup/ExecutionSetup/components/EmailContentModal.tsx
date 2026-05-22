import { useState, useMemo, useCallback, useRef } from 'react'
import {
    ArrowLeft,
    Info,
    Search,
    Bold,
    Italic,
    Heading1,
    Heading2,
    Quote,
    Link2,
    Image,
    List,
    ListOrdered,
    CheckCircle2,
    PlusCircle,
    Trash2,
    Upload,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { useTranslation } from '@/context/LanguageContext'
import type { IAttachmentItem, IEmailContentModalProps } from '../types'
import { KEYWORD_GROUPS, ROLE_OPTIONS, FONT_OPTIONS } from '../constants'

const MOCK_ATTACHMENTS: IAttachmentItem[] = [
    { id: '1', name: '<Attachment 1>', type: 'PDF', selected: false },
    { id: '2', name: '<Attachment 2>', type: 'JPG', selected: false },
    { id: '3', name: '<Attachment 3>', type: 'PDF', selected: false },
    { id: '4', name: '<Attachment 4>', type: 'JPG', selected: false },
    { id: '5', name: '<Attachment 5>', type: 'XLSX', selected: false },
    { id: '6', name: '<Attachment 6>', type: 'PDF', selected: false },
    { id: '7', name: '<Attachment 7>', type: 'PDF', selected: false },
]

// ============ COMPONENT ============

export function EmailContentModal({
    isOpen,
    onClose,
    onSave,
    ruleName,
}: IEmailContentModalProps) {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [subjectLine, setSubjectLine] = useState('')
    const [emailContent, setEmailContent] = useState('')
    const [sendTo, setSendTo] = useState('')
    const [ccTo, setCcTo] = useState('')
    const [font, setFont] = useState('Inter')
    const [isAttachmentsOpen, setIsAttachmentsOpen] = useState(false)
    const [attachments, setAttachments] =
        useState<IAttachmentItem[]>(MOCK_ATTACHMENTS)
    const [addedAttachments, setAddedAttachments] = useState<IAttachmentItem[]>(
        []
    )
    const fileInputRef = useRef<HTMLInputElement>(null)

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
        setEmailContent((prev) => (prev ? `${prev} ${keyword}` : keyword))
    }, [])

    const toggleAttachment = useCallback((id: string) => {
        setAttachments((prev) =>
            prev.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a))
        )
    }, [])

    const handleFileUpload = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const files = e.target.files
            if (!files || files.length === 0) return
            const newAttachments: IAttachmentItem[] = Array.from(files).map(
                (file, idx) => {
                    const ext =
                        file.name.split('.').pop()?.toUpperCase() || 'PDF'
                    const fileType = (
                        ['PDF', 'JPG', 'JPEG', 'PNG'].includes(ext)
                            ? ext === 'JPEG' || ext === 'PNG'
                                ? 'JPG'
                                : ext
                            : ['XLSX', 'XLS', 'CSV'].includes(ext)
                              ? 'XLSX'
                              : 'PDF'
                    ) as IAttachmentItem['type']
                    return {
                        id: `upload-${Date.now()}-${idx}`,
                        name: file.name,
                        type: fileType,
                        selected: true,
                    }
                }
            )
            setAttachments((prev) => [...prev, ...newAttachments])
            if (fileInputRef.current) fileInputRef.current.value = ''
        },
        []
    )

    const handleAddToCommunication = useCallback(() => {
        const selected = attachments.filter((a) => a.selected)
        setAddedAttachments((prev) => {
            const existingIds = new Set(prev.map((a) => a.id))
            const newOnes = selected.filter((a) => !existingIds.has(a.id))
            return [...prev, ...newOnes]
        })
        setAttachments((prev) => prev.map((a) => ({ ...a, selected: false })))
        setIsAttachmentsOpen(false)
    }, [attachments])

    const removeAttachment = useCallback((id: string) => {
        setAddedAttachments((prev) => prev.filter((a) => a.id !== id))
    }, [])

    const resetForm = useCallback(() => {
        setSearchTerm('')
        setSubjectLine('')
        setEmailContent('')
        setSendTo('')
        setCcTo('')
        setFont('Inter')
        setAttachments(MOCK_ATTACHMENTS)
        setAddedAttachments([])
        setIsAttachmentsOpen(false)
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
        ? `Email Communication - ${ruleName}`
        : 'Email Communication'

    return (
        <>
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
                            <span>Email Content</span>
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
                <div className="flex gap-0 min-h-125">
                    {/* Left Panel — Keywords */}
                    <div className="w-60 shrink-0 border-r border-slate-200 dark:border-slate-700 p-4">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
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

                    {/* Middle Panel — Email Content */}
                    <div className="flex-1 p-5 space-y-4 border-r border-slate-200 dark:border-slate-700">
                        {/* Subject Line */}
                        <div className="space-y-2">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'config.execution.commRule.subjectLine',
                                    'Subject Line'
                                )}
                            </h4>
                            <Input
                                value={subjectLine}
                                onChange={(e) => setSubjectLine(e.target.value)}
                                placeholder={t(
                                    'config.execution.commRule.enterSubjectLine',
                                    'Enter subject line'
                                )}
                                size="sm"
                            />
                        </div>

                        {/* Email Content */}
                        <div className="space-y-2">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'config.execution.commRule.emailContent',
                                    'Email Content'
                                )}
                            </h4>
                            {/* Toolbar */}
                            <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-t-lg px-2 py-1.5 bg-slate-50 dark:bg-slate-800">
                                <div className="w-20">
                                    <Select
                                        value={font}
                                        onChange={(val) => setFont(String(val))}
                                        options={FONT_OPTIONS}
                                        size="sm"
                                    />
                                </div>
                                <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                                <IconButton
                                    icon={<Bold className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Bold"
                                    onClick={() => {}}
                                />
                                <IconButton
                                    icon={<Italic className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Italic"
                                    onClick={() => {}}
                                />
                                <IconButton
                                    icon={<Heading1 className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Heading 1"
                                    onClick={() => {}}
                                />
                                <IconButton
                                    icon={<Heading2 className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Heading 2"
                                    onClick={() => {}}
                                />
                                <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                                <IconButton
                                    icon={<Quote className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Quote"
                                    onClick={() => {}}
                                />
                                <IconButton
                                    icon={<Link2 className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Link"
                                    onClick={() => {}}
                                />
                                <IconButton
                                    icon={<Image className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Image"
                                    onClick={() => {}}
                                />
                                <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                                <IconButton
                                    icon={<List className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Bullet List"
                                    onClick={() => {}}
                                />
                                <IconButton
                                    icon={<ListOrdered className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Numbered List"
                                    onClick={() => {}}
                                />
                            </div>
                            {/* Editor area */}
                            <Textarea
                                value={emailContent}
                                onChange={(e) =>
                                    setEmailContent(e.target.value)
                                }
                                placeholder={t(
                                    'config.execution.commRule.emailContentPlaceholder',
                                    'Email content comes here'
                                )}
                                rows={12}
                            />
                        </div>
                    </div>

                    {/* Right Panel — Communications & Attachments */}
                    <div className="w-65 shrink-0 p-5 space-y-6">
                        <div className="space-y-4">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'config.execution.commRule.communications',
                                    'Communications'
                                )}
                            </h4>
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
                            <Select
                                label={t(
                                    'config.execution.commRule.ccTo',
                                    'CC to'
                                )}
                                value={ccTo}
                                onChange={(val) => setCcTo(String(val))}
                                options={ROLE_OPTIONS}
                                placeholder={t(
                                    'config.execution.commRule.selectRoles',
                                    'Select roles'
                                )}
                                size="sm"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {t(
                                        'config.execution.commRule.attachments',
                                        'Attachments'
                                    )}
                                </h4>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        e.preventDefault()
                                        setIsAttachmentsOpen(true)
                                    }}
                                >
                                    {addedAttachments.length > 0
                                        ? t(
                                              'config.execution.commRule.addMore',
                                              'Add More'
                                          )
                                        : t(
                                              'config.execution.commRule.add',
                                              'Add'
                                          )}
                                </Button>
                            </div>
                            {addedAttachments.length > 0 && (
                                <div className="space-y-2">
                                    {addedAttachments.map((attachment) => {
                                        const bgColor =
                                            attachment.type === 'PDF'
                                                ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                : attachment.type === 'JPG'
                                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                        return (
                                            <div
                                                key={attachment.id}
                                                className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 p-2.5"
                                            >
                                                <div
                                                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-[9px] font-bold shrink-0 ${bgColor}`}
                                                >
                                                    {attachment.type}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                                                        {attachment.name}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                                        View
                                                    </p>
                                                </div>
                                                <IconButton
                                                    icon={
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    }
                                                    variant="ghost"
                                                    size="sm"
                                                    aria-label="Remove"
                                                    onClick={() =>
                                                        removeAttachment(
                                                            attachment.id
                                                        )
                                                    }
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Attachments Master Sidebar — rendered with z-index above Modal */}
            {isAttachmentsOpen && (
                <div className="fixed inset-0" style={{ zIndex: 10001 }}>
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-slate-900/30 dark:bg-black/50"
                        onClick={() => setIsAttachmentsOpen(false)}
                    />
                    {/* Panel */}
                    <div className="absolute top-0 right-0 h-full w-85 bg-white dark:bg-slate-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        {/* Header */}
                        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
                            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'config.execution.commRule.attachmentsMaster',
                                    'Attachments Master'
                                )}
                            </h3>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Upload className="w-3.5 h-3.5" />}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                >
                                    {t(
                                        'config.execution.commRule.upload',
                                        'Upload'
                                    )}
                                </Button>
                                <IconButton
                                    icon={
                                        <span className="text-lg">&times;</span>
                                    }
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Close"
                                    onClick={() => setIsAttachmentsOpen(false)}
                                />
                            </div>
                        </div>
                        {/* Hidden file input */}
                        <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.csv,.doc,.docx"
                            multiple
                            onChange={handleFileUpload}
                        />
                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {attachments.map((attachment) => {
                                const bgColor =
                                    attachment.type === 'PDF'
                                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                        : attachment.type === 'JPG'
                                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                return (
                                    <div
                                        key={attachment.id}
                                        className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        onClick={() =>
                                            toggleAttachment(attachment.id)
                                        }
                                    >
                                        <div
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center text-[10px] font-bold ${bgColor}`}
                                        >
                                            {attachment.type}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {attachment.name}
                                            </p>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-xs text-primary-600 dark:text-primary-400 hover:underline p-0 h-auto"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    fileInputRef.current?.click()
                                                }}
                                            >
                                                View
                                            </Button>
                                        </div>
                                        {attachment.selected ? (
                                            <CheckCircle2 className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
                                        ) : (
                                            <PlusCircle
                                                className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0 hover:text-primary-500"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    fileInputRef.current?.click()
                                                }}
                                            />
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                        {/* Footer */}
                        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                variant="primary"
                                size="sm"
                                className="w-full"
                                onClick={handleAddToCommunication}
                            >
                                {t(
                                    'config.execution.commRule.addToCommunication',
                                    'Add To Communication'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
