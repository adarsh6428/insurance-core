import { clsx } from 'clsx'
import { Check, ChevronRight, Loader2, Map, Pencil, Save } from 'lucide-react'
import React, { useMemo } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import {
    SearchableSelect,
    type SearchableSelectOption,
} from '@/components/ui/form-inputs/SearchableSelect'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import {
    formatName,
    TEMPLATE_SECTIONS,
} from '../../hooks/Source/useSourceConfig'
import { useGetTemplateMaster } from '../../services/Source/sourceService'
import type { ITemplateMasterItem } from '../../types/Source/source.types'
import type {
    ISectionRowProps,
    ISourceTemplateModalProps,
} from '../../types/Source/sourceComponent.types'

const getTemplatesFromResponse = (data: unknown): ITemplateMasterItem[] => {
    const response = (data as { data?: { response?: unknown } })?.data?.response
    if (!Array.isArray(response)) return []
    return response.filter((item: ITemplateMasterItem) => !item.isdeleted)
}

/** Renders a single section row */
const SectionRow: React.FC<ISectionRowProps> = ({
    groupCode,
    templatetypecode,
    companycode,
    label,
    index,
    activated,
    activateSection,
    sectionValue,
    savedValue,
    isEditing,
    onSelect,
    onStartEdit,
    searchTerm,
    onSearch,
    t,
}) => {
    const { data, isLoading } = useGetTemplateMaster(
        {
            companycode,
            fk_templategroupcode: groupCode,
            fk_templatetypecode: templatetypecode ?? null,
        },
        activated
    )

    const options: SearchableSelectOption[] = useMemo(() => {
        const templates = getTemplatesFromResponse(data)
        const opts = templates.map((tmpl) => ({
            value: tmpl.templatename,
            label: tmpl.templatename,
        }))
        const term = (searchTerm || '').toLowerCase()
        return term
            ? opts.filter((o) => o.label.toLowerCase().includes(term))
            : opts
    }, [data, searchTerm])

    const isSavedView =
        !!savedValue && sectionValue === savedValue && !isEditing
    const isMapped = !!sectionValue

    return (
        <div
            className="animate-fade-in relative z-0 focus-within:z-20"
            style={{
                animationDelay: `${index * 60}ms`,
                animationFillMode: 'both',
            }}
        >
            <div
                className={clsx(
                    'group relative flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200',
                    isSavedView &&
                        'border-emerald-200 dark:border-emerald-800/50 bg-linear-to-r from-emerald-50/80 to-emerald-50/40 dark:from-emerald-900/15 dark:to-emerald-900/10',
                    !isSavedView &&
                        isMapped &&
                        'border-primary-200 dark:border-primary-800/50 bg-linear-to-r from-primary-50/60 to-primary-50/30 dark:from-primary-900/10 dark:to-primary-900/5',
                    !isSavedView &&
                        !isMapped &&
                        'border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'
                )}
            >
                {/* Left accent bar */}
                <div
                    className={clsx(
                        'absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full transition-all duration-300',
                        isSavedView && 'bg-emerald-400 dark:bg-emerald-500',
                        !isSavedView &&
                            isMapped &&
                            'bg-primary-400 dark:bg-primary-500',
                        !isSavedView &&
                            !isMapped &&
                            'bg-slate-200 dark:bg-slate-700 group-hover:bg-slate-300 dark:group-hover:bg-slate-600'
                    )}
                />

                {/* Section label */}
                <div className="flex items-center gap-2 w-32 shrink-0 ml-1">
                    <ChevronRight
                        className={clsx(
                            'w-3.5 h-3.5 shrink-0 transition-all duration-200',
                            isSavedView && 'text-emerald-500',
                            !isSavedView && isMapped && 'text-primary-500',
                            !isSavedView &&
                                !isMapped &&
                                'text-slate-300 dark:text-slate-600 group-hover:text-slate-400'
                        )}
                    />
                    <span
                        className={clsx(
                            'text-sm font-medium transition-colors duration-200 truncate',
                            isSavedView
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-700 dark:text-slate-200'
                        )}
                    >
                        {label}
                    </span>
                    {isLoading ? (
                        <Loader2 className="w-3.5 h-3.5 shrink-0 text-primary-400 animate-spin" />
                    ) : null}
                </div>

                {/* Selected template or dropdown */}
                <div className="flex-1 flex items-center min-w-0">
                    {isSavedView ? (
                        <div className="flex items-center gap-2 w-full justify-end animate-fade-in">
                            <Badge variant="success" size="sm" icon={<Check />}>
                                {savedValue}
                            </Badge>
                            <IconButton
                                icon={<Pencil className="w-3.5 h-3.5" />}
                                size="xs"
                                onClick={onStartEdit}
                                aria-label={t('common.edit', 'Edit')}
                                className="text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 opacity-0 group-hover:opacity-100 transition-opacity"
                            />
                        </div>
                    ) : (
                        <div className="flex items-center w-full gap-3">
                            <div
                                className="w-48 shrink-0"
                                onMouseDown={activateSection}
                            >
                                <SearchableSelect
                                    placeholder={`${t('config.source.selectTemplate', 'Select')} ${label}...`}
                                    value={sectionValue ?? ''}
                                    options={options}
                                    onChange={onSelect}
                                    onSearch={onSearch}
                                    searchPlaceholder={`${t('common.search', 'Search')} ${label}...`}
                                    isLoading={isLoading}
                                    size="sm"
                                />
                            </div>
                            {sectionValue && (
                                <div className="ml-auto animate-fade-in">
                                    <Badge
                                        variant="primary"
                                        size="sm"
                                        icon={<Check />}
                                    >
                                        {sectionValue}
                                    </Badge>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export const SourceTemplateModal: React.FC<ISourceTemplateModalProps> = ({
    sections: sectionsProp,
    isOpen,
    onClose,
    onSave,
    source,
    companycode,
    pendingMap,
    activatedSections,
    searchMap,
    editingSections,
    savedMap,
    hasChanged,
    mappedCount,
    isLoadingAssignments,
    isSavingTemplate,
    activateSection,
    handleDropdownSelect,
    handleStartEdit,
    handleSearch,
}) => {
    const { t } = useTranslation()
    const activeSections = sectionsProp ?? TEMPLATE_SECTIONS

    const sourceName = source ? formatName(source.sourceName) : ''

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            closeOnBackdropClick
            stickyFooter
            bordered
            gradientHeader={{
                icon: <Map />,
                title: t(
                    'config.source.mapTemplate',
                    'Map Template For Source'
                ),
                subtitle: source
                    ? `${t('config.source.assignTo', 'Assign to')} ${sourceName}`
                    : undefined,
            }}
            footer={
                <div className="flex items-center justify-between">
                    <Badge variant="default" size="md" icon={<Check />}>
                        {mappedCount} / {activeSections.length}{' '}
                        {t('config.source.sectionsMapped', 'sections mapped')}
                    </Badge>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={onClose}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            disabled={!hasChanged || isSavingTemplate}
                            onClick={onSave}
                            loading={isSavingTemplate}
                            icon={<Save className="w-4 h-4" />}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                </div>
            }
        >
            {isLoadingAssignments ? (
                <SectionLoader />
            ) : (
                <div className="flex flex-col gap-2">
                    {activeSections.map((s, i) => (
                        <SectionRow
                            key={s.key}
                            groupCode={s.groupCode}
                            templatetypecode={s.templatetypecode}
                            companycode={companycode}
                            label={t(s.key, s.label)}
                            index={i}
                            activated={activatedSections.has(s.key)}
                            activateSection={() => activateSection(s.key)}
                            sectionValue={pendingMap[s.key] || null}
                            savedValue={savedMap[s.key] || null}
                            isEditing={editingSections.has(s.key)}
                            onSelect={handleDropdownSelect(s.key)}
                            onStartEdit={() => handleStartEdit(s.key)}
                            searchTerm={searchMap[s.key] || ''}
                            onSearch={(term) => handleSearch(s.key, term)}
                            t={t}
                        />
                    ))}
                </div>
            )}
        </Modal>
    )
}
