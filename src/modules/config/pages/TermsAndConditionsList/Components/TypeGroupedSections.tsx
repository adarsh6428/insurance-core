import { useMemo } from 'react'
import clsx from 'clsx'
import { FileText } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SectionCard } from '@/components/ui'
import { StatCard } from '@/components/ui/Card'
import type { LobSubLobMasterItem } from '@/services/lobService'
import type {
    ITermConditionMasterResponse,
    TermType,
} from '../../../types/termsAndConditions.types'
import type { TermListView } from '../types'
import { TERM_TYPE_CONFIG, TERM_TYPE_ORDER } from '../constants'
import { TermList } from './TermList'

interface TypeGroupedSectionsProps {
    grouped: Record<TermType, ITermConditionMasterResponse[]>
    filtered: ITermConditionMasterResponse[]
    items: ITermConditionMasterResponse[]
    onView: (item: ITermConditionMasterResponse) => void
    onEdit: (item: ITermConditionMasterResponse) => void
    onDelete: (item: ITermConditionMasterResponse) => void
    onAdd: (termType?: TermType) => void
    view?: TermListView
    lobSubLobData?: LobSubLobMasterItem[]
}

export const TypeGroupedSections = ({
    grouped,
    filtered,
    items,
    onView,
    onEdit,
    onDelete,
    onAdd,
    view = 'all',
    lobSubLobData,
}: TypeGroupedSectionsProps) => {
    const { t } = useTranslation()

    // Pre-compute a Set for O(1) lookups instead of O(n) Array.includes()
    const filteredSet = useMemo(
        () => new Set(filtered.map((item) => item.termsconditionid)),
        [filtered]
    )

    const scrollToSection = (termType: TermType) => {
        document
            .getElementById(`tnc-section-${termType}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    if (filtered.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                <div
                    className={clsx(
                        'w-14 h-14 rounded-full flex items-center justify-center mb-4',
                        'bg-slate-100 dark:bg-slate-800'
                    )}
                >
                    <FileText className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {items.length === 0
                        ? t(
                              'config.termsConditions.noTermsFound',
                              'No terms & conditions found'
                          )
                        : t(
                              'config.termsConditions.noMatchingTerms',
                              'No matching terms & conditions'
                          )}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {items.length === 0
                        ? t(
                              'config.termsConditions.addFirstTerm',
                              'Add your first term or condition to get started'
                          )
                        : t(
                              'config.termsConditions.adjustSearch',
                              'Try adjusting your search or filter criteria'
                          )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {TERM_TYPE_ORDER.map((termType) => {
                    const config = TERM_TYPE_CONFIG[termType]
                    const Icon = config.icon
                    const count = (grouped[termType] ?? []).length

                    return (
                        <div
                            key={termType}
                            role="button"
                            tabIndex={0}
                            className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500 rounded-xl"
                            onClick={() => scrollToSection(termType)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    scrollToSection(termType)
                                }
                            }}
                        >
                            <StatCard
                                label={t(config.labelKey, config.fallback)}
                                value={count}
                                icon={
                                    <Icon
                                        className={clsx(
                                            'w-5 h-5',
                                            config.statIconColor
                                        )}
                                    />
                                }
                                iconBgColor={config.statIconBg}
                                iconColor={config.statIconColor}
                            />
                        </div>
                    )
                })}
            </div>

            {/* Type-grouped sections */}
            {TERM_TYPE_ORDER.map((termType) => {
                const config = TERM_TYPE_CONFIG[termType]
                const sectionItems = (grouped[termType] ?? []).filter((item) =>
                    filteredSet.has(item.termsconditionid)
                )

                if (sectionItems.length === 0) return null

                return (
                    <div key={termType} id={`tnc-section-${termType}`}>
                        <SectionCard
                            title={t(config.labelKey, config.fallback)}
                            icon={config.icon}
                            variant={config.sectionVariant}
                            totalCount={sectionItems.length}
                            showCounter
                            actionLabel={t(
                                config.addLabelKey,
                                config.addFallback
                            )}
                            onAction={() => onAdd(termType)}
                            showAction
                        >
                            <TermList
                                items={sectionItems}
                                onView={onView}
                                onEdit={onEdit}
                                onDelete={onDelete}
                                showHeader
                                view={view}
                                lobSubLobData={lobSubLobData}
                            />
                        </SectionCard>
                    </div>
                )
            })}
        </div>
    )
}
