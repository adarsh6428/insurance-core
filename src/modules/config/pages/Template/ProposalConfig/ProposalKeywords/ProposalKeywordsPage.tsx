import { ArrowLeft, Settings } from 'lucide-react'
import React from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { IconButton } from '@/components/ui/Button'
import { DraggableTable } from '@/components/ui/DraggableTable'

import type { ProductKeyword } from '../../../../types/inputKeywords/NewKeywordListV1Types'
import { KeywordEditPanel } from './KeywordEditPanel'
import { useProposalKeywords } from './useProposalKeywords'

export const ProposalKeywordsPage: React.FC = () => {
    const {
        t,
        proposalName,
        templateName,
        templateId,
        keywordGroupId,
        companycode,
        // Data
        keywordsData,
        isLoading,
        // Search
        searchTerm,
        handleSearchChange,
        // Table
        columns,
        searchKeys,
        // Edit panel
        editingKeyword,
        handleCloseEditPanel,
        // Navigation
        handleBack,
    } = useProposalKeywords()

    const breadcrumbItems: BreadcrumbItem[] = [
        {
            label: t('config.source.title', 'Source Config'),
            href: '/config/source',
            icon: <Settings className="w-3.5 h-3.5" />,
        },
        {
            label: t('config.template.title', 'Templates'),
            href: '/config/template',
        },
        {
            label: templateName,
            href: `/config/template/proposal/PROPOSAL/${templateId}`,
        },
        {
            label: proposalName,
        },
    ]

    return (
        <div className="space-y-5">
            {/* Breadcrumb */}
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            {/* Header */}
            <div className="flex items-center gap-3">
                <IconButton
                    icon={<ArrowLeft className="w-5 h-5" />}
                    onClick={handleBack}
                    variant="ghost"
                    size="sm"
                    aria-label={t('common.back', 'Back')}
                />

                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 truncate">
                    {proposalName}
                </h1>
            </div>

            {/* Keywords Table */}
            <DraggableTable<ProductKeyword>
                data={keywordsData}
                columns={columns}
                keyExtractor={(item) => item.keywordid ?? item.keyword}
                loading={isLoading}
                emptyMessage={t(
                    'config.template.proposal.noKeywords',
                    'No records found.'
                )}
                config={{
                    enableDragDrop: false,
                    enableSearch: true,
                    enablePagination: true,
                }}
                searchTerm={searchTerm}
                onSearchChange={handleSearchChange}
                searchPlaceholder={t(
                    'config.template.proposal.searchKeywords',
                    'search'
                )}
                searchKeys={searchKeys}
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    showPageSize: false,
                }}
                stickyHeader
            />

            {/* Edit Panel */}
            <KeywordEditPanel
                isOpen={!!editingKeyword}
                onClose={handleCloseEditPanel}
                keyword={editingKeyword}
                templateId={templateId}
                keywordGroupId={keywordGroupId}
                companycode={companycode}
            />
        </div>
    )
}
