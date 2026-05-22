import { Badge } from '@/components/ui/Badge'
import { Button, SectionLoader } from '@/components/ui'
import { Radio } from '@/components/ui/form-inputs'
import { FileText } from 'lucide-react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import type { TemplateSelectionListProps } from '@/modules/config/types/RateTable/BrowseTemplatePanel.types'

export default function TemplateSelectionList({
    templates,
    isLoading,
    search,
    selectedRateTableName,
    selectedTemplate,
    onSelect,
}: TemplateSelectionListProps) {
    const { t } = useTranslation()

    if (isLoading) return <SectionLoader padding="lg" />

    if (!templates.length) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <FileText className="w-10 h-10 mb-3 opacity-40" />
                <p className="text-sm font-medium">
                    {t(
                        'config.rateTables.browse.noTemplates',
                        'No templates found'
                    )}
                </p>
                {search ? (
                    <p className="text-xs mt-1">
                        {t(
                            'config.rateTables.browse.adjustSearch',
                            'Try adjusting your search'
                        )}
                    </p>
                ) : null}
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {templates.length}
                    </span>{' '}
                    {t(
                        'config.rateTables.browse.templatesAvailableFor',
                        'template(s) available for'
                    )}{' '}
                    <span className="font-semibold text-primary-600 dark:text-primary-400">
                        {selectedRateTableName}
                    </span>
                </p>
            </div>

            <div className="space-y-2 max-h-[calc(100vh-380px)] overflow-y-auto">
                {templates.map((template) => {
                    const isSelected =
                        selectedTemplate?.ratetabletypeuid ===
                        template.ratetabletypeuid
                    return (
                        <Button
                            variant="ghost"
                            key={template.ratetabletypeuid}
                            onClick={() => onSelect(template)}
                            className={clsx(
                                'w-full justify-start! text-left rounded-xl border-2 p-4 transition-all duration-200',
                                isSelected
                                    ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-900/20 shadow-md shadow-primary-500/10'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'
                            )}
                        >
                            <div className="flex items-start w-full">
                                <div className="shrink-0">
                                    <Radio
                                        label=""
                                        checked={isSelected}
                                        readOnly
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h4
                                            className={clsx(
                                                'text-sm font-bold',
                                                isSelected
                                                    ? 'text-primary-700 dark:text-primary-300'
                                                    : 'text-slate-800 dark:text-slate-200'
                                            )}
                                        >
                                            {template?.title}
                                        </h4>
                                    </div>

                                    {/* Keywords/Fields */}
                                    {template.Data?.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {template?.Data.map((kw, i) => (
                                                <Badge
                                                    key={i}
                                                    variant={
                                                        isSelected
                                                            ? 'primary'
                                                            : 'default'
                                                    }
                                                    size="xs"
                                                    className="font-normal"
                                                >
                                                    {kw.name}
                                                </Badge>
                                            ))}
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </Button>
                    )
                })}
            </div>
        </div>
    )
}
