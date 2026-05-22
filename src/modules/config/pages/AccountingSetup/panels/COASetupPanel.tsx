/**
 * COASetupPanel - Chart of Accounts Setup
 *
 * Three-step setup flow:
 * Step 1: COA Group Codes (COAGROUPCODE keyword values)
 * Step 2: COA Names / Components (COANAME keyword values with metadata)
 * Step 3: COA Group Mapping (COAConfig configuration setting - JSON mapping)
 *
 * Steps 1 & 2 use keyword APIs; Step 3 uses UpsertConfigurationSetting / DeleteConfigurationSetting.
 */

import React, { useState, useMemo, useEffect } from 'react'
import { useForm, FormProvider, useController } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    X,
    Tag,
    Hash,
    Puzzle,
    Link2,
    GripVertical,
    Lock,
} from 'lucide-react'
import { clsx } from 'clsx'
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
    arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import {
    Button,
    Modal,
    Badge,
    Input,
    ConfirmModal,
    Table,
    type Column,
} from '@/components/ui'
import { Select } from '@/components/ui/form-inputs/Select'
import { useFeedback } from '@/components/ui/feedback'
import { IdCell } from '@/components/ui/TableCells'
import {
    useMasterKeywordOptions,
    useUpsertKeywordValues,
    useDeleteKeywordValues,
} from '@/hooks/queries'
import type {
    UpsertKeywordValueItem,
    KeywordOption,
} from '@/services/masterKeywordService'
import {
    useConfigSettings,
    useUpsertConfigurationSetting,
    useDeleteConfigurationSetting,
} from '@/services/configService'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { canModifyRow } from '../helpers'
import { StatusToggle } from './StatusToggle'
import {
    groupCodeSchema,
    type GroupCodeFormData,
    coaNameSchema,
    type COANameFormData,
} from '../../../schemas/coaSetup.schema'

// ============================================================================
// Types
// ============================================================================

interface COAGroupMapping {
    separator: string
    groups: Record<
        string,
        {
            sequence: string[]
            parametermapping: Record<string, string>
        }
    >
}

interface COAMappingEntry {
    coaName: string
    parameterMapping: string
}

/** Editing state for COA Group Code modal — carries ownership info for canModifyRow */
interface EditingGroupCode {
    id?: number
    value: string
    display: string
    description?: string
    status?: string
    regcode?: string
    companycode?: string
}

/** Editing state for COA Name modal — extends group code state with metadata fields */
interface EditingCoaName extends EditingGroupCode {
    codelength?: number
    defaultcode?: string
}

interface MappingRow {
    groupCode: string
    sequence: string[]
    parameterMapping: Record<string, string>
}

type ActiveSection = 'groupcodes' | 'coanames' | 'mapping'

// ============================================================================
// Shared Sub-Components
// ============================================================================

/** Action cell renderer for tables */
const ActionButtons: React.FC<{
    onEdit: () => void
    onDelete: () => void
    canModify: boolean
}> = ({ onEdit, onDelete, canModify }) => (
    <div className="flex items-center justify-end gap-0.5">
        {!canModify && (
            <Lock className="w-3 h-3 text-slate-400 shrink-0 mr-1" />
        )}
        <button
            onClick={(e) => {
                e.stopPropagation()
                onEdit()
            }}
            className="p-1.5 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
            title={canModify ? 'Edit' : 'Edit (creates override)'}
        >
            <Pencil className="w-3.5 h-3.5" />
        </button>
        {canModify && (
            <button
                onClick={(e) => {
                    e.stopPropagation()
                    onDelete()
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
            >
                <Trash2 className="w-3.5 h-3.5" />
            </button>
        )}
    </div>
)

/** Status indicator */
const StatusIndicator: React.FC<{ status?: string }> = ({
    status = 'ACTV',
}) => {
    const isActive = status === 'ACTV'
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 text-xs font-body',
                isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
            )}
        >
            <span
                className={clsx(
                    'w-1.5 h-1.5 rounded-full',
                    isActive
                        ? 'bg-emerald-500'
                        : 'bg-slate-400 dark:bg-slate-500'
                )}
            />
            {isActive ? 'Active' : 'Inactive'}
        </span>
    )
}

// ============================================================================
// Keyword Edit Modal (COA Group Codes)
// ============================================================================

interface KeywordEditModalProps {
    isOpen: boolean
    onClose: () => void
    title: string
    editingItem: {
        value: string
        display: string
        description?: string
        status?: string
    } | null
    onSave: (data: {
        keywordvalue: string
        keyworddisplay: string
        keyworddescription: string
        status: string
    }) => void
    isSaving: boolean
    isOverride?: boolean
}

const GROUP_CODE_DEFAULTS: GroupCodeFormData = {
    keywordvalue: '',
    keyworddisplay: '',
    keyworddescription: '',
    status: 'ACTV',
}

const KeywordEditModal: React.FC<KeywordEditModalProps> = ({
    isOpen,
    onClose,
    title,
    editingItem,
    onSave,
    isSaving,
    isOverride,
}) => {
    const { t } = useTranslation()
    const isEdit = !!editingItem

    const form = useForm<GroupCodeFormData>({
        resolver: zodResolver(groupCodeSchema),
        defaultValues: GROUP_CODE_DEFAULTS,
    })
    const { field: statusField } = useController({
        control: form.control,
        name: 'status',
    })

    useEffect(() => {
        if (isOpen) {
            form.reset({
                keywordvalue: editingItem?.value || '',
                keyworddisplay: editingItem?.display || '',
                keyworddescription: editingItem?.description || '',
                status: editingItem?.status || 'ACTV',
            })
        }
    }, [isOpen, editingItem, form])

    const onValid = (data: GroupCodeFormData) => onSave(data)

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={title}
            icon={<Hash className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {isOverride && (
                        <div className="flex items-center gap-2 p-2.5 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200/60 dark:border-amber-700/40 text-xs font-body text-amber-700 dark:text-amber-300">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {t(
                                'common.overrideNotice',
                                'Inherited entry. Saving creates a config override.'
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <RHFTextInput
                            name="keywordvalue"
                            label={t('coaSetup.code', 'Code')}
                            placeholder="e.g., GRP001"
                            required
                            disabled={isEdit}
                            transform={(v) =>
                                v.toUpperCase().replace(/[^A-Z0-9_]/g, '')
                            }
                        />
                        <RHFTextInput
                            name="keyworddisplay"
                            label={t('coaSetup.displayName', 'Display Name')}
                            placeholder="e.g., Standard Grouping"
                            required
                        />
                        <RHFTextInput
                            name="keyworddescription"
                            label={t('common.description', 'Description')}
                            placeholder={t(
                                'coaSetup.descriptionPlaceholder',
                                'Optional description'
                            )}
                        />
                        <StatusToggle
                            value={statusField.value}
                            onChange={statusField.onChange}
                            label={t('common.status', 'Status')}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            loading={isSaving}
                            onClick={form.handleSubmit(onValid)}
                        >
                            {isEdit
                                ? t('common.update', 'Update')
                                : t('common.save', 'Save')}
                        </Button>
                    </div>
                </div>
            </FormProvider>
        </Modal>
    )
}

// ============================================================================
// COA Name Edit Modal (with metadata: codelength + defaultcode)
// ============================================================================

interface COANameEditModalProps {
    isOpen: boolean
    onClose: () => void
    editingItem: {
        value: string
        display: string
        description?: string
        status?: string
        codelength?: number
        defaultcode?: string
    } | null
    onSave: (data: {
        keywordvalue: string
        keyworddisplay: string
        keyworddescription: string
        status: string
        metadata: { codelength: number; defaultcode: string }
    }) => void
    isSaving: boolean
    isOverride?: boolean
}

const COA_NAME_DEFAULTS: COANameFormData = {
    keywordvalue: '',
    keyworddisplay: '',
    keyworddescription: '',
    status: 'ACTV',
    codelength: '',
    defaultcode: '',
}

const COANameEditModal: React.FC<COANameEditModalProps> = ({
    isOpen,
    onClose,
    editingItem,
    onSave,
    isSaving,
    isOverride,
}) => {
    const { t } = useTranslation()
    const isEdit = !!editingItem

    const form = useForm<COANameFormData>({
        resolver: zodResolver(coaNameSchema),
        defaultValues: COA_NAME_DEFAULTS,
    })
    const { field: statusField } = useController({
        control: form.control,
        name: 'status',
    })

    useEffect(() => {
        if (isOpen) {
            form.reset({
                keywordvalue: editingItem?.value || '',
                keyworddisplay: editingItem?.display || '',
                keyworddescription: editingItem?.description || '',
                status: editingItem?.status || 'ACTV',
                codelength: editingItem?.codelength?.toString() || '',
                defaultcode: editingItem?.defaultcode || '',
            })
        }
    }, [isOpen, editingItem, form])

    // Auto-fill defaultcode with leading zeros when codelength changes
    useEffect(() => {
        const sub = form.watch((value, { name }) => {
            if (name === 'codelength') {
                const len = parseInt(value.codelength as string) || 0
                form.setValue('defaultcode', len > 0 ? '0'.repeat(len) : '')
            }
        })
        return () => sub.unsubscribe()
    }, [form])

    const onValid = (data: COANameFormData) =>
        onSave({
            keywordvalue: data.keywordvalue,
            keyworddisplay: data.keyworddisplay,
            keyworddescription: data.keyworddescription,
            status: data.status,
            metadata: {
                codelength: parseInt(data.codelength) || 0,
                defaultcode: data.defaultcode,
            },
        })

    const codelength = form.watch('codelength')
    const keyworddisplay = form.watch('keyworddisplay')
    const keywordvalue = form.watch('keywordvalue')
    const defaultcode = form.watch('defaultcode')

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={
                isEdit
                    ? t('coaSetup.coaNames.editTitle', 'Edit COA Name')
                    : t('coaSetup.coaNames.addTitle', 'New COA Name')
            }
            icon={<Tag className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {isOverride && (
                        <div className="flex items-center gap-2 p-2.5 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200/60 dark:border-amber-700/40 text-xs font-body text-amber-700 dark:text-amber-300">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {t(
                                'common.overrideNotice',
                                'Inherited entry. Saving creates a config override.'
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <RHFTextInput
                            name="keywordvalue"
                            label={t('coaSetup.code', 'Code')}
                            placeholder="e.g., OFFICE"
                            required
                            disabled={isEdit}
                            transform={(v) =>
                                v.toUpperCase().replace(/[^A-Z0-9_]/g, '')
                            }
                        />
                        <RHFTextInput
                            name="keyworddisplay"
                            label={t('coaSetup.displayName', 'Display Name')}
                            placeholder="e.g., Office"
                            required
                        />
                        <RHFTextInput
                            name="keyworddescription"
                            label={t('common.description', 'Description')}
                            placeholder={t(
                                'coaSetup.descriptionPlaceholder',
                                'Optional description'
                            )}
                        />
                        <StatusToggle
                            value={statusField.value}
                            onChange={statusField.onChange}
                            label={t('common.status', 'Status')}
                        />
                        <RHFTextInput
                            name="codelength"
                            label={t(
                                'coaSetup.coaNames.codeLength',
                                'Code Length'
                            )}
                            placeholder="e.g., 5"
                            transform={(v) => v.replace(/\D/g, '')}
                        />
                        <RHFTextInput
                            name="defaultcode"
                            label={t(
                                'coaSetup.coaNames.defaultCode',
                                'Default Code'
                            )}
                            placeholder="e.g., 00000"
                        />
                    </div>

                    {/* Preview */}
                    {codelength && defaultcode && (
                        <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                            <span className="text-[10px] font-body text-slate-400 uppercase tracking-wide shrink-0">
                                {t('coaSetup.coaNames.preview', 'Preview')}
                            </span>
                            <code className="text-xs font-mono text-slate-600 dark:text-slate-300">
                                {keyworddisplay || keywordvalue || '?'}:
                                <span className="ml-1 px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 rounded">
                                    {defaultcode}
                                </span>
                                <span className="ml-1 text-slate-400">
                                    ({codelength} chars)
                                </span>
                            </code>
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            loading={isSaving}
                            onClick={form.handleSubmit(onValid)}
                        >
                            {isEdit
                                ? t('common.update', 'Update')
                                : t('common.save', 'Save')}
                        </Button>
                    </div>
                </div>
            </FormProvider>
        </Modal>
    )
}

// ============================================================================
// Sortable Entry Row (for Mapping Modal)
// ============================================================================

interface SortableEntryProps {
    id: string
    idx: number
    entry: COAMappingEntry
    coaNameOptions: { value: string; label: string }[]
    usedCoaNames: Set<string>
    onEntryChange: (
        idx: number,
        field: keyof COAMappingEntry,
        value: string
    ) => void
    onRemove: (idx: number) => void
}

const SortableEntry: React.FC<SortableEntryProps> = ({
    id,
    idx,
    entry,
    coaNameOptions,
    usedCoaNames,
    onEntryChange,
    onRemove,
}) => {
    const { t } = useTranslation()
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={clsx(
                'grid grid-cols-[24px_28px_1fr_1fr_32px] gap-2 items-center px-2 py-1.5 rounded-lg border transition-all',
                isDragging
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-700 shadow-lg'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700/50'
            )}
        >
            <button
                type="button"
                className="cursor-grab active:cursor-grabbing p-0.5 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400 touch-none"
                {...attributes}
                {...listeners}
            >
                <GripVertical className="w-3.5 h-3.5" />
            </button>

            <span className="text-[10px] font-mono text-slate-400 text-center">
                {idx + 1}
            </span>

            <Select
                value={entry.coaName}
                onChange={(val) => onEntryChange(idx, 'coaName', val as string)}
                options={coaNameOptions.map((opt) => ({
                    value: opt.value,
                    label: `${opt.label} (${opt.value})`,
                    disabled:
                        usedCoaNames.has(opt.value) &&
                        opt.value !== entry.coaName,
                }))}
                placeholder={t('common.select', 'Select...')}
                size="sm"
            />

            <Input
                value={entry.parameterMapping}
                onChange={(e) =>
                    onEntryChange(idx, 'parameterMapping', e.target.value)
                }
                placeholder="@LEDGERCODE"
                size="sm"
            />

            <button
                type="button"
                onClick={() => onRemove(idx)}
                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md transition-colors"
            >
                <Trash2 className="w-3.5 h-3.5" />
            </button>
        </div>
    )
}

// ============================================================================
// Mapping Edit Modal
// ============================================================================

interface MappingEditModalProps {
    isOpen: boolean
    onClose: () => void
    editingGroupCode: string | null
    coaGroupOptions: { value: string; label: string }[]
    existingGroupCodes: string[]
    coaNameOptions: { value: string; label: string }[]
    initialData: {
        groupCode: string
        separator: string
        entries: COAMappingEntry[]
    } | null
    onSave: (data: {
        groupCode: string
        separator: string
        entries: COAMappingEntry[]
    }) => void
    isSaving: boolean
}

const MappingEditModal: React.FC<MappingEditModalProps> = ({
    isOpen,
    onClose,
    editingGroupCode,
    coaGroupOptions,
    existingGroupCodes,
    coaNameOptions,
    initialData,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()
    const isEdit = !!editingGroupCode

    // Filter out already-mapped groups when adding new
    const availableGroupOptions = isEdit
        ? coaGroupOptions
        : coaGroupOptions.filter(
              (opt) => !existingGroupCodes.includes(opt.value)
          )

    const [selectedGroup, setSelectedGroup] = useState('')
    const [separator, setSeparator] = useState('~')
    const [entries, setEntries] = useState<COAMappingEntry[]>([])
    const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
    const [prevEditingGroup, setPrevEditingGroup] = useState(editingGroupCode)

    if (isOpen && (!prevIsOpen || editingGroupCode !== prevEditingGroup)) {
        setPrevIsOpen(isOpen)
        setPrevEditingGroup(editingGroupCode)
        if (initialData) {
            setSelectedGroup(initialData.groupCode)
            setSeparator(initialData.separator)
            setEntries(initialData.entries)
        } else {
            setSelectedGroup('')
            setSeparator('~')
            setEntries([])
        }
    }
    if (!isOpen && prevIsOpen) setPrevIsOpen(false)

    const handleAddEntry = () =>
        setEntries((prev) => [...prev, { coaName: '', parameterMapping: '' }])
    const handleRemoveEntry = (idx: number) =>
        setEntries((prev) => prev.filter((_, i) => i !== idx))
    const handleEntryChange = (
        idx: number,
        field: keyof COAMappingEntry,
        value: string
    ) => {
        setEntries((prev) =>
            prev.map((entry, i) =>
                i === idx ? { ...entry, [field]: value } : entry
            )
        )
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (
            selectedGroup &&
            entries.length > 0 &&
            entries.every((e) => e.coaName)
        ) {
            onSave({ groupCode: selectedGroup, separator, entries })
        }
    }

    // Drag and drop
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )
    const entryIds = useMemo(
        () => entries.map((_, idx) => `entry-${idx}`),
        [entries.length]
    )
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event
        if (!over || active.id === over.id) return
        const oldIndex = entryIds.indexOf(active.id as string)
        const newIndex = entryIds.indexOf(over.id as string)
        setEntries((prev) => arrayMove(prev, oldIndex, newIndex))
    }

    const usedCoaNames = new Set(entries.map((e) => e.coaName))

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                isEdit
                    ? t('coaSetup.mapping.editTitle', 'Edit COA Mapping')
                    : t('coaSetup.mapping.addTitle', 'New COA Mapping')
            }
            icon={<Link2 className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Group + Separator */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Select
                        label={t(
                            'coaSetup.mapping.groupCode',
                            'COA Group Code'
                        )}
                        value={selectedGroup}
                        onChange={(val) => setSelectedGroup(val as string)}
                        options={availableGroupOptions.map((opt) => ({
                            value: opt.value,
                            label: `${opt.label} (${opt.value})`,
                        }))}
                        placeholder={t('common.select', 'Select...')}
                        disabled={isEdit}
                        required
                    />
                    <Input
                        label={`${t('coaSetup.mapping.separator', 'Separator')} *`}
                        value={separator}
                        onChange={(e) => setSeparator(e.target.value)}
                        placeholder="~"
                        required
                    />
                </div>

                {/* Sequence entries */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-body font-medium text-slate-700 dark:text-slate-300">
                            {t('coaSetup.mapping.sequence', 'COA Sequence')}
                            {entries.length > 0 && (
                                <span className="ml-2 text-[10px] text-slate-400 font-normal">
                                    {t(
                                        'coaSetup.mapping.dragHint',
                                        'Drag to reorder'
                                    )}
                                </span>
                            )}
                        </label>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleAddEntry}
                            icon={<Plus className="w-3 h-3" />}
                        >
                            {t(
                                'coaSetup.mapping.addComponent',
                                'Add Component'
                            )}
                        </Button>
                    </div>

                    {entries.length === 0 ? (
                        <div className="text-center py-8 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                            <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center">
                                <Puzzle className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                            </div>
                            <p className="text-sm font-display font-semibold text-slate-600 dark:text-slate-300 mb-0.5">
                                {t(
                                    'coaSetup.mapping.noComponents',
                                    'No components yet'
                                )}
                            </p>
                            <p className="text-xs font-body text-slate-400 dark:text-slate-500">
                                {t(
                                    'coaSetup.mapping.noComponentsHint',
                                    'Add COA components to define the sequence'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {/* Column headers */}
                            <div className="grid grid-cols-[24px_28px_1fr_1fr_32px] gap-2 px-2 text-[11px] font-body font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                <span />
                                <span>#</span>
                                <span>
                                    {t('coaSetup.mapping.coaName', 'COA Name')}
                                </span>
                                <span>
                                    {t(
                                        'coaSetup.mapping.parameterMapping',
                                        'Parameter Mapping'
                                    )}
                                </span>
                                <span />
                            </div>
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={handleDragEnd}
                            >
                                <SortableContext
                                    items={entryIds}
                                    strategy={verticalListSortingStrategy}
                                >
                                    {entries.map((entry, idx) => (
                                        <SortableEntry
                                            key={entryIds[idx]}
                                            id={entryIds[idx]}
                                            idx={idx}
                                            entry={entry}
                                            coaNameOptions={coaNameOptions}
                                            usedCoaNames={usedCoaNames}
                                            onEntryChange={handleEntryChange}
                                            onRemove={handleRemoveEntry}
                                        />
                                    ))}
                                </SortableContext>
                            </DndContext>
                        </div>
                    )}
                </div>

                {/* Preview */}
                {entries.length > 0 && entries.some((e) => e.coaName) && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                        <p className="text-[10px] font-body text-slate-400 uppercase tracking-wide mb-1.5 font-medium">
                            {t(
                                'coaSetup.mapping.preview',
                                'COA String Preview'
                            )}
                        </p>
                        <p className="text-sm font-mono text-primary-700 dark:text-primary-300 break-all whitespace-normal leading-relaxed">
                            {entries
                                .filter((e) => e.coaName)
                                .map((e) => e.parameterMapping || e.coaName)
                                .join(separator)}
                        </p>
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={isSaving}
                        disabled={
                            !selectedGroup ||
                            entries.length === 0 ||
                            !entries.every((e) => e.coaName)
                        }
                    >
                        {isEdit
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}

// ============================================================================
// Main Panel Component
// ============================================================================

export const COASetupPanel: React.FC = () => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // ---- Data fetching ----
    const { getOptions } = useMasterKeywordOptions(['COAGROUPCODE', 'COANAME'])
    const coaGroupOptions = useMemo(
        () => getOptions?.('COAGROUPCODE') || [],
        [getOptions]
    )
    const coaNameOptions = useMemo(
        () => getOptions?.('COANAME') || [],
        [getOptions]
    )

    const { data: configData } = useConfigSettings('COAConfig')
    const coaMappingSetting = useMemo(() => {
        if (!configData) return null
        return (
            configData.settings.find(
                (s) => s.key === 'COAGroupMapping' && !s.isdeleted
            ) || null
        )
    }, [configData])

    const coaMapping = useMemo<COAGroupMapping | null>(() => {
        if (!coaMappingSetting?.value) return null
        try {
            return JSON.parse(coaMappingSetting.value) as COAGroupMapping
        } catch {
            return null
        }
    }, [coaMappingSetting])

    // ---- Mutations ----
    const upsertKeyword = useUpsertKeywordValues()
    const deleteKeyword = useDeleteKeywordValues()
    const upsertConfigSetting = useUpsertConfigurationSetting()
    const deleteConfigSetting = useDeleteConfigurationSetting()

    // ---- UI State ----
    const [activeTab, setActiveTab] = useState<ActiveSection>('groupcodes')
    const [searchTerm, setSearchTerm] = useState('')

    // Group codes modal
    const [showGroupCodeModal, setShowGroupCodeModal] = useState(false)
    const [editingGroupCode, setEditingGroupCode] =
        useState<EditingGroupCode | null>(null)

    // COA names modal
    const [showCoaNameModal, setShowCoaNameModal] = useState(false)
    const [editingCoaName, setEditingCoaName] = useState<EditingCoaName | null>(
        null
    )

    // Mapping modal
    const [showMappingModal, setShowMappingModal] = useState(false)
    const [editingMappingGroup, setEditingMappingGroup] = useState<
        string | null
    >(null)
    const [mappingInitialData, setMappingInitialData] = useState<{
        groupCode: string
        separator: string
        entries: COAMappingEntry[]
    } | null>(null)

    // Delete confirmation
    const [deleteConfirm, setDeleteConfirm] = useState<{
        type: 'groupcode' | 'coaname' | 'mapping'
        id?: number
        identifier: string
        display: string
    } | null>(null)

    // ---- Filter ----
    const filteredGroupCodes = useMemo(() => {
        if (!searchTerm) return coaGroupOptions
        const s = searchTerm.toLowerCase()
        return coaGroupOptions.filter(
            (o) =>
                o.value.toLowerCase().includes(s) ||
                o.label.toLowerCase().includes(s)
        )
    }, [coaGroupOptions, searchTerm])

    const filteredCoaNames = useMemo(() => {
        if (!searchTerm) return coaNameOptions
        const s = searchTerm.toLowerCase()
        return coaNameOptions.filter(
            (o) =>
                o.value.toLowerCase().includes(s) ||
                o.label.toLowerCase().includes(s)
        )
    }, [coaNameOptions, searchTerm])

    const mappingEntries = useMemo(() => {
        if (!coaMapping?.groups) return []
        return Object.entries(coaMapping.groups).map(([groupCode, config]) => ({
            groupCode,
            sequence: config.sequence,
            parameterMapping: config.parametermapping,
        }))
    }, [coaMapping])

    const filteredMappings = useMemo(() => {
        if (!searchTerm) return mappingEntries
        const s = searchTerm.toLowerCase()
        return mappingEntries.filter(
            (m) =>
                m.groupCode.toLowerCase().includes(s) ||
                m.sequence.some((seq) => seq.toLowerCase().includes(s))
        )
    }, [mappingEntries, searchTerm])

    // ---- Handlers ----

    // Helper: determine if editing an inherited entry (creates override on save)
    const isInheritedGroupCode =
        editingGroupCode?.id != null && !canModifyRow(editingGroupCode)
    const isInheritedCoaName =
        editingCoaName?.id != null && !canModifyRow(editingCoaName)

    const handleAddGroupCode = () => {
        setEditingGroupCode(null)
        setShowGroupCodeModal(true)
    }
    const handleEditGroupCode = (item: KeywordOption) => {
        setEditingGroupCode({
            id: item.id,
            value: item.value,
            display: item.label,
            description: item.description,
            status: item.status,
            regcode: item.regcode,
            companycode: item.companycode,
        })
        setShowGroupCodeModal(true)
    }
    const handleSaveGroupCode = async (data: {
        keywordvalue: string
        keyworddisplay: string
        keyworddescription: string
        status: string
    }) => {
        try {
            const payload: UpsertKeywordValueItem = {
                // Inherited entry → clear id to create override; own entry → keep id for update
                id: isInheritedGroupCode ? 0 : (editingGroupCode?.id ?? 0),
                keyword: 'COAGROUPCODE',
                keywordvalue: data.keywordvalue,
                keyworddisplay: data.keyworddisplay,
                keyworddescription: data.keyworddescription,
                status: data.status,
            }
            const res = await upsertKeyword.mutateAsync([payload])
            if (res?.statusCode === 200) {
                showSuccess(
                    res.statusMsg ||
                        t(
                            'coaSetup.groupCode.saveSuccess',
                            'COA Group Code saved'
                        )
                )
            } else {
                showError(
                    res?.statusMsg || t('common.saveFailed', 'Failed to save')
                )
            }
            setShowGroupCodeModal(false)
        } catch {
            showError(t('common.saveFailed', 'Failed to save'))
        }
    }

    const handleAddCoaName = () => {
        setEditingCoaName(null)
        setShowCoaNameModal(true)
    }
    const handleEditCoaName = (item: KeywordOption) => {
        setEditingCoaName({
            id: item.id,
            value: item.value,
            display: item.label,
            description: item.description,
            status: item.status,
            regcode: item.regcode,
            companycode: item.companycode,
            codelength: (item.metadata?.codelength as number) || undefined,
            defaultcode: (item.metadata?.defaultcode as string) || undefined,
        })
        setShowCoaNameModal(true)
    }
    const handleSaveCoaName = async (data: {
        keywordvalue: string
        keyworddisplay: string
        keyworddescription: string
        status: string
        metadata: { codelength: number; defaultcode: string }
    }) => {
        try {
            const payload: UpsertKeywordValueItem = {
                id: isInheritedCoaName ? 0 : (editingCoaName?.id ?? 0),
                keyword: 'COANAME',
                keywordvalue: data.keywordvalue,
                keyworddisplay: data.keyworddisplay,
                keyworddescription: data.keyworddescription,
                status: data.status,
                metadata: JSON.stringify(data.metadata),
            }
            const res = await upsertKeyword.mutateAsync([payload])
            if (res?.statusCode === 200) {
                showSuccess(
                    res.statusMsg ||
                        t('coaSetup.coaName.saveSuccess', 'COA Name saved')
                )
            } else {
                showError(
                    res?.statusMsg || t('common.saveFailed', 'Failed to save')
                )
            }
            setShowCoaNameModal(false)
        } catch {
            showError(t('common.saveFailed', 'Failed to save'))
        }
    }

    const handleAddMapping = () => {
        setEditingMappingGroup(null)
        setMappingInitialData(null)
        setShowMappingModal(true)
    }
    const handleEditMapping = (groupCode: string) => {
        const config = coaMapping?.groups[groupCode]
        if (!config) return
        setEditingMappingGroup(groupCode)
        setMappingInitialData({
            groupCode,
            separator: coaMapping?.separator || '~',
            entries: config.sequence.map((name) => ({
                coaName: name,
                parameterMapping: config.parametermapping[name] || '',
            })),
        })
        setShowMappingModal(true)
    }
    const handleSaveMapping = async (data: {
        groupCode: string
        separator: string
        entries: COAMappingEntry[]
    }) => {
        try {
            // Build updated mapping: merge new group into existing mapping
            const existingMapping: COAGroupMapping = coaMapping
                ? { ...coaMapping, groups: { ...coaMapping.groups } }
                : { separator: data.separator, groups: {} }

            existingMapping.separator = data.separator
            existingMapping.groups[data.groupCode] = {
                sequence: data.entries.map((e) => e.coaName),
                parametermapping: data.entries.reduce(
                    (acc, e) => {
                        if (e.parameterMapping) {
                            acc[e.coaName] = e.parameterMapping
                        }
                        return acc
                    },
                    {} as Record<string, string>
                ),
            }

            const res = await upsertConfigSetting.mutateAsync({
                id: coaMappingSetting?.id,
                keycategory: 'COAConfig',
                key: 'COAGroupMapping',
                value: JSON.stringify(existingMapping),
                description: 'COA Group Mapping configuration',
            })

            if (res?.statusCode === 200) {
                showSuccess(
                    res.statusMsg ||
                        t('coaSetup.mapping.saveSuccess', 'COA Mapping saved')
                )
            } else {
                showError(
                    res?.statusMsg || t('common.saveFailed', 'Failed to save')
                )
            }
            setShowMappingModal(false)
        } catch {
            showError(t('common.saveFailed', 'Failed to save'))
        }
    }

    const handleDeleteConfirm = async () => {
        if (!deleteConfirm) return
        // Mapping delete: remove group from JSON and upsert back
        if (deleteConfirm.type === 'mapping') {
            if (!coaMapping || !coaMappingSetting?.id) {
                showError(t('common.deleteFailed', 'Failed to delete'))
                setDeleteConfirm(null)
                return
            }
            try {
                const updatedMapping: COAGroupMapping = {
                    ...coaMapping,
                    groups: { ...coaMapping.groups },
                }
                delete updatedMapping.groups[deleteConfirm.identifier]

                // If no groups left, delete the entire setting
                if (Object.keys(updatedMapping.groups).length === 0) {
                    const res = await deleteConfigSetting.mutateAsync(
                        coaMappingSetting.id
                    )
                    if (res?.statusCode === 200) {
                        showSuccess(
                            res.statusMsg ||
                                t(
                                    'common.deleteSuccess',
                                    '{{item}} deleted successfully',
                                    { item: deleteConfirm.display }
                                )
                        )
                    } else {
                        showError(
                            res?.statusMsg ||
                                t('common.deleteFailed', 'Failed to delete')
                        )
                    }
                } else {
                    // Update the setting with the group removed
                    const res = await upsertConfigSetting.mutateAsync({
                        id: coaMappingSetting.id,
                        keycategory: 'COAConfig',
                        key: 'COAGroupMapping',
                        value: JSON.stringify(updatedMapping),
                        description: 'COA Group Mapping configuration',
                    })
                    if (res?.statusCode === 200) {
                        showSuccess(
                            res.statusMsg ||
                                t(
                                    'common.deleteSuccess',
                                    '{{item}} deleted successfully',
                                    { item: deleteConfirm.display }
                                )
                        )
                    } else {
                        showError(
                            res?.statusMsg ||
                                t('common.deleteFailed', 'Failed to delete')
                        )
                    }
                }
            } catch {
                showError(t('common.deleteFailed', 'Failed to delete'))
            }
            setDeleteConfirm(null)
            return
        }
        if (!deleteConfirm.id) {
            setDeleteConfirm(null)
            return
        }
        try {
            const res = await deleteKeyword.mutateAsync([deleteConfirm.id])
            if (res?.statusCode === 200) {
                showSuccess(
                    res.statusMsg ||
                        t(
                            'common.deleteSuccess',
                            '{{item}} deleted successfully',
                            { item: deleteConfirm.display }
                        )
                )
            } else {
                showError(
                    res?.statusMsg ||
                        t('common.deleteFailed', 'Failed to delete')
                )
            }
        } catch {
            showError(t('common.deleteFailed', 'Failed to delete'))
        }
        setDeleteConfirm(null)
    }

    // ---- Helpers ----
    const getGroupDisplay = (code: string) =>
        coaGroupOptions.find((o) => o.value === code)?.label || code

    const makeDeleteHandler =
        (
            type: 'groupcode' | 'coaname' | 'mapping',
            id: number | undefined,
            identifier: string,
            display: string
        ) =>
        () => {
            if (type !== 'mapping' && !id) return
            setDeleteConfirm({ type, id, identifier, display })
        }

    // ---- Column Definitions ----
    const groupCodeColumns: Column<KeywordOption>[] = [
        {
            key: 'value',
            header: t('common.code', 'Code'),
            width: '15%',
            render: (item) => <IdCell id={item.value} />,
        },
        {
            key: 'label',
            header: t('common.displayName', 'Display Name'),
            width: '30%',
        },
        {
            key: 'description',
            header: t('common.description', 'Description'),
            width: '30%',
            render: (item) => (
                <span className="text-xs font-body text-slate-500 dark:text-slate-400">
                    {item.description || '—'}
                </span>
            ),
        },
        {
            key: 'status',
            header: t('common.status', 'Status'),
            width: '12%',
            render: (item) => <StatusIndicator status={item.status} />,
        },
        {
            key: 'actions',
            header: '',
            width: '13%',
            align: 'right' as const,
            render: (item) => (
                <ActionButtons
                    canModify={canModifyRow(item)}
                    onEdit={() => handleEditGroupCode(item)}
                    onDelete={makeDeleteHandler(
                        'groupcode',
                        item.id,
                        item.value,
                        `${item.label} (${item.value})`
                    )}
                />
            ),
        },
    ]

    const coaNameColumns: Column<KeywordOption>[] = [
        {
            key: 'value',
            header: t('common.code', 'Code'),
            width: '14%',
            render: (item) => <IdCell id={item.value} />,
        },
        {
            key: 'label',
            header: t('common.displayName', 'Display Name'),
            width: '20%',
        },
        {
            key: 'description',
            header: t('common.description', 'Description'),
            width: '20%',
            render: (item) => (
                <span className="text-xs font-body text-slate-500 dark:text-slate-400">
                    {item.description || '—'}
                </span>
            ),
        },
        {
            key: 'codelength',
            header: t('coaSetup.coaNames.codeLength', 'Code Length'),
            width: '12%',
            render: (item) => {
                const val = item.metadata?.codelength as number | undefined
                return val != null ? (
                    <code className="text-xs font-mono bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                        {val}
                    </code>
                ) : (
                    <span className="text-slate-300 dark:text-slate-600">
                        —
                    </span>
                )
            },
        },
        {
            key: 'defaultcode',
            header: t('coaSetup.coaNames.defaultCode', 'Default Code'),
            width: '14%',
            render: (item) => {
                const val = item.metadata?.defaultcode as string | undefined
                return val ? (
                    <code className="text-xs font-mono bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                        {val}
                    </code>
                ) : (
                    <span className="text-slate-300 dark:text-slate-600">
                        —
                    </span>
                )
            },
        },
        {
            key: 'status',
            header: t('common.status', 'Status'),
            width: '12%',
            render: (item) => <StatusIndicator status={item.status} />,
        },
        {
            key: 'actions',
            header: '',
            width: '14%',
            align: 'right' as const,
            render: (item) => (
                <ActionButtons
                    canModify={canModifyRow(item)}
                    onEdit={() => handleEditCoaName(item)}
                    onDelete={makeDeleteHandler(
                        'coaname',
                        item.id,
                        item.value,
                        `${item.label} (${item.value})`
                    )}
                />
            ),
        },
    ]

    const mappingColumns: Column<MappingRow>[] = [
        {
            key: 'groupCode',
            header: t('coaSetup.mapping.groupCode', 'Group Code'),
            width: '20%',
            render: (item) => (
                <IdCell
                    id={item.groupCode}
                    subtitle={getGroupDisplay(item.groupCode)}
                />
            ),
        },
        {
            key: 'sequence',
            header: t('coaSetup.mapping.coaSequence', 'COA Sequence'),
            render: (item) => {
                const sep = coaMapping?.separator || '~'
                const parts = item.sequence.map((coaName) => {
                    const opt = coaNameOptions.find((o) => o.value === coaName)
                    return opt?.label || coaName
                })
                return (
                    <div>
                        <code className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all whitespace-normal leading-relaxed">
                            {parts.join(` ${sep} `)}
                        </code>
                        <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">
                            {t('coaSetup.mapping.separator', 'Sep')}:{' '}
                            <span className="text-primary-500">{sep}</span>
                            {' · '}
                            {item.sequence.length}{' '}
                            {t('coaSetup.mapping.components', 'components')}
                        </div>
                    </div>
                )
            },
        },
        {
            key: 'actions',
            header: '',
            width: '10%',
            align: 'right' as const,
            render: (item) => (
                <ActionButtons
                    canModify
                    onEdit={() => handleEditMapping(item.groupCode)}
                    onDelete={makeDeleteHandler(
                        'mapping',
                        undefined,
                        item.groupCode,
                        `Mapping: ${getGroupDisplay(item.groupCode)}`
                    )}
                />
            ),
        },
    ]

    // ---- Tab config ----
    const tabs: {
        key: ActiveSection
        label: string
        icon: React.ElementType
        count: number
        addLabel: string
        onAdd: () => void
    }[] = [
        {
            key: 'groupcodes',
            label: t('coaSetup.groupCodes.title', 'Group Codes'),
            icon: Hash,
            count: coaGroupOptions.length,
            addLabel: t('coaSetup.groupCodes.add', 'Add Group Code'),
            onAdd: handleAddGroupCode,
        },
        {
            key: 'coanames',
            label: t('coaSetup.coaNames.title', 'COA Names'),
            icon: Tag,
            count: coaNameOptions.length,
            addLabel: t('coaSetup.coaNames.add', 'Add COA Name'),
            onAdd: handleAddCoaName,
        },
        {
            key: 'mapping',
            label: t('coaSetup.mapping.title', 'Group Mapping'),
            icon: Link2,
            count: mappingEntries.length,
            addLabel: t('coaSetup.mapping.add', 'Add Mapping'),
            onAdd: handleAddMapping,
        },
    ]

    const currentTab = tabs.find((t) => t.key === activeTab) || tabs[0]

    // ---- Render ----
    return (
        <div className="space-y-2 animate-fade-in">
            {/* Tab Bar + Search + Add */}
            <div className="flex items-center justify-between gap-3 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                {/* Tabs */}
                <div className="flex items-center gap-1">
                    {tabs.map((tab) => {
                        const Icon = tab.icon
                        const isActive = activeTab === tab.key
                        return (
                            <button
                                key={tab.key}
                                onClick={() => {
                                    setActiveTab(tab.key)
                                    setSearchTerm('')
                                }}
                                className={clsx(
                                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-body font-medium transition-all',
                                    isActive
                                        ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/25'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                )}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                    {tab.label}
                                </span>
                                <Badge
                                    variant="default"
                                    size="xs"
                                    className={
                                        isActive
                                            ? '!bg-white/20 !text-white !border-white/20'
                                            : ''
                                    }
                                >
                                    {tab.count}
                                </Badge>
                            </button>
                        )
                    })}
                </div>

                {/* Search + Add */}
                <div className="flex items-center gap-2 shrink-0">
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t('common.search', 'Search...')}
                        size="sm"
                        leftIcon={<Search className="w-3.5 h-3.5" />}
                        rightIcon={
                            searchTerm ? (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            ) : undefined
                        }
                        wrapperClassName="w-40"
                    />
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={currentTab.onAdd}
                        icon={<Plus className="w-3.5 h-3.5" />}
                        className="shrink-0 whitespace-nowrap"
                    >
                        {currentTab.addLabel}
                    </Button>
                </div>
            </div>

            {/* Tab Content */}
            <div className="animate-fade-in" key={activeTab}>
                {activeTab === 'groupcodes' && (
                    <Table<KeywordOption>
                        columns={groupCodeColumns}
                        data={filteredGroupCodes}
                        keyField="value"
                        variant="minimal"
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'coaSetup.groupCodes.empty',
                            'No COA group codes defined'
                        )}
                    />
                )}
                {activeTab === 'coanames' && (
                    <Table<KeywordOption>
                        columns={coaNameColumns}
                        data={filteredCoaNames}
                        keyField="value"
                        variant="minimal"
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'coaSetup.coaNames.empty',
                            'No COA names defined'
                        )}
                    />
                )}
                {activeTab === 'mapping' && (
                    <Table<MappingRow>
                        columns={mappingColumns}
                        data={filteredMappings}
                        keyField="groupCode"
                        variant="minimal"
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'coaSetup.mapping.empty',
                            'No COA mappings configured'
                        )}
                    />
                )}
            </div>

            {/* ---- Modals ---- */}
            <KeywordEditModal
                isOpen={showGroupCodeModal}
                onClose={() => setShowGroupCodeModal(false)}
                title={
                    editingGroupCode
                        ? t(
                              'coaSetup.groupCodes.editTitle',
                              'Edit COA Group Code'
                          )
                        : t(
                              'coaSetup.groupCodes.addTitle',
                              'New COA Group Code'
                          )
                }
                editingItem={editingGroupCode}
                onSave={handleSaveGroupCode}
                isSaving={upsertKeyword.isPending}
                isOverride={isInheritedGroupCode}
            />

            <COANameEditModal
                isOpen={showCoaNameModal}
                onClose={() => setShowCoaNameModal(false)}
                editingItem={editingCoaName}
                onSave={handleSaveCoaName}
                isSaving={upsertKeyword.isPending}
                isOverride={isInheritedCoaName}
            />

            <MappingEditModal
                isOpen={showMappingModal}
                onClose={() => setShowMappingModal(false)}
                editingGroupCode={editingMappingGroup}
                coaGroupOptions={coaGroupOptions}
                existingGroupCodes={mappingEntries.map((m) => m.groupCode)}
                coaNameOptions={coaNameOptions}
                initialData={mappingInitialData}
                onSave={handleSaveMapping}
                isSaving={upsertConfigSetting.isPending}
            />

            <ConfirmModal
                isOpen={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                onConfirm={handleDeleteConfirm}
                title={t('common.confirmDelete', 'Confirm Delete')}
                message={t(
                    'common.deleteConfirmMessage',
                    'Are you sure you want to delete {{item}}? This action cannot be undone.',
                    { item: deleteConfirm?.display || '' }
                )}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={deleteKeyword.isPending}
            />
        </div>
    )
}
