/**
 * GenericInputEditor - Dynamically renders any inputstring JSON as editable form fields
 * Uses existing shared UI components: FormSection, FormLayout, Input, Switch, Textarea, DatePicker, Button
 * Supports nested objects (recursive), arrays of objects, arrays of primitives, and all primitive types
 */
import React, { useCallback } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { Save, X, Plus, Trash2, Layers, FileText } from 'lucide-react'
import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { Input } from '@/components/ui/form-inputs/Input'
import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useTranslation } from '@/context/LanguageContext'

// ===== Types =====
interface GenericInputEditorProps {
    initialData: Record<string, unknown>
    onSave: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel: () => void
    isSaving: boolean
    transactionLabel: string
    readOnly?: boolean
}

// ===== Utilities =====

/** Convert field keys to human-readable labels: "customername" → "Customer Name" */
function humanizeFieldName(key: string): string {
    // Split on camelCase boundaries, underscores, and hyphens
    const words = key
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .split(/\s+/)

    return words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ')
}

/** ISO date pattern: YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss */
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/

/** Check if a string value looks like a date */
function isDateString(value: string): boolean {
    if (!ISO_DATE_REGEX.test(value)) return false
    const parsed = new Date(value)
    return !isNaN(parsed.getTime())
}

/** Deep clone an object */
function deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj))
}

// Section theme rotation for nested objects
const SECTION_THEMES = ['blue', 'emerald', 'amber', 'violet', 'rose'] as const

// ===== Component =====
export const GenericInputEditor: React.FC<GenericInputEditorProps> = ({
    initialData,
    onSave,
    onCancel,
    isSaving,
    transactionLabel,
    readOnly = false,
}) => {
    const { t } = useTranslation()

    // Migrated to React Hook Form (Phase 6)
    const form = useForm<Record<string, unknown>>({
        defaultValues: deepClone(initialData),
    })
    const {
        setValue,
        getValues,
        watch,
        handleSubmit,
        formState: { isDirty },
    } = form
    const formData = watch()

    const updateField = useCallback(
        (path: string, value: unknown) => {
            setValue(path, value, { shouldDirty: true })
        },
        [setValue]
    )

    const onSubmit = useCallback(
        async (data: Record<string, unknown>) => {
            await onSave(data)
        },
        [onSave]
    )

    // Add item to an array of objects
    const handleAddArrayItem = useCallback(
        (path: string, template: Record<string, unknown>) => {
            const arr = getValues(path) as unknown[]
            if (Array.isArray(arr)) {
                setValue(path, [...arr, deepClone(template)], {
                    shouldDirty: true,
                })
            }
        },
        [getValues, setValue]
    )

    // Remove item from an array of objects
    const handleRemoveArrayItem = useCallback(
        (path: string, index: number) => {
            const arr = getValues(path) as unknown[]
            if (Array.isArray(arr)) {
                const next = [...arr]
                next.splice(index, 1)
                setValue(path, next, { shouldDirty: true })
            }
        },
        [getValues, setValue]
    )

    /** Render a single field based on its type */
    const renderField = useCallback(
        (
            key: string,
            value: unknown,
            path: string,
            depth: number
        ): React.ReactNode => {
            const label = humanizeFieldName(key)

            // Null / undefined → empty text input
            if (value === null || value === undefined) {
                return (
                    <FormLayout.Item key={path}>
                        <Input
                            label={label}
                            value=""
                            onChange={(e) => updateField(path, e.target.value)}
                            size="sm"
                        />
                    </FormLayout.Item>
                )
            }

            // Boolean → Switch
            if (typeof value === 'boolean') {
                return (
                    <FormLayout.Item key={path}>
                        <Switch
                            label={label}
                            checked={value}
                            onChange={(checked) => updateField(path, checked)}
                            size="sm"
                        />
                    </FormLayout.Item>
                )
            }

            // Number → Input type="number"
            if (typeof value === 'number') {
                return (
                    <FormLayout.Item key={path}>
                        <Input
                            label={label}
                            type="number"
                            value={String(value)}
                            onChange={(e) => {
                                const num =
                                    e.target.value === ''
                                        ? 0
                                        : Number(e.target.value)
                                updateField(path, isNaN(num) ? 0 : num)
                            }}
                            size="sm"
                        />
                    </FormLayout.Item>
                )
            }

            // String
            if (typeof value === 'string') {
                // Date string → DatePicker
                if (isDateString(value)) {
                    const dateObj = new Date(value)
                    return (
                        <FormLayout.Item key={path}>
                            <DatePicker
                                label={label}
                                value={dateObj}
                                onChange={(date) => {
                                    if (date) {
                                        // Preserve time if original had it, otherwise use date only
                                        const hasTime = value.includes('T')
                                        updateField(
                                            path,
                                            hasTime
                                                ? date.toISOString()
                                                : date
                                                      .toISOString()
                                                      .split('T')[0]
                                        )
                                    } else {
                                        updateField(path, '')
                                    }
                                }}
                                size="sm"
                                showClear
                            />
                        </FormLayout.Item>
                    )
                }

                // Long string (>100 chars) → Textarea
                if (value.length > 100) {
                    return (
                        <FormLayout.Item key={path} span="full">
                            <Textarea
                                label={label}
                                value={value}
                                onChange={(e) =>
                                    updateField(path, e.target.value)
                                }
                            />
                        </FormLayout.Item>
                    )
                }

                // Regular string → Input
                return (
                    <FormLayout.Item key={path}>
                        <Input
                            label={label}
                            value={value}
                            onChange={(e) => updateField(path, e.target.value)}
                            size="sm"
                        />
                    </FormLayout.Item>
                )
            }

            // Array
            if (Array.isArray(value)) {
                // Array of objects → repeater with FormSection per item
                if (
                    value.length > 0 &&
                    typeof value[0] === 'object' &&
                    value[0] !== null
                ) {
                    const template = createEmptyTemplate(
                        value[0] as Record<string, unknown>
                    )
                    const themeIndex = depth % SECTION_THEMES.length

                    return (
                        <FormLayout.Item key={path} span="full">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {label} ({value.length})
                                    </label>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        icon={<Plus className="w-3.5 h-3.5" />}
                                        onClick={() =>
                                            handleAddArrayItem(path, template)
                                        }
                                    >
                                        {t('common.add', 'Add')}
                                    </Button>
                                </div>
                                {value.map((item, index) => (
                                    <FormSection
                                        key={`${path}[${index}]`}
                                        icon={<Layers />}
                                        title={`${label} #${index + 1}`}
                                        theme={SECTION_THEMES[themeIndex]}
                                        action={
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                icon={
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                }
                                                onClick={() =>
                                                    handleRemoveArrayItem(
                                                        path,
                                                        index
                                                    )
                                                }
                                                className="text-rose-500 hover:text-rose-700"
                                            >
                                                {t('common.remove', 'Remove')}
                                            </Button>
                                        }
                                    >
                                        {depth < 3 &&
                                        typeof item === 'object' &&
                                        item !== null ? (
                                            <FormLayout columns={2} gap="md">
                                                {Object.entries(
                                                    item as Record<
                                                        string,
                                                        unknown
                                                    >
                                                ).map(([k, v]) =>
                                                    renderField(
                                                        k,
                                                        v,
                                                        `${path}[${index}].${k}`,
                                                        depth + 1
                                                    )
                                                )}
                                            </FormLayout>
                                        ) : (
                                            <Input
                                                label={`Item ${index + 1}`}
                                                value={String(item ?? '')}
                                                onChange={(e) =>
                                                    updateField(
                                                        `${path}[${index}]`,
                                                        e.target.value
                                                    )
                                                }
                                                size="sm"
                                            />
                                        )}
                                    </FormSection>
                                ))}
                                {value.length === 0 && (
                                    <p className="text-sm text-slate-400 dark:text-slate-500 italic py-2">
                                        {t(
                                            'serviceRequest.noItems',
                                            'No items. Click Add to create one.'
                                        )}
                                    </p>
                                )}
                            </div>
                        </FormLayout.Item>
                    )
                }

                // Array of primitives → comma-separated Input
                return (
                    <FormLayout.Item key={path}>
                        <Input
                            label={label}
                            value={value.join(', ')}
                            onChange={(e) => {
                                const arr = e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean)
                                updateField(path, arr)
                            }}
                            helperText={t(
                                'serviceRequest.commaSeparated',
                                'Comma-separated values'
                            )}
                            size="sm"
                        />
                    </FormLayout.Item>
                )
            }

            // Nested object → recursive rendering inside FormSection (with depth limit)
            if (typeof value === 'object' && depth < 3) {
                const themeIndex = depth % SECTION_THEMES.length
                return (
                    <FormLayout.Item key={path} span="full">
                        <FormSection
                            icon={<Layers />}
                            title={label}
                            theme={SECTION_THEMES[themeIndex]}
                        >
                            <FormLayout columns={2} gap="md">
                                {Object.entries(
                                    value as Record<string, unknown>
                                ).map(([k, v]) =>
                                    renderField(k, v, `${path}.${k}`, depth + 1)
                                )}
                            </FormLayout>
                        </FormSection>
                    </FormLayout.Item>
                )
            }

            // Fallback: convert to string
            return (
                <FormLayout.Item key={path}>
                    <Input
                        label={label}
                        value={String(value)}
                        onChange={(e) => updateField(path, e.target.value)}
                        size="sm"
                    />
                </FormLayout.Item>
            )
        },
        [updateField, handleAddArrayItem, handleRemoveArrayItem, t]
    )

    return (
        <FormProvider {...form}>
            <div className="space-y-6">
                {/* Header */}
                <Card className="bg-linear-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800 border-blue-200/60 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                {t(
                                    'serviceRequest.reviewEdit',
                                    'Review & Edit'
                                )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {transactionLabel} —{' '}
                                {t(
                                    'serviceRequest.reviewEditDesc',
                                    'Edit entity data and save changes'
                                )}
                            </p>
                        </div>
                    </div>
                </Card>

                {/* Form Fields */}
                <div
                    className={
                        readOnly ? 'pointer-events-none opacity-80' : undefined
                    }
                >
                    <FormLayout columns={2} gap="md">
                        {Object.entries(formData).map(([key, value]) =>
                            renderField(key, value, key, 0)
                        )}
                    </FormLayout>
                </div>

                {/* Footer: Save / Cancel — hidden in readOnly mode */}
                {!readOnly && (
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        {isDirty && (
                            <span className="text-xs text-amber-600 dark:text-amber-400 mr-auto">
                                {t(
                                    'serviceRequest.unsavedChanges',
                                    'You have unsaved changes'
                                )}
                            </span>
                        )}
                        <Button
                            variant="outline"
                            onClick={onCancel}
                            disabled={isSaving}
                            icon={<X className="w-4 h-4" />}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmit(onSubmit)}
                            disabled={!isDirty || isSaving}
                            loading={isSaving}
                            icon={<Save className="w-4 h-4" />}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                )}
            </div>
        </FormProvider>
    )
}

/** Create an empty template from an existing object (preserves structure with empty values) */
function createEmptyTemplate(
    sample: Record<string, unknown>
): Record<string, unknown> {
    const template: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(sample)) {
        if (typeof value === 'string') template[key] = ''
        else if (typeof value === 'number') template[key] = 0
        else if (typeof value === 'boolean') template[key] = false
        else if (Array.isArray(value)) template[key] = []
        else if (value !== null && typeof value === 'object')
            template[key] = createEmptyTemplate(
                value as Record<string, unknown>
            )
        else template[key] = null
    }
    return template
}
