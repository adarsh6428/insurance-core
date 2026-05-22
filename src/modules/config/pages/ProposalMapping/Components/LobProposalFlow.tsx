import { clsx } from 'clsx'
import {
    FileText,
    Plus,
    Pencil,
    Trash2,
    Star,
    Settings,
    Search,
} from 'lucide-react'
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Button,
    Badge,
    ConfirmModal,
    ListingHeader,
    Pagination,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import type { KeywordGroup } from '../../../types/LobSetup'
import {
    useLobProposalData,
    useSaveKeywordGroup,
    useDeleteKeywordGroup,
} from '../../../hooks/LobSetup/useProposalMapping'
import type { ProposalGroupFormData } from '../schemas/proposalGroup.schema'
import { ProposalGroupModal } from './ProposalGroupModal'

interface LobProposalFlowProps {
    lobCode: string | null
    subLobCode: string | null
}

export function LobProposalFlow({ lobCode, subLobCode }: LobProposalFlowProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { selectedConfig, setSelectedConfig } = useAuthStore()

    const { keywordGroups, isLoading } = useLobProposalData(lobCode, subLobCode)

    const saveMutation = useSaveKeywordGroup()
    const deleteMutation = useDeleteKeywordGroup()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<KeywordGroup | null>(null)
    const [deleteItem, setDeleteItem] = useState<KeywordGroup | null>(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    const PAGE_SIZE = 10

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

    // ============ HANDLERS ============

    const handleAdd = () => {
        setEditItem(null)
        setIsModalOpen(true)
    }

    const handleEdit = (group: KeywordGroup) => {
        setEditItem(group)
        setIsModalOpen(true)
    }

    const handleSave = (data: ProposalGroupFormData) => {
        saveMutation.mutate(
            {
                keywordgroupname: data.keywordgroupname,
                keywordgroupid: editItem?.keywordgroupid,
                isdefault: data.isdefault,
            },
            {
                onSuccess: () => {
                    setIsModalOpen(false)
                    setEditItem(null)
                },
            }
        )
    }

    const handleDelete = () => {
        if (!deleteItem) return
        deleteMutation.mutate(deleteItem.keywordgroupid, {
            onSuccess: () => setDeleteItem(null),
        })
    }

    const handleSetDefault = (group: KeywordGroup) => {
        saveMutation.mutate({
            keywordgroupname: group.keywordgroupname,
            keywordgroupid: group.keywordgroupid,
            isdefault: true,
        })
    }

    const handleConfigure = (group: KeywordGroup) => {
        const nextConfig = { ...selectedConfig }
        nextConfig.transactioncode = group.transactioncode || 'ISSU'
        nextConfig.calcstep = group.calcstep || 'PROP'
        setSelectedConfig(nextConfig)

        navigate('/config/keywords', {
            state: {
                keywordgroupid: group.keywordgroupid,
                keywordgroupname: group.keywordgroupname,
            },
        })
    }

    // ============ RENDER ============

    return (
        <div className="space-y-3">
            <ListingHeader
                title={t(
                    'config.proposalMapping.lobTitle',
                    'PROPOSAL TEMPLATES'
                )}
                subtitle={t(
                    'config.proposalMapping.lobSubtitle',
                    'Manage proposal form templates for this domain. Create, edit, and configure input keywords for each template.'
                )}
                icon={FileText}
                actions={[
                    {
                        key: 'add',
                        label: t(
                            'config.proposalMapping.addNew',
                            'Add Template'
                        ),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: handleAdd,
                        variant: 'primary',
                    },
                ]}
                searchValue={searchTerm}
                onSearchChange={(value: string) => {
                    setSearchTerm(value)
                    setCurrentPage(1)
                }}
                searchPlaceholder={t(
                    'config.proposalMapping.searchPlaceholder',
                    'Search templates...'
                )}
            />

            <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {isLoading ? (
                    <div className="py-16 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
                    </div>
                ) : filteredGroups.length === 0 ? (
                    <EmptyState
                        searchTerm={searchTerm}
                        onClear={() => setSearchTerm('')}
                        onAdd={handleAdd}
                    />
                ) : (
                    <>
                        {paginatedGroups.map((group) => (
                            <ProposalGroupRow
                                key={group.keywordgroupid}
                                group={group}
                                onEdit={handleEdit}
                                onDelete={setDeleteItem}
                                onSetDefault={handleSetDefault}
                                onConfigure={handleConfigure}
                                isSettingDefault={saveMutation.isPending}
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

            <ProposalGroupModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false)
                    setEditItem(null)
                }}
                onSave={handleSave}
                isSaving={saveMutation.isPending}
                editItem={editItem}
            />

            <ConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                loading={deleteMutation.isPending}
                title={t(
                    'config.proposalMapping.deleteTitle',
                    'Delete Template'
                )}
                message={t(
                    'config.proposalMapping.deleteMessage',
                    'Are you sure you want to delete this proposal template? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                variant="danger"
                confirmationName={deleteItem?.keywordgroupname}
            />
        </div>
    )
}

// ============ SUB-COMPONENTS ============

function ProposalGroupRow({
    group,
    onEdit,
    onDelete,
    onSetDefault,
    onConfigure,
    isSettingDefault,
}: {
    group: KeywordGroup
    onEdit: (g: KeywordGroup) => void
    onDelete: (g: KeywordGroup) => void
    onSetDefault: (g: KeywordGroup) => void
    onConfigure: (g: KeywordGroup) => void
    isSettingDefault: boolean
}) {
    const { t } = useTranslation()
    const isDefault = parseMetadataDefault(group.metadata)

    return (
        <div
            className={clsx(
                'group flex flex-col sm:flex-row sm:items-center gap-3',
                'px-4 py-3.5 rounded-xl',
                'bg-white dark:bg-slate-900',
                'border border-slate-200 dark:border-slate-800',
                'hover:border-primary-200 dark:hover:border-primary-800',
                'hover:shadow-md hover:shadow-primary-500/5',
                'transition-all duration-200',
                isDefault &&
                    'ring-1 ring-amber-300 dark:ring-amber-600 border-amber-200 dark:border-amber-700'
            )}
        >
            {/* Icon + Name */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                    className={clsx(
                        'w-9 h-9 shrink-0 rounded-lg flex items-center justify-center',
                        'border transition-all duration-200',
                        isDefault
                            ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 group-hover:bg-primary-50 dark:group-hover:bg-primary-900/40 group-hover:border-primary-200'
                    )}
                >
                    <FileText
                        className={clsx(
                            'w-4 h-4 transition-colors duration-200',
                            isDefault
                                ? 'text-amber-500'
                                : 'text-slate-400 group-hover:text-primary-500'
                        )}
                    />
                </div>
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {group.keywordgroupname}
                        </span>
                        {isDefault && (
                            <Badge variant="warning" size="xs">
                                <span className="inline-flex items-center gap-0.5">
                                    <Star className="w-3 h-3" />
                                    {t(
                                        'config.proposalMapping.default',
                                        'Default'
                                    )}
                                </span>
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-medium">
                            {t(
                                'config.proposalMapping.proposalId',
                                'Proposal ID'
                            )}
                            :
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
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5 pl-12 sm:pl-0 sm:shrink-0">
                {!isDefault && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onSetDefault(group)}
                        disabled={isSettingDefault}
                        title={t(
                            'config.proposalMapping.setDefault',
                            'Set as Default'
                        )}
                    >
                        <Star className="w-3.5 h-3.5" />
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onConfigure(group)}
                    title={t(
                        'config.proposalMapping.configure',
                        'Configure Keywords'
                    )}
                >
                    <Settings className="w-3.5 h-3.5" />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(group)}
                    title={t('common.edit', 'Edit')}
                >
                    <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(group)}
                    title={t('common.delete', 'Delete')}
                    className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </Button>
            </div>
        </div>
    )
}

function EmptyState({
    searchTerm,
    onClear,
    onAdd,
}: {
    searchTerm: string
    onClear: () => void
    onAdd: () => void
}) {
    const { t } = useTranslation()

    if (searchTerm) {
        return (
            <div className="py-20 flex flex-col items-center justify-center bg-white/50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                <Search className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-4" />
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
                    {t('config.proposalMapping.noResults', 'No Results')}
                </h3>
                <p className="text-slate-500 text-sm mb-4">
                    {t(
                        'config.proposalMapping.noResultsDesc',
                        'No templates matching "{{query}}" found.',
                        { query: searchTerm }
                    )}
                </p>
                <Button variant="outline" onClick={onClear}>
                    {t('common.clearSearch', 'Clear Search')}
                </Button>
            </div>
        )
    }

    return (
        <div className="py-20 flex flex-col items-center justify-center bg-white/50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
                {t('config.proposalMapping.noTemplates', 'No Templates Yet')}
            </h3>
            <p className="text-slate-500 text-sm mb-4">
                {t(
                    'config.proposalMapping.noTemplatesDesc',
                    'Create your first proposal template to get started.'
                )}
            </p>
            <Button variant="primary" onClick={onAdd}>
                <Plus className="w-4 h-4 mr-1" />
                {t('config.proposalMapping.addNew', 'Add Template')}
            </Button>
        </div>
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
