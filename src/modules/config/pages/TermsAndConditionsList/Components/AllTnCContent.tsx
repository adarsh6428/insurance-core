import { useState, useMemo } from 'react'
import { Globe, ShieldCheck, Layers, FileText } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Select, SectionCard } from '@/components/ui'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getLobDisplay } from '@/services/lobService'
import { useCoverageMaster } from '../../../hooks/useSuggestion'
import { TermList } from './TermList'
import { SubGroup } from './SubGroup'
import { LobNodeContent } from './LobNodeContent'
import { buildTree, countLobNode } from './treeBuilder'
import { filterBySearchText } from '../utils'
import type { StepContentProps } from '../types'

export function AllTnCContent({
    items,
    searchText,
    onView,
    onEdit,
    onDelete,
    onAdd,
}: StepContentProps) {
    const { t } = useTranslation()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const { data: coverageData = [] } = useCoverageMaster()
    const [selectedTermType, setSelectedTermType] = useState<string>('')

    const coverageNameMap = useMemo(() => {
        const map = new Map<string, string>()
        coverageData.forEach((c) => {
            if (c.coveragecode && !map.has(c.coveragecode)) {
                map.set(c.coveragecode, c.coveragename || c.coveragecode)
            }
        })
        return map
    }, [coverageData])

    const termTypeOptions = useMemo(() => {
        const types = new Set<string>()
        items.forEach((item) => {
            if (item.termtype) types.add(item.termtype.toUpperCase())
        })
        return Array.from(types)
            .sort()
            .map((tt) => ({ value: tt, label: tt }))
    }, [items])

    const filtered = useMemo(() => {
        let result = items
        if (selectedTermType) {
            result = result.filter(
                (item) => item.termtype?.toUpperCase() === selectedTermType
            )
        }
        return filterBySearchText(result, searchText)
    }, [items, selectedTermType, searchText])

    const { generic, byCoverage } = useMemo(
        () => buildTree(filtered),
        [filtered]
    )

    const coverageKeys = Object.keys(byCoverage).sort()

    if (filtered.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700/60 p-16 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-700/50 mb-4">
                    <FileText className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {items.length === 0
                        ? t(
                              'config.termsConditions.noItems',
                              'No terms & conditions configured'
                          )
                        : t(
                              'config.termsConditions.noResults',
                              'No matching results'
                          )}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                    {items.length === 0
                        ? t(
                              'config.termsConditions.emptyHint',
                              'Create your first term or condition to get started'
                          )
                        : t(
                              'config.termsConditions.filterHint',
                              'Try adjusting your search or filter criteria'
                          )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-5">
            {/* Term Type Filter */}
            {termTypeOptions.length > 1 && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700/60 p-4 shadow-sm">
                    <div className="max-w-sm">
                        <Select
                            label={t(
                                'config.termsConditions.termType',
                                'Term Type'
                            )}
                            value={selectedTermType}
                            onChange={(value) =>
                                setSelectedTermType(value as string)
                            }
                            options={termTypeOptions}
                            placeholder={t(
                                'config.termsConditions.allTypes',
                                'All Types'
                            )}
                            clearable
                            size="sm"
                        />
                    </div>
                </div>
            )}

            {/* Generic / Default — with LOB → SubLOB/Product sub-groups */}
            {(generic.items.length > 0 ||
                Object.keys(generic.byLob).length > 0) && (
                <SectionCard
                    title={t('config.termsConditions.generic', 'Generic')}
                    icon={Globe}
                    variant="slate"
                    totalCount={
                        generic.items.length +
                        Object.keys(generic.byLob).reduce(
                            (sum, lk) => sum + countLobNode(generic.byLob[lk]),
                            0
                        )
                    }
                    showCounter
                    collapsible
                    size="sm"
                    actionLabel={t('config.termsConditions.addNew', 'Add New')}
                    onAction={() => onAdd()}
                    showAction
                    emptyMessage={t(
                        'config.termsConditions.noGenericTerms',
                        'No generic terms'
                    )}
                >
                    {/* Direct generic items (no LOB) */}
                    <TermList
                        items={generic.items}
                        onView={onView}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        showHeader={generic.items.length > 0}
                        lobSubLobData={lobSubLobData}
                    />

                    {/* LOB sub-groups within generic */}
                    {Object.keys(generic.byLob).length > 0 && (
                        <div className="space-y-2.5 p-3">
                            {Object.keys(generic.byLob)
                                .sort()
                                .map((lobKey) => {
                                    const lobNode = generic.byLob[lobKey]
                                    const lobTotal = countLobNode(lobNode)

                                    return (
                                        <SubGroup
                                            key={lobKey}
                                            icon={Layers}
                                            label={getLobDisplay(
                                                lobSubLobData,
                                                lobKey
                                            )}
                                            count={lobTotal}
                                            variant="amber"
                                        >
                                            <LobNodeContent
                                                node={lobNode}
                                                onView={onView}
                                                onEdit={onEdit}
                                                onDelete={onDelete}
                                            />
                                        </SubGroup>
                                    )
                                })}
                        </div>
                    )}
                </SectionCard>
            )}

            {/* Cover Specific — wraps all coverage groups */}
            {coverageKeys.length > 0 && (
                <SectionCard
                    title={t(
                        'config.termsConditions.coverSpecific',
                        'Cover Specific'
                    )}
                    icon={ShieldCheck}
                    variant="blue"
                    totalCount={coverageKeys.reduce((sum, ck) => {
                        const cn = byCoverage[ck]
                        return (
                            sum +
                            cn.items.length +
                            Object.keys(cn.byLob).reduce(
                                (s, lk) => s + countLobNode(cn.byLob[lk]),
                                0
                            )
                        )
                    }, 0)}
                    showCounter
                    collapsible
                    size="sm"
                    actionLabel={t('config.termsConditions.addNew', 'Add New')}
                    onAction={() => onAdd()}
                    showAction
                    emptyMessage={t(
                        'config.termsConditions.noCoverSpecificTerms',
                        'No cover-specific terms'
                    )}
                >
                    <div className="space-y-3 p-3">
                        {coverageKeys.map((covCode) => {
                            const covNode = byCoverage[covCode]
                            const lobKeys = Object.keys(covNode.byLob).sort()
                            const covTotal =
                                covNode.items.length +
                                lobKeys.reduce(
                                    (sum, lk) =>
                                        sum + countLobNode(covNode.byLob[lk]),
                                    0
                                )

                            return (
                                <SubGroup
                                    key={covCode}
                                    icon={ShieldCheck}
                                    label={
                                        coverageNameMap.get(covCode) || covCode
                                    }
                                    count={covTotal}
                                    variant="blue"
                                >
                                    {/* Direct coverage items (no LOB) */}
                                    <TermList
                                        items={covNode.items}
                                        onView={onView}
                                        onEdit={onEdit}
                                        onDelete={onDelete}
                                        showHeader={covNode.items.length > 0}
                                        lobSubLobData={lobSubLobData}
                                    />

                                    {/* LOB sub-groups within this coverage */}
                                    {lobKeys.length > 0 && (
                                        <div className="space-y-2.5 p-3">
                                            {lobKeys.map((lobKey) => {
                                                const lobNode =
                                                    covNode.byLob[lobKey]
                                                const lobTotal =
                                                    countLobNode(lobNode)

                                                return (
                                                    <SubGroup
                                                        key={lobKey}
                                                        icon={Layers}
                                                        label={getLobDisplay(
                                                            lobSubLobData,
                                                            lobKey
                                                        )}
                                                        count={lobTotal}
                                                        variant="amber"
                                                    >
                                                        <LobNodeContent
                                                            node={lobNode}
                                                            onView={onView}
                                                            onEdit={onEdit}
                                                            onDelete={onDelete}
                                                        />
                                                    </SubGroup>
                                                )
                                            })}
                                        </div>
                                    )}
                                </SubGroup>
                            )
                        })}
                    </div>
                </SectionCard>
            )}
        </div>
    )
}
