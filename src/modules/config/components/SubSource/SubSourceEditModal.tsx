import { clsx } from 'clsx'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronRight, Key, LayoutTemplate, Loader2, Save } from 'lucide-react'
import React, { useCallback, useEffect, useMemo } from 'react'
import {
    FormProvider,
    useForm,
    useFormContext,
    useWatch,
} from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Select } from '@/components/ui/form-inputs/Select'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf/RHFDropdown'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import { RHFExcelUploadInput } from './RHFExcelUploadInput'

import {
    formatName,
    TEMPLATE_SECTIONS,
} from '../../hooks/Source/useSourceConfig'
import {
    subSourceEditSchema,
    type SubSourceEditFormData,
} from '../../schemas/subSourceEdit.schema'
import { useGetTemplateMaster } from '../../services/Source/sourceService'
import type {
    ISectionConfig,
    ITemplateMasterItem,
} from '../../types/Source/source.types'
import type {
    ISubSourceEditModalProps,
    ISectionRowProps,
    IKeyValueFieldProps,
    ISectionsManagerProps,
} from '../../types/SubSource/subSourceComponent.types'

/** Section icon emojis */
const SECTION_ICONS: Record<string, string> = {
    JOUR: '\uD83E\uDDED',
    PRODACCESS: '\uD83D\uDD11',
    PRODCONFIG: '\u2699\uFE0F',
    PROP: '\uD83D\uDCCB',
    CONT: '\uD83D\uDCC4',
}

/** Rotating accent colors for key value rows */
const KEY_ACCENT_COLORS = [
    {
        border: 'border-l-blue-500 dark:border-l-blue-400',
        bg: 'bg-blue-50/50 dark:bg-blue-950/20',
        badge: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/40',
    },
    {
        border: 'border-l-violet-500 dark:border-l-violet-400',
        bg: 'bg-violet-50/50 dark:bg-violet-950/20',
        badge: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800/40',
    },
    {
        border: 'border-l-amber-500 dark:border-l-amber-400',
        bg: 'bg-amber-50/50 dark:bg-amber-950/20',
        badge: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/40',
    },
    {
        border: 'border-l-emerald-500 dark:border-l-emerald-400',
        bg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
        badge: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40',
    },
    {
        border: 'border-l-rose-500 dark:border-l-rose-400',
        bg: 'bg-rose-50/50 dark:bg-rose-950/20',
        badge: 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/40',
    },
]

/** Extract template list from API response */
const getTemplatesFromResponse = (data: unknown): ITemplateMasterItem[] => {
    const response = (data as { data?: { response?: unknown } })?.data?.response
    if (!Array.isArray(response)) return []
    return response?.filter((item: ITemplateMasterItem) => !item?.isdeleted)
}

/** Case-insensitive field lookup for dynamic row data */
const getFieldValue = (
    row: Record<string, unknown>,
    keyword: string
): string => {
    const direct = row[keyword]
    if (direct != null && direct !== '') return String(direct)
    const lower = keyword.toLowerCase()
    const key = Object.keys(row).find((k) => k.toLowerCase() === lower)
    return key && row[key] != null && row[key] !== '' ? String(row[key]) : ''
}

// ─── Section row component ────────────────────────────────────────────────────

const SectionRow: React.FC<ISectionRowProps> = ({
    section,
    enabled,
    template,
    onToggle,
    onTemplateChange,
    companycode,
    t,
}) => {
    const { data, isLoading } = useGetTemplateMaster(
        {
            companycode,
            fk_templategroupcode: section?.groupCode,
            fk_templatetypecode: section?.templatetypecode ?? null,
        },
        enabled
    )

    const templateOptions = useMemo(() => {
        const templates = getTemplatesFromResponse(data)
        return [
            { value: '', label: 'None' },
            ...templates.map((tmpl) => ({
                value: tmpl?.templatename,
                label: tmpl?.templatename,
            })),
        ]
    }, [data])

    return (
        <div
            className={clsx(
                'flex items-center gap-3 px-4 py-2.5 transition-colors',
                enabled
                    ? 'bg-primary-50/40 dark:bg-primary-900/10'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            )}
        >
            <Checkbox
                label={`${SECTION_ICONS[section?.key] || '\uD83D\uDCC4'} ${section?.label}`}
                checked={enabled}
                onChange={onToggle}
                size="sm"
            />

            <div className="w-64 shrink-0 ml-auto">
                {enabled ? (
                    isLoading ? (
                        <div className="flex items-center justify-end gap-1.5 text-xs text-primary-500">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            {t('common.loading', 'Loading...')}
                        </div>
                    ) : (
                        <Select
                            value={template ?? ''}
                            onChange={(val) =>
                                onTemplateChange(val ? String(val) : null)
                            }
                            options={templateOptions}
                            placeholder={t(
                                'config.source.selectTemplate',
                                'Select template'
                            )}
                            size="sm"
                            searchable
                        />
                    )
                ) : (
                    <div className="flex items-center justify-end gap-1 text-xs text-slate-400 dark:text-slate-500">
                        <ChevronRight className="w-3 h-3" />
                        <span className="border border-dashed border-slate-300 dark:border-slate-600 rounded px-2.5 py-1 text-[11px] text-slate-400 dark:text-slate-500">
                            {t(
                                'config.source.selectSectionFirst',
                                'Select section first'
                            )}
                        </span>
                    </div>
                )}
            </div>
        </div>
    )
}

// ─── Key Value Row (RHF-connected) ───────────────────────────────────────────

const KeyValueField: React.FC<IKeyValueFieldProps> = ({
    keyword,
    comparor,
    label,
    options,
    index,
}) => {
    const { t } = useTranslation()
    const displayLabel =
        label ||
        keyword.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    const isCont = comparor?.toUpperCase() === 'CONT'
    const accent = KEY_ACCENT_COLORS[index % KEY_ACCENT_COLORS.length]
    const fieldName = `keyValues.${keyword}` as `keyValues.${string}`

    return (
        <div
            className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 border-l-4 transition-shadow hover:shadow-sm',
                accent.border,
                accent.bg
            )}
        >
            <div className="flex items-center gap-2 w-52 shrink-0">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {displayLabel}
                </span>
                {comparor && (
                    <span
                        className={clsx(
                            'text-2xs font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0',
                            accent.badge
                        )}
                    >
                        {comparor}
                    </span>
                )}
            </div>
            <div className="flex-1 min-w-0">
                {isCont ? (
                    <RHFExcelUploadInput
                        name={fieldName}
                        displayLabel={displayLabel}
                    />
                ) : options && options.length > 0 ? (
                    <RHFDropdown
                        name={fieldName}
                        options={options}
                        placeholder={`${t('common.select', 'Select')} ${displayLabel}...`}
                        size="sm"
                    />
                ) : (
                    <RHFTextInput
                        name={fieldName}
                        placeholder={`${t('common.enter', 'Enter')} ${displayLabel}...`}
                        size="sm"
                    />
                )}
            </div>
        </div>
    )
}

// ─── Sections manager (uses form context) ────────────────────────────────────

const SectionsManager: React.FC<ISectionsManagerProps> = ({
    companycode,
    sections: sectionConfigs = TEMPLATE_SECTIONS,
}) => {
    const { t } = useTranslation()
    const { getValues, setValue, control } =
        useFormContext<SubSourceEditFormData>()

    const sectionValues = useWatch({ control, name: 'sections' })

    const toggleSection = useCallback(
        (key: string) => {
            const current = getValues(`sections.${key}`)
            setValue(
                `sections.${key}`,
                {
                    enabled: !current?.enabled,
                    template: !current?.enabled ? current?.template : null,
                },
                { shouldDirty: true }
            )
        },
        [getValues, setValue]
    )

    const updateTemplate = useCallback(
        (key: string, value: string | null) => {
            setValue(
                `sections.${key}`,
                {
                    ...getValues(`sections.${key}`),
                    template: value || null,
                },
                { shouldDirty: true }
            )
        },
        [getValues, setValue]
    )

    return (
        <div>
            <div className="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 border border-primary-100 dark:border-primary-700/40">
                <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
                    <LayoutTemplate className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                <h4 className="text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wide">
                    {t(
                        'config.source.sectionsTemplateMapping',
                        'Sections & Template Mapping'
                    )}
                </h4>
            </div>
            {/* Column headers */}
            <div className="flex items-center px-4 pb-1.5 mb-0.5">
                <div className="flex-1">
                    <span className="text-2xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        {t('config.source.section', 'Section')}
                    </span>
                </div>
                <div className="w-64 text-right">
                    <span className="text-2xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        {t('config.source.template', 'Template')}
                    </span>
                </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {sectionConfigs?.map((section) => (
                    <SectionRow
                        key={section?.key}
                        section={section}
                        enabled={
                            sectionValues?.[section?.key]?.enabled ?? false
                        }
                        template={
                            sectionValues?.[section?.key]?.template ?? null
                        }
                        onToggle={() => toggleSection(section?.key)}
                        onTemplateChange={(val) =>
                            updateTemplate(section?.key, val)
                        }
                        companycode={companycode}
                        t={t}
                    />
                ))}
            </div>
        </div>
    )
}

// ─── Main component ───────────────────────────────────────────────────────────

export const SubSourceEditModal: React.FC<ISubSourceEditModalProps> = ({
    isOpen,
    onClose,
    onSave,
    subSource,
    keys,
    companycode,
    existingTemplateMap = {},
    isSaving = false,
    sections = TEMPLATE_SECTIONS,
}) => {
    const { t } = useTranslation()

    const form = useForm<SubSourceEditFormData>({
        resolver: zodResolver(subSourceEditSchema),
        defaultValues: {
            name: '',
            keyValues: {},
            sections: {},
        },
    })

    // Reset form when modal opens / subSource changes
    useEffect(() => {
        if (!isOpen || !subSource || isSaving) return

        const initialKeyValues: Record<string, string> = {}
        for (const keyDef of keys) {
            initialKeyValues[keyDef.keyword] = getFieldValue(
                subSource as unknown as Record<string, unknown>,
                keyDef.keyword
            )
        }

        const initialSections: Record<
            string,
            { enabled: boolean; template: string | null }
        > = {}
        for (const section of sections ?? []) {
            const existingTemplate = existingTemplateMap?.[section?.key] ?? null
            initialSections[section?.key] = {
                enabled: !!existingTemplate,
                template: existingTemplate,
            }
        }

        form.reset({
            name: formatName(subSource?.name),
            keyValues: initialKeyValues,
            sections: initialSections,
        })
    }, [isOpen, subSource, keys, existingTemplateMap, form, sections, isSaving])

    const onValid = useCallback(
        (data: SubSourceEditFormData) => {
            onSave({
                name: data.name.trim(),
                keyValues: data.keyValues,
                sections: data.sections,
            })
        },
        [onSave]
    )

    const displayName = subSource ? formatName(subSource?.name) : ''

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            closeOnBackdropClick
            title={t('config.source.editSubSource', 'Edit Sub-Source')}
            subtitle={displayName}
            footer={
                <div className="flex justify-end gap-2.5">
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
                        onClick={form.handleSubmit(onValid)}
                        icon={<Save className="w-3.5 h-3.5" />}
                        disabled={isSaving}
                        loading={isSaving}
                        className="bg-slate-800! hover:bg-slate-900! border-slate-800! text-white px-5! rounded-lg!"
                    >
                        {isSaving
                            ? t('common.updating', 'Updating...')
                            : t('common.update', 'Update')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-5">
                    {/* ── Sub-Source Name ──────────────────────────────── */}
                    <RHFTextInput
                        name="name"
                        label={t(
                            'config.source.subSourceName',
                            'Sub-Source Name'
                        )}
                        required
                        placeholder={t(
                            'config.source.enterName',
                            'Enter sub-source name'
                        )}
                    />

                    {/* ── Key Values ──────────────────────────────────── */}
                    {keys?.length > 0 && (
                        <div>
                            <div className="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 border border-primary-100 dark:border-primary-700/40">
                                <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
                                    <Key className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h4 className="text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wide">
                                    {t('config.source.keyValues', 'Key Values')}
                                </h4>
                                <span className="ml-auto text-2xs font-semibold px-2 py-0.5 rounded-full bg-primary-200/60 dark:bg-primary-800/40 text-primary-700 dark:text-primary-300">
                                    {keys.length}{' '}
                                    {keys.length === 1 ? 'key' : 'keys'}
                                </span>
                            </div>
                            <div className="space-y-2">
                                {keys.map((keyDef, idx) => (
                                    <KeyValueField
                                        key={keyDef.keyword}
                                        keyword={keyDef.keyword}
                                        comparor={keyDef.comparor}
                                        label={keyDef.label}
                                        options={keyDef.options}
                                        index={idx}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Sections & Template Mapping ────────────────────── */}
                    <SectionsManager
                        companycode={companycode}
                        sections={sections}
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
