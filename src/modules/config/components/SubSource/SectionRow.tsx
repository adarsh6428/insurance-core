import { clsx } from 'clsx'
import { ChevronRight, Loader2 } from 'lucide-react'
import React, { useMemo } from 'react'

import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'

import { useGetTemplateMaster } from '../../services/Source/sourceService'
import type { ITemplateMasterItem } from '../../types/Source/source.types'
import type { IAddSubSourceSectionRowProps } from '../../types/SubSource/subSourceComponent.types'

export const SectionRow: React.FC<IAddSubSourceSectionRowProps> = ({
    groupCode,
    label,
    companycode,
    isChecked,
    onToggle,
    selectedTemplate,
    onTemplateChange,
    templatetypecode,
}) => {
    const { t } = useTranslation()

    const { data, isLoading } = useGetTemplateMaster(
        {
            companycode,
            fk_templategroupcode: groupCode,
            fk_templatetypecode: templatetypecode ?? null,
        },
        isChecked
    )

    const templateOptions = useMemo(() => {
        const response = (
            data as { data?: { response?: ITemplateMasterItem[] } }
        )?.data?.response
        if (!Array.isArray(response)) return []
        return response
            .filter((item) => !item.isdeleted)
            .map((item) => ({
                value: item.templatename,
                label: item.templatename,
            }))
    }, [data])

    return (
        <div
            className={clsx(
                'flex items-center gap-3 px-4 py-2.5 transition-colors',
                isChecked
                    ? 'bg-primary-50/40 dark:bg-primary-900/10'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            )}
        >
            <Checkbox
                label={label}
                checked={isChecked}
                onChange={onToggle}
                size="sm"
            />

            <div className="w-64 shrink-0 ml-auto">
                {isChecked ? (
                    isLoading ? (
                        <div className="flex items-center justify-end gap-1.5 text-xs text-primary-500">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            {t('common.loading', 'Loading...')}
                        </div>
                    ) : (
                        <Select
                            value={selectedTemplate}
                            onChange={(val) =>
                                onTemplateChange(String(val ?? ''))
                            }
                            options={templateOptions}
                            placeholder={`${t('common.select', 'Select')}...`}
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
