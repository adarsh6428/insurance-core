import { Badge } from '@/components/ui/Badge'
import { Button, SectionLoader } from '@/components/ui'
import { Radio } from '@/components/ui/form-inputs'
import { Table2 } from 'lucide-react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import type { RateTableSelectionListProps } from '@/modules/config/types/RateTable/BrowseTemplatePanel.types'

export default function RateTableSelectionList({
    rateTables,
    isLoading,
    search,
    selectedRateTable,
    onSelect,
}: RateTableSelectionListProps) {
    const { t } = useTranslation()

    if (isLoading) return <SectionLoader padding="lg" />

    if (!rateTables.length) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <Table2 className="w-10 h-10 mb-3 opacity-40" />
                <p className="text-sm font-medium">
                    {t(
                        'config.rateTables.browse.noRateTables',
                        'No rate tables found'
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
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                <div className="col-span-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest" />
                <div className="col-span-5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    {t('config.rateTables.browse.rateTable', 'Rate Table')}
                </div>
                <div className="col-span-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    {t('config.rateTables.browse.templates', 'Templates')}
                </div>
                <div className="col-span-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    {t('config.rateTables.browse.description', 'Description')}
                </div>
            </div>

            {/* Table Body */}
            <div className="max-h-[calc(100vh-340px)] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {rateTables.map((rt) => {
                    const isSelected =
                        selectedRateTable?.ratetabletypeuid ===
                        rt.ratetabletypeuid
                    return (
                        <Button
                            variant="ghost"
                            fullWidth
                            key={rt.ratetabletypeuid}
                            onClick={() => onSelect(rt)}
                            className={clsx(
                                'p-0! rounded-none!',
                                isSelected
                                    ? 'bg-primary-50/60! dark:bg-primary-900/20! border-l-2 border-l-primary-500'
                                    : 'hover:bg-slate-50! dark:hover:bg-slate-800/40! border-l-2 border-l-transparent'
                            )}
                        >
                            <div className="grid grid-cols-12 gap-4 px-4 py-3.5 w-full items-center">
                                {/* Radio */}
                                <div className="col-span-1 flex items-center justify-center">
                                    <Radio
                                        label=""
                                        checked={isSelected}
                                        readOnly
                                    />
                                </div>

                                {/* Name */}
                                <div className="col-span-5 flex flex-col justify-center">
                                    <span
                                        className={clsx(
                                            'text-sm font-semibold text-left',
                                            isSelected
                                                ? 'text-primary-700 dark:text-primary-300'
                                                : 'text-slate-800 dark:text-slate-200'
                                        )}
                                    >
                                        {rt.validationratetype}
                                    </span>
                                </div>

                                {/* Template Count */}
                                <div className="col-span-3 flex items-center">
                                    <Badge
                                        variant={
                                            isSelected ? 'primary' : 'default'
                                        }
                                        size="xs"
                                    >
                                        {rt.templatecount ?? 0}{' '}
                                        {t(
                                            'config.rateTables.browse.templateCount',
                                            'template(s)'
                                        )}
                                    </Badge>
                                </div>

                                {/* Description */}
                                <div className="col-span-3 flex items-center">
                                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate text-left">
                                        {rt.ratetabletypedescription || '-'}
                                    </span>
                                </div>
                            </div>
                        </Button>
                    )
                })}
            </div>
        </div>
    )
}
