import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, GitMerge, type LucideIcon } from 'lucide-react'

import { TooltipIconButton } from '@/components/ui/Tooltip'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store'
import type { IKeywordValueItem } from '../../../types/UW/uwRates.types'
import { useRulesGroupsSets } from '../../../hooks/STPRules/useRulesGroupsSets'
import type { STPRulesGroupsSetsProps } from '@/modules/config/types'

export function STPRulesGroupsSets({
    title,
    subtitle,
    icon,
    basePath = '/config/stp-rules/rules',
}: STPRulesGroupsSetsProps = {}) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { data, isLoading } = useRulesGroupsSets()
    const { selectedConfig, setSelectedConfig } = useAuthStore()
    const [searchTerm, setSearchTerm] = useState('')

    const handleNavigateToDetail = useCallback(
        (item: IKeywordValueItem) => {
            const isAllLob = item.keyword === ''
            setSelectedConfig({
                ...selectedConfig,
                lob: isAllLob ? null : item.keywordvalue,
            })
            navigate(`${basePath}/${encodeURIComponent(item.keywordvalue)}`)
        },
        [selectedConfig, setSelectedConfig, navigate, basePath]
    )

    const ALL_LOB_ITEM: IKeywordValueItem = useMemo(
        () => ({
            keyword: '',
            keywordvalue: t('config.stp.allLob', 'All'),
            keyworddisplay: t('config.stp.allLob', 'All'),
        }),
        [t]
    )

    const tableData = useMemo(() => {
        const seen = new Set<string>()
        const unique: IKeywordValueItem[] = []
        for (const item of [ALL_LOB_ITEM, ...data]) {
            const key = `${item.keywordvalue}_${item.keyworddisplay}`
            if (!seen.has(key)) {
                seen.add(key)
                unique.push(item)
            }
        }
        if (!searchTerm.trim()) return unique
        const term = searchTerm.toLowerCase()
        return unique.filter(
            (item) =>
                item.keywordvalue.toLowerCase().includes(term) ||
                item.keyworddisplay.toLowerCase().includes(term)
        )
    }, [ALL_LOB_ITEM, data, searchTerm])

    const columns: IDraggableColumn<IKeywordValueItem>[] = useMemo(
        () => [
            {
                key: 'keywordvalue',
                header: t('config.stp.lobCode', 'LOB Code'),
                sortable: true,
                minWidth: '140px',
                render: (item: IKeywordValueItem) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.keywordvalue}
                    </span>
                ),
            },
            {
                key: 'keyworddisplay',
                header: t('config.stp.lobDescription', 'LOB Description'),
                sortable: true,
                minWidth: '180px',
                render: (item: IKeywordValueItem) => (
                    <span className="text-slate-700 dark:text-slate-300">
                        {item.keyworddisplay}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: '',
                align: 'center' as const,
                width: '50px',
                render: (item: IKeywordValueItem) => (
                    <TooltipIconButton
                        tooltip="View detail"
                        icon={<ChevronRight className="w-4 h-4" />}
                        onClick={() => handleNavigateToDetail(item)}
                    />
                ),
            },
        ],
        [t, handleNavigateToDetail]
    )

    return (
        <div className="space-y-5">
            <ListingHeader
                title={
                    title ??
                    t('config.stp.rulesGroupsSets', 'Rules/Groups/Sets')
                }
                subtitle={
                    subtitle ??
                    t(
                        'config.stp.rulesGroupsSetsDesc',
                        'Manage STP rules, groups and rule sets'
                    )
                }
                icon={icon ?? GitMerge}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'config.stp.searchLobPlaceholder',
                    'Search LOB...'
                )}
            />

            <DraggableTable<IKeywordValueItem>
                columns={columns}
                data={tableData}
                keyExtractor={(item) =>
                    `${item.keywordvalue}_${item.keyworddisplay}`
                }
                loading={isLoading}
                stickyHeader
                emptyMessage={t('config.stp.noData', 'No data available')}
                config={{
                    enableDragDrop: false,
                    enableSearch: false,
                    enableSort: true,
                    enablePagination: true,
                }}
                pagination={{
                    type: 'arrowpage' as const,
                    pageSize: 10,
                }}
            />
        </div>
    )
}
