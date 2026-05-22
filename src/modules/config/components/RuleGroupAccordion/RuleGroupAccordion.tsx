import { type ReactNode } from 'react'
import { Layers } from 'lucide-react'

import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

export interface RuleGroupAccordionProps<T> {
    data: T[]
    isLoading: boolean
    keyExtractor: (group: T) => string
    renderHeader: (group: T) => ReactNode
    renderContent: (group: T) => ReactNode
    emptyMessageKey?: string
    emptyMessageDefault?: string
}

export function RuleGroupAccordion<T>({
    data,
    isLoading,
    keyExtractor,
    renderHeader,
    renderContent,
    emptyMessageKey = 'config.validations.noGroups',
    emptyMessageDefault = 'No rule groups found',
}: RuleGroupAccordionProps<T>) {
    const { t } = useTranslation()

    return isLoading ? (
        <SectionLoader />
    ) : !data || data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
            <Layers className="w-10 h-10 mb-3 opacity-40" />
            <p className="text-sm">{t(emptyMessageKey, emptyMessageDefault)}</p>
        </div>
    ) : (
        <div className="space-y-3">
            <Accordion multiple defaultOpen={[]}>
                {({ isOpen, toggle }) =>
                    data.map((group) => {
                        const id = keyExtractor(group)
                        return (
                            <AccordionItem
                                key={id}
                                id={id}
                                isOpen={isOpen(id)}
                                onToggle={() => toggle(id)}
                                className="mb-3 rounded-xl border border-slate-200/80 dark:border-slate-700/60 overflow-hidden bg-white dark:bg-slate-900 shadow-xs"
                                headerClassName="px-4 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                                bodyClassName="border-t border-slate-200/80 dark:border-slate-700/60"
                                header={renderHeader(group)}
                            >
                                {renderContent(group)}
                            </AccordionItem>
                        )
                    })
                }
            </Accordion>
        </div>
    )
}
