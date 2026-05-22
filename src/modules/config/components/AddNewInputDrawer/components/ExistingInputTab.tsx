import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { Save, Search, Loader2 } from 'lucide-react'
import { Table, type Column, type PaginationProps } from '@/components/ui/Table'
import { Input } from '@/components/ui/form-inputs/Input'
import { Button } from '@/components/ui/Button'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { useListingExport } from '@/hooks/useListingExport'
import { useTranslation } from '@/context/LanguageContext'
import type { IProductKeywordFilter, ProductKeyword } from '../../../types'
import { useExistingInputLogic } from './useExistingInputLogic'

interface ExistingInputTabProps {
    apiFilter: IProductKeywordFilter
    existingKeywords: ProductKeyword[]
    selectedKeys: Set<string | number>
    onSelectionChange: (keys: Set<string | number>) => void
    onSaveSuccess: () => void
    isLobFlow?: boolean
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]
const DEFAULT_PAGE_SIZE = 10

export const ExistingInputTab: React.FC<ExistingInputTabProps> = ({
    apiFilter,
    existingKeywords,
    selectedKeys,
    onSelectionChange,
    onSaveSuccess,
    isLobFlow = false,
}) => {
    const { t } = useTranslation()
    const {
        filteredKeywords,
        isLoading,
        searchTerm,
        setSearchTerm,
        preSelectedKeys,
        isSaving,
        handleSave,
    } = useExistingInputLogic({
        apiFilter,
        existingKeywords,
        onSaveSuccess,
        isLobFlow,
    })

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

    // Reset page when search or data changes
    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, filteredKeywords.length])

    // Paginated data
    const totalItems = filteredKeywords.length
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
    const paginatedKeywords = useMemo(() => {
        const start = (currentPage - 1) * pageSize
        return filteredKeywords.slice(start, start + pageSize)
    }, [filteredKeywords, currentPage, pageSize])

    const handlePageChange = useCallback(
        (page: number) => {
            setCurrentPage(Math.max(1, Math.min(page, totalPages)))
        },
        [totalPages]
    )

    const handlePageSizeChange = useCallback((size: number) => {
        setPageSize(size)
        setCurrentPage(1)
    }, [])

    const pagination: PaginationProps = useMemo(
        () => ({
            currentPage,
            totalPages,
            totalItems,
            pageSize,
            pageSizeOptions: PAGE_SIZE_OPTIONS,
            onPageChange: handlePageChange,
            onPageSizeChange: handlePageSizeChange,
        }),
        [
            currentPage,
            totalPages,
            totalItems,
            pageSize,
            handlePageChange,
            handlePageSizeChange,
        ]
    )

    // Initialize selected keys with pre-selected (existing) keywords
    useEffect(() => {
        if (preSelectedKeys.size > 0 && selectedKeys.size === 0) {
            onSelectionChange(new Set(preSelectedKeys))
        }
    }, [preSelectedKeys, selectedKeys.size, onSelectionChange])

    const columns: Column<ProductKeyword>[] = useMemo(
        () => [
            {
                key: 'keyword',
                header: t('config.addInput.keyword', 'Keyword'),
                width: '180px',
                render: (item) => (
                    <span className="font-medium text-gray-800 dark:text-slate-200">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'keywordcaption',
                header: t('config.addInput.caption', 'Caption'),
                render: (item) => (
                    <span className="text-gray-600 dark:text-slate-400">
                        {item.keywordcaption || '—'}
                    </span>
                ),
            },
            {
                key: 'keywordsection',
                header: t('config.addInput.section', 'Section'),
                hideOnMobile: true,
                render: (item) => (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400">
                        {item.keywordsection || '—'}
                    </span>
                ),
            },
            {
                key: 'keywordtype',
                header: t('config.addInput.dataType', 'Type'),
                width: '110px',
                render: (item) => (
                    <span className="text-xs font-medium text-gray-600 dark:text-slate-400">
                        {item.keywordtype || item.keyworddatatype}
                    </span>
                ),
            },
            {
                key: 'ismandatory',
                header: t('config.addInput.mandatory', 'Required'),
                width: '90px',
                align: 'center',
                hideOnMobile: true,
                render: (item) =>
                    item.ismandatory ? (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-xs font-bold">
                            !
                        </span>
                    ) : (
                        <span className="text-gray-300 dark:text-slate-600">
                            &mdash;
                        </span>
                    ),
            },
        ],
        [t]
    )

    const newSelectionsCount = useMemo(() => {
        let count = 0
        selectedKeys.forEach((key) => {
            if (!preSelectedKeys.has(key)) count++
        })
        return count
    }, [selectedKeys, preSelectedKeys])

    // Download / export
    const { exportState, toggleDropdown, closeDropdown, handleExport } =
        useListingExport<ProductKeyword>({
            filename: `existing_keywords_${apiFilter.lob || 'all'}`,
            columns,
            sheetName: 'Keywords',
        })

    const onExportFormat = useCallback(
        (format: 'csv' | 'excel') => {
            handleExport(format, filteredKeywords)
        },
        [handleExport, filteredKeywords]
    )

    return (
        <div className="flex flex-col h-full">
            <div className="p-5 space-y-4 flex-1 overflow-y-auto min-h-0">
                {/* Search + Download */}
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t(
                                'config.addInput.searchExisting',
                                'Search keywords, captions, sections...'
                            )}
                            leftIcon={<Search className="w-4 h-4" />}
                            size="sm"
                        />
                    </div>
                    <ExportDropdown
                        isOpen={exportState.isOpen}
                        onToggle={toggleDropdown}
                        onClose={closeDropdown}
                        onExport={onExportFormat}
                        isExporting={exportState.isExporting}
                    />
                </div>

                {/* Info about pre-selected */}
                {preSelectedKeys.size > 0 && (
                    <div className="text-xs text-gray-500 dark:text-slate-400 bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded-lg">
                        {preSelectedKeys.size}{' '}
                        {t(
                            'config.addInput.alreadyAdded',
                            'keyword(s) already added to this product (pre-selected).'
                        )}
                    </div>
                )}

                {/* Table with pagination */}
                <Table<ProductKeyword>
                    columns={columns}
                    data={paginatedKeywords}
                    keyField={'keywordid' as keyof ProductKeyword}
                    selectable
                    selectedKeys={selectedKeys}
                    onSelectionChange={onSelectionChange}
                    loading={isLoading}
                    emptyMessage={t(
                        'config.addInput.noKeywords',
                        'No keywords found.'
                    )}
                    size="sm"
                    stickyHeader
                    variant="default"
                    hoverable
                    pagination={pagination}
                />
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
                <span className="text-sm text-gray-500 dark:text-slate-400">
                    {newSelectionsCount > 0
                        ? `${newSelectionsCount} new keyword(s) selected`
                        : t(
                              'config.addInput.selectKeywords',
                              'Select keywords to add'
                          )}
                </span>
                <Button
                    variant="primary"
                    size="sm"
                    icon={
                        isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )
                    }
                    onClick={() => handleSave(selectedKeys)}
                    disabled={isSaving || newSelectionsCount === 0}
                >
                    {isSaving
                        ? t('common.saving', 'Saving...')
                        : t('common.save', 'Save')}
                </Button>
            </div>
        </div>
    )
}
