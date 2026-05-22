/**
 * KeywordSetKeywordsPanel
 * Expandable row content showing keywords configured within a keyword set.
 * Supports edit (opens AddNewInputDrawer) and delete actions.
 */

import { useMemo } from 'react'
import { Pencil, Trash2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { DeleteConfirmModal } from '@/components/ui'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { useKeywordSetKeywords } from '../hooks/useKeywordSetKeywords'
import type { IKeywordSetItem } from '../types'
import type { ProductKeyword } from '@modules/config/types/inputKeywords/NewKeywordListV1Types'

interface KeywordSetKeywordsPanelProps {
    keywordSet: IKeywordSetItem
    onEditKeyword: (keyword: ProductKeyword) => void
}

export function KeywordSetKeywordsPanel({
    keywordSet,
    onEditKeyword,
}: KeywordSetKeywordsPanelProps) {
    const { t } = useTranslation()

    const {
        keywords,
        isLoading,
        refetch,
        deleteTarget,
        setDeleteTarget,
        handleDeleteKeyword,
        handleConfirmDeleteKeyword,
        isDeleting,
    } = useKeywordSetKeywords(keywordSet.keywordsetcode)

    const columns = useMemo<IDraggableColumn<ProductKeyword>[]>(
        () => [
            {
                key: 'keyword',
                header: t('config.keywordSet.keyword', 'Keyword'),
                render: (item) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'keywordcaption',
                header: t('config.keywordSet.caption', 'Caption'),
                render: (item) => item.keywordcaption || '-',
            },
            {
                key: 'keyworddatatype',
                header: t('config.keywordSet.dataType', 'Data Type'),
                render: (item) => item.keyworddatatype || '-',
            },
            {
                key: 'keywordsection',
                header: t('config.keywordSet.section', 'Section'),
                render: (item) => item.keywordsection || '-',
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                render: (item) => (
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                onEditKeyword(item)
                            }}
                            title={t('common.edit', 'Edit')}
                        >
                            <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteKeyword(item)
                            }}
                            title={t('common.delete', 'Delete')}
                        >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                    </div>
                ),
            },
        ],
        [t, onEditKeyword, handleDeleteKeyword]
    )

    return (
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t(
                        'config.keywordSet.keywordsInSet',
                        'Keywords in "{{setCode}}"',
                        { setCode: keywordSet.keywordsetcode }
                    )}
                </h4>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => refetch()}
                    title={t('common.refresh', 'Refresh')}
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                </Button>
            </div>

            {isLoading ? (
                <SectionLoader />
            ) : (
                <DraggableTable<ProductKeyword>
                    columns={columns}
                    data={keywords}
                    keyExtractor={(item) =>
                        String(item.keywordid ?? item.keyword)
                    }
                    config={{ enableSort: true }}
                    emptyMessage={t(
                        'config.keywordSet.noKeywords',
                        'No keywords configured in this set'
                    )}
                />
            )}

            <DeleteConfirmModal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDeleteKeyword}
                isDeleting={isDeleting}
                title={t(
                    'config.keywordSet.deleteKeywordTitle',
                    'Delete Keyword'
                )}
                message={t(
                    'config.keywordSet.deleteKeywordConfirm',
                    'Are you sure you want to delete "{{name}}"? This action cannot be undone.',
                    { name: deleteTarget?.keyword || '' }
                )}
            />
        </div>
    )
}
