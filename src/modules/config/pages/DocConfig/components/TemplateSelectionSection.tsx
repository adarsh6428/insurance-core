/**
 * TemplateSelectionSection
 * Grid of template cards with "Skip & Start from Scratch" toggle.
 * Shown in the editor when a document type is selected.
 */

import { clsx } from 'clsx'
import { Layout, Check, FileCode } from 'lucide-react'
import { Checkbox } from '@/components/ui/form-inputs'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import type { ITemplateSelectionSectionProps } from '../types'

export function TemplateSelectionSection({
    templates,
    isLoading,
    selectedTemplateId,
    onSelectTemplate,
    skipTemplate,
    onSkipChange,
}: ITemplateSelectionSectionProps) {
    const { t } = useTranslation()

    return (
        <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-4">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('config.docConfig.templates', 'Templates')}
                </h4>
                <Checkbox
                    size="sm"
                    checked={skipTemplate}
                    onChange={(e) => {
                        onSkipChange(e.target.checked)
                        if (e.target.checked) onSelectTemplate(null)
                    }}
                    label={t(
                        'config.docConfig.skipTemplates',
                        'Skip Templates & Start from Scratch'
                    )}
                    className="text-xs text-slate-600 dark:text-slate-400 select-none"
                />
            </div>

            {!skipTemplate ? (
                isLoading ? (
                    <SectionLoader />
                ) : templates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                        <Layout className="w-8 h-8 mb-2 opacity-40" />
                        <p className="text-xs">
                            {t(
                                'config.docConfig.noTemplates',
                                'No templates available for this document type'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {templates.map((tpl) => {
                            const isSelected = selectedTemplateId === tpl.id
                            return (
                                <button
                                    key={tpl.id}
                                    type="button"
                                    onClick={() =>
                                        onSelectTemplate(
                                            isSelected ? null : tpl.id
                                        )
                                    }
                                    className={clsx(
                                        'relative rounded-lg border-2 p-3 text-left transition-all duration-150',
                                        'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500/40',
                                        isSelected
                                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-primary-300'
                                    )}
                                >
                                    {isSelected ? (
                                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                                            <Check className="w-3 h-3 text-white" />
                                        </div>
                                    ) : null}
                                    <div className="flex items-center justify-center h-16 mb-2 bg-slate-100 dark:bg-slate-700/50 rounded">
                                        <FileCode className="w-6 h-6 text-slate-400" />
                                    </div>
                                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                                        {tpl.referredtemplate ||
                                            tpl.configdocmappingcode ||
                                            `Template ${tpl.id}`}
                                    </p>
                                    {tpl.configdoctype ? (
                                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                                            {tpl.configdoctype}
                                        </p>
                                    ) : null}
                                </button>
                            )
                        })}
                    </div>
                )
            ) : null}
        </div>
    )
}
