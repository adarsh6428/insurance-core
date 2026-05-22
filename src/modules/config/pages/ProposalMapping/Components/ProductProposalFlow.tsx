import { clsx } from 'clsx'
import { FileText, Check, Link2, Star, Search, Save } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Button, Badge, ListingHeader, Pagination } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type { KeywordGroup } from '../../../types/LobSetup'
import {
    useProductProposalData,
    useSaveKeywordGroupProductMapping,
} from '../../../hooks/LobSetup/useProposalMapping'

const PAGE_SIZE = 10

interface ProductProposalFlowProps {
    lobCode: string | null
    subLobCode: string | null
}

export function ProductProposalFlow({
    lobCode,
    subLobCode,
}: ProductProposalFlowProps) {
    const { t } = useTranslation()

    const { keywordGroups, mappings, isLoading } = useProductProposalData(
        lobCode,
        subLobCode
    )

    const saveMappingMutation = useSaveKeywordGroupProductMapping()

    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    // Determine currently mapped group
    const currentMapping = useMemo(() => {
        if (mappings.length > 0) return mappings[0]
        return null
    }, [mappings])

    // If no explicit selection, default to current mapping
    const activeSelection =
        selectedGroupId ?? currentMapping?.keywordgroupid ?? null

    // ============ FILTERED + PAGINATED DATA ============

    const filteredGroups = useMemo(() => {
        if (!searchTerm) return keywordGroups
        const q = searchTerm.toLowerCase()
        return keywordGroups.filter((g) =>
            g.keywordgroupname?.toLowerCase().includes(q)
        )
    }, [keywordGroups, searchTerm])

    const paginatedGroups = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE
        return filteredGroups.slice(start, start + PAGE_SIZE)
    }, [filteredGroups, currentPage])

    // Reset page when search changes
    const handleSearchChange = (value: string) => {
        setSearchTerm(value)
        setCurrentPage(1)
    }

    const handleSaveMapping = () => {
        if (!activeSelection) return
        saveMappingMutation.mutate(
            {
                keywordgroupid: activeSelection,
                fromversionid: 1,
            },
            {
                onSuccess: () => setSelectedGroupId(null),
            }
        )
    }

    const hasChanges =
        activeSelection !== null &&
        activeSelection !== currentMapping?.keywordgroupid

    return (
        <div className="space-y-3">
            <ListingHeader
                title={t(
                    'config.proposalMapping.productTitle',
                    'MAP PROPOSAL TEMPLATE'
                )}
                subtitle={t(
                    'config.proposalMapping.productSubtitle',
                    'Select a proposal template to map with this product. Only one template can be active at a time.'
                )}
                icon={Link2}
                actions={[
                    {
                        key: 'save',
                        label: t(
                            'config.proposalMapping.saveMapping',
                            'Save Mapping'
                        ),
                        icon: <Save className="w-4 h-4" />,
                        onClick: handleSaveMapping,
                        variant: 'primary',
                        loading: saveMappingMutation.isPending,
                        disabled: !hasChanges,
                    },
                ]}
                searchValue={searchTerm}
                onSearchChange={handleSearchChange}
                searchPlaceholder={t(
                    'config.proposalMapping.searchPlaceholder',
                    'Search templates...'
                )}
                hiddenControls={['filter', 'sort']}
            />

            <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {isLoading ? (
                    <div className="py-16 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
                    </div>
                ) : filteredGroups.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center bg-white/50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                        {searchTerm ? (
                            <>
                                <Search className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-4" />
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
                                    {t(
                                        'config.proposalMapping.noResults',
                                        'No Results'
                                    )}
                                </h3>
                                <p className="text-slate-500 text-sm mb-4">
                                    {t(
                                        'config.proposalMapping.noResultsDesc',
                                        'No templates matching "{{query}}" found.',
                                        { query: searchTerm }
                                    )}
                                </p>
                                <Button
                                    variant="outline"
                                    onClick={() => handleSearchChange('')}
                                >
                                    {t('common.clearSearch', 'Clear Search')}
                                </Button>
                            </>
                        ) : (
                            <>
                                <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-4" />
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
                                    {t(
                                        'config.proposalMapping.noGroupsAvailable',
                                        'No Templates Available'
                                    )}
                                </h3>
                                <p className="text-slate-500 text-sm">
                                    {t(
                                        'config.proposalMapping.noGroupsDesc',
                                        'Create proposal templates in the LOB setup first before mapping to products.'
                                    )}
                                </p>
                            </>
                        )}
                    </div>
                ) : (
                    <>
                        {paginatedGroups.map((group) => (
                            <SelectableGroupRow
                                key={group.keywordgroupid}
                                group={group}
                                isSelected={
                                    activeSelection === group.keywordgroupid
                                }
                                isMapped={
                                    currentMapping?.keywordgroupid ===
                                    group.keywordgroupid
                                }
                                onSelect={() =>
                                    setSelectedGroupId(group.keywordgroupid)
                                }
                            />
                        ))}

                        <Pagination
                            currentPage={currentPage}
                            pageSize={PAGE_SIZE}
                            totalCount={filteredGroups.length}
                            onPageChange={setCurrentPage}
                        />
                    </>
                )}
            </div>
        </div>
    )
}

// ============ SUB-COMPONENTS ============

function SelectableGroupRow({
    group,
    isSelected,
    isMapped,
    onSelect,
}: {
    group: KeywordGroup
    isSelected: boolean
    isMapped: boolean
    onSelect: () => void
}) {
    const { t } = useTranslation()
    const isDefault = parseMetadataDefault(group.metadata)

    return (
        <button
            type="button"
            onClick={onSelect}
            className={clsx(
                'w-full text-left flex items-center gap-3',
                'px-4 py-3.5 rounded-xl',
                'border transition-all duration-200 cursor-pointer',
                isSelected
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-700 ring-1 ring-primary-200 dark:ring-primary-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800 hover:shadow-sm'
            )}
        >
            {/* Radio indicator */}
            <div
                className={clsx(
                    'w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center transition-all duration-200',
                    isSelected
                        ? 'border-primary-500 bg-primary-500'
                        : 'border-slate-300 dark:border-slate-600'
                )}
            >
                {isSelected && (
                    <div className="w-2 h-2 rounded-full bg-white" />
                )}
            </div>

            {/* Icon */}
            <div
                className={clsx(
                    'w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border transition-all duration-200',
                    isSelected
                        ? 'bg-primary-100 dark:bg-primary-900/40 border-primary-200 dark:border-primary-700'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                )}
            >
                <FileText
                    className={clsx(
                        'w-4 h-4 transition-colors duration-200',
                        isSelected ? 'text-primary-500' : 'text-slate-400'
                    )}
                />
            </div>

            {/* Name + Badges */}
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span
                        className={clsx(
                            'text-sm font-semibold truncate',
                            isSelected
                                ? 'text-primary-700 dark:text-primary-300'
                                : 'text-slate-800 dark:text-slate-100'
                        )}
                    >
                        {group.keywordgroupname}
                    </span>
                    {isDefault && (
                        <Badge variant="warning" size="xs">
                            <span className="inline-flex items-center gap-0.5">
                                <Star className="w-3 h-3" />
                                {t('config.proposalMapping.default', 'Default')}
                            </span>
                        </Badge>
                    )}
                    {isMapped && (
                        <Badge variant="success" size="xs">
                            <span className="inline-flex items-center gap-0.5">
                                <Check className="w-3 h-3" />
                                {t('config.proposalMapping.mapped', 'Mapped')}
                            </span>
                        </Badge>
                    )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-400 font-medium">
                        {t('config.proposalMapping.proposalId', 'Proposal ID')}:
                    </span>
                    <code className="text-[10px] text-slate-500 font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                        {group.keywordgroupid}
                    </code>
                    <code className="text-[10px] text-slate-400 font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                        {group.transactioncode || 'ISSU'}
                    </code>
                    <code className="text-[10px] text-slate-400 font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                        {group.calcstep || 'PROP'}
                    </code>
                </div>
            </div>
        </button>
    )
}

// ============ HELPERS ============

function parseMetadataDefault(metadata: string | null | undefined): boolean {
    if (!metadata) return false
    try {
        const parsed = JSON.parse(metadata)
        return parsed?.isdefault === true
    } catch {
        return false
    }
}
