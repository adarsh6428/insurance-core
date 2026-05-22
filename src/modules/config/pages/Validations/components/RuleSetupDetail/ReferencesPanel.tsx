import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { useTranslation } from '@/context/LanguageContext'

import type { ReferencesPanelProps } from '../../../../types'

export function ReferencesPanel({ categorizedData }: ReferencesPanelProps) {
    const { t } = useTranslation()
    const sections = [
        { id: 'output', label: 'Output', data: categorizedData?.outputkeyword },
        { id: 'system', label: 'System', data: categorizedData?.systemkeyword },
        {
            id: 'function',
            label: 'Function',
            data: categorizedData?.functionkeyword,
        },
    ]

    return (
        <div className="w-full lg:w-48 shrink-0 flex flex-col rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 max-h-80 lg:max-h-96">
            <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shrink-0">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                    {t(
                        'config.validations.ruleSetupDetail.references',
                        'References'
                    )}
                </span>
            </div>
            <div className="flex-1 overflow-y-auto">
                <Accordion multiple={false}>
                    {({ isOpen, toggle }) => (
                        <div>
                            {sections.map((section) => (
                                <AccordionItem
                                    key={section.id}
                                    id={section.id}
                                    isOpen={isOpen(section.id)}
                                    onToggle={() => toggle(section.id)}
                                    headerClassName="px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors border-b border-slate-200 dark:border-slate-700"
                                    header={
                                        <div className="flex items-center justify-between w-full">
                                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                                                {section.label}
                                            </span>
                                            <span className="text-[9px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-full px-1.5 py-0.5 min-w-4.5 text-center">
                                                {section.data?.length ?? 0}
                                            </span>
                                        </div>
                                    }
                                    bodyClassName="px-0 py-0"
                                >
                                    <div className="py-0.5 border-b border-slate-100 dark:border-slate-700 max-h-44 overflow-y-auto">
                                        {section.data?.length ? (
                                            section.data.map((kw) => (
                                                <div
                                                    key={kw.keyword}
                                                    className="px-3 py-0.5 text-[11px] text-slate-800 dark:text-slate-200 font-mono truncate hover:bg-violet-50 dark:hover:bg-violet-900/20 cursor-default"
                                                    title={kw.keyword}
                                                >
                                                    {kw.keyword}
                                                </div>
                                            ))
                                        ) : (
                                            <div className="px-3 py-2 text-[10px] text-slate-400 italic">
                                                {t(
                                                    'common.noResults',
                                                    'No results'
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </AccordionItem>
                            ))}
                        </div>
                    )}
                </Accordion>
            </div>
        </div>
    )
}
