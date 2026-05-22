import { ArrowLeft, Save, Search, Settings } from 'lucide-react'
import React from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { Tabs, TabPanel } from '@/components/ui/Tabs'

import { useTemplateProposalDetail } from '../../../hooks/Template/useTemplateProposalDetail'
import { ProposalListingTab, ProposalProductMapTab } from './Components'

// ─── Component ────────────────────────────────────────────────────────────────
export const ProposalDetailPage: React.FC = () => {
    const {
        t,
        templateName,
        // View mode
        viewMode,
        viewModeOptions,
        handleViewModeChange,
        // Setup tabs
        setupTabs,
        activeSetupTab,
        setActiveSetupTab,
        // Proposal listing
        // filteredListingData,
        paginatedListingData,
        isProposalListingLoading,
        searchTerm,
        handleSearchChange,
        currentPage,
        setCurrentPage,
        totalListingCount,
        PAGE_SIZE,
        // Listing row click
        handleListingRowClick,
        // Product map
        paginatedProductMapData,
        isProductMapLoading,
        productMapSearchTerm,
        handleProductMapSearchChange,
        productMapCurrentPage,
        setProductMapCurrentPage,
        totalProductMapCount,
        proposalDropdownOptions,
        handleProposalSelect,
        getSelectedProposal,
        hasProductMapChanges,
        handleSaveProductMap,
        isSavingProductMap,
        // Navigation
        handleBack,
    } = useTemplateProposalDetail()

    // ─── Breadcrumb ──────────────────────────────────────────────────────────
    const breadcrumbItems: BreadcrumbItem[] = [
        {
            label: t('config.source.title', 'Source Config'),
            href: '/config/source',
            icon: <Settings className="w-3.5 h-3.5" />,
        },
        {
            label: t('config.template.title', 'Template'),
            href: '/config/template',
        },
        {
            label: templateName,
        },
    ]

    const isProductMapTab = activeSetupTab === 'PROPOSAL_PRODUCT_MAP'

    // ─── Active search state based on current tab ────────────────────────────
    const activeSearchValue = isProductMapTab
        ? productMapSearchTerm
        : searchTerm
    const activeSearchHandler = isProductMapTab
        ? handleProductMapSearchChange
        : handleSearchChange
    const activeSearchPlaceholder = isProductMapTab
        ? t('config.template.proposal.searchProducts', 'Search products...')
        : t('config.template.proposal.searchPlaceholder', 'Search...')

    return (
        <div className="space-y-5">
            {/* Breadcrumb */}
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            {/* Header: Back arrow + Template name + View mode + Search + Save */}
            <div className="flex items-center gap-3">
                <IconButton
                    icon={<ArrowLeft className="w-5 h-5" />}
                    onClick={handleBack}
                    variant="ghost"
                    size="sm"
                    aria-label={t('common.back', 'Back')}
                />

                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 truncate">
                    {templateName}
                </h1>

                <div className="w-40">
                    <Select
                        value={viewMode}
                        onChange={(value) =>
                            handleViewModeChange(String(value))
                        }
                        options={viewModeOptions}
                        size="sm"
                    />
                </div>

                {/* Spacer to push search + save to the right */}
                <div className="flex-1" />

                {/* Search */}
                {viewMode === 'setup' ? (
                    <div className="w-56">
                        <Input
                            value={activeSearchValue}
                            onChange={(e) =>
                                activeSearchHandler(e.target.value)
                            }
                            placeholder={activeSearchPlaceholder}
                            size="sm"
                            leftIcon={<Search className="w-4 h-4" />}
                        />
                    </div>
                ) : null}

                {/* Save button — only on Product Map tab */}
                {viewMode === 'setup' && isProductMapTab ? (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSaveProductMap}
                        disabled={!hasProductMapChanges || isSavingProductMap}
                        loading={isSavingProductMap}
                        icon={<Save className="w-3.5 h-3.5" />}
                    >
                        {t(
                            'config.template.proposal.saveProposalProduct',
                            'Save Proposal Product'
                        )}
                    </Button>
                ) : null}
            </div>

            {/* ═══════════════ SETUP VIEW ═══════════════ */}
            {viewMode === 'setup' ? (
                <>
                    <Tabs
                        tabs={setupTabs}
                        activeTab={activeSetupTab}
                        onChange={setActiveSetupTab}
                        variant="default"
                        size="md"
                    />

                    {/* ─── Proposal Listing Tab ──────────────── */}
                    <TabPanel
                        tabId="PROPOSAL_LISTING"
                        activeTab={activeSetupTab}
                    >
                        <ProposalListingTab
                            paginatedData={paginatedListingData}
                            isLoading={isProposalListingLoading}
                            currentPage={currentPage}
                            onPageChange={setCurrentPage}
                            totalCount={totalListingCount}
                            pageSize={PAGE_SIZE}
                            onRowClick={handleListingRowClick}
                            searchTerm={searchTerm}
                        />
                    </TabPanel>

                    {/* ─── Proposal Product Map Tab ──────────── */}
                    <TabPanel
                        tabId="PROPOSAL_PRODUCT_MAP"
                        activeTab={activeSetupTab}
                    >
                        <ProposalProductMapTab
                            paginatedData={paginatedProductMapData}
                            isLoading={isProductMapLoading}
                            currentPage={productMapCurrentPage}
                            onPageChange={setProductMapCurrentPage}
                            totalCount={totalProductMapCount}
                            pageSize={10}
                            proposalOptions={proposalDropdownOptions}
                            onProposalSelect={handleProposalSelect}
                            getSelectedProposal={getSelectedProposal}
                            searchTerm={productMapSearchTerm}
                        />
                    </TabPanel>
                </>
            ) : null}
        </div>
    )
}
