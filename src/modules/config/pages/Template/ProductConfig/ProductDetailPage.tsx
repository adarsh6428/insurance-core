import { FileCode, Pencil, Plus, Settings, Star } from 'lucide-react'
import React from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Tabs, TabPanel } from '@/components/ui/Tabs'

import { ConfigurationSlidePanel } from '../../../components/Template/ConfigurationSlidePanel'
import { ProductAccessSlidePanel } from '../../../components/Template/ProductAccessSlidePanel'
import { TemplateDataTable } from '../../../components/Template/TemplateDataTable'
import { useTemplateProductDetail } from '../../../hooks/Template/useTemplateProductDetail'

// ─── Component ────────────────────────────────────────────────────────────────
export const ProductDetailPage: React.FC = () => {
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
        // Mapping tabs
        mappingTabs,
        activeMappingTab,
        setActiveMappingTab,
        // History sub-tabs
        historySubTabs,
        activeHistorySubTab,
        setActiveHistorySubTab,
        // Product access data
        productAccessData,
        productAccessColumns,
        isProductAccessLoading,
        isProductAccessError,
        searchKeys,
        // Selection
        selectedProductUid,
        handleSelectProduct,
        // Save default
        isSavingDefault,
        handleSaveDefault,
        // Add/Edit panel
        isAddEditPanelOpen,
        handleOpenAddEditPanel,
        handleCloseAddEditPanel,
        productMasterList,
        isProductMasterLoading,
        isSavingProducts,
        handleSaveProducts,
        // Configuration panel
        configProduct,
        isSavingConfig,
        handleCloseConfigPanel,
        handleSaveConfig,
        // Navigation
        handleBack,
    } = useTemplateProductDetail()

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

    // ─── Shared error / loading / empty states ───────────────────────────────
    const renderError = () => (
        <div className="flex flex-col items-center justify-center h-48 bg-white dark:bg-slate-800 rounded-xl border border-red-200 dark:border-red-800 p-6">
            <p className="text-sm text-red-500 dark:text-red-400">
                {t(
                    'config.template.detail.errorLoading',
                    'Failed to load data. Please try again.'
                )}
            </p>
        </div>
    )

    const renderPlaceholder = (messageKey: string, fallback: string) => (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8">
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-500">
                <FileCode className="w-12 h-12 mb-3 opacity-40" />
                <p className="text-sm font-medium">{t(messageKey, fallback)}</p>
            </div>
        </div>
    )

    // ─── Action buttons for Product Access table ─────────────────────────────
    const productAccessActions = (
        <>
            <Button
                variant="outline"
                size="sm"
                onClick={handleSaveDefault}
                loading={isSavingDefault}
                disabled={!selectedProductUid}
                icon={<Star className="w-3.5 h-3.5" />}
            >
                {t('config.template.detail.saveDefault', 'Save as Default')}
            </Button>
            <Button
                variant="primary"
                size="sm"
                onClick={handleOpenAddEditPanel}
                icon={<Pencil className="w-3.5 h-3.5" />}
            >
                {t('config.template.detail.addEditProduct', 'Add/Edit Product')}
            </Button>
        </>
    )

    // ─── Reusable product access table (used in Setup & History Archived) ────
    const renderProductAccessTable = (
        actionLabel: string,
        actionIcon: React.ReactNode
    ) =>
        isProductAccessError ? (
            renderError()
        ) : isProductAccessLoading ? (
            <SectionLoader />
        ) : (
            <TemplateDataTable
                columns={productAccessColumns}
                data={productAccessData}
                isLoading={false}
                keyExtractor={(item) => item.templateproductaccessuid}
                searchKeys={searchKeys}
                emptyMessage={t(
                    'config.template.detail.noProductAccess',
                    'No product access data found'
                )}
                actions={productAccessActions}
                onRowClick={(item) =>
                    handleSelectProduct(item.templateproductaccessuid)
                }
            />
        )

    return (
        <div className="space-y-5">
            {/* Breadcrumb */}
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            {/* Header: Template name + View mode dropdown */}
            <div className="flex items-center gap-3">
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

                    <TabPanel tabId="PRODACCESS" activeTab={activeSetupTab}>
                        {renderProductAccessTable(
                            t(
                                'config.template.detail.addEditProduct',
                                'Add/Edit Product'
                            ),
                            <Pencil className="w-3.5 h-3.5" />
                        )}
                    </TabPanel>

                    <TabPanel tabId="PRODCONFIG" activeTab={activeSetupTab}>
                        {renderPlaceholder(
                            'config.template.detail.productConfigPlaceholder',
                            'Product Config data will appear here'
                        )}
                    </TabPanel>

                    <TabPanel tabId="PROPOSAL" activeTab={activeSetupTab}>
                        {renderPlaceholder(
                            'config.template.detail.proposalPlaceholder',
                            'Proposal data will appear here'
                        )}
                    </TabPanel>
                </>
            ) : null}

            {/* ═══════════════ MAPPING VIEW ═══════════════ */}
            {viewMode === 'mapping' ? (
                <>
                    <Tabs
                        tabs={mappingTabs}
                        activeTab={activeMappingTab}
                        onChange={setActiveMappingTab}
                        variant="default"
                        size="md"
                    />

                    {/* ─── Active Mapping ──────────────────────────────── */}
                    <TabPanel
                        tabId="active-mapping"
                        activeTab={activeMappingTab}
                    >
                        {renderProductAccessTable(
                            t(
                                'config.template.detail.addMapping',
                                'Add Mapping'
                            ),
                            <Plus className="w-3.5 h-3.5" />
                        )}
                    </TabPanel>

                    {/* ─── History Archived ─────────────────────────────── */}
                    <TabPanel
                        tabId="history-archived"
                        activeTab={activeMappingTab}
                    >
                        <div className="space-y-4">
                            {/* Sub-tabs inside History Archived */}
                            <Tabs
                                tabs={historySubTabs}
                                activeTab={activeHistorySubTab}
                                onChange={setActiveHistorySubTab}
                                variant="pills"
                                size="sm"
                            />

                            <TabPanel
                                tabId="history-prodaccess"
                                activeTab={activeHistorySubTab}
                            >
                                {renderProductAccessTable(
                                    t(
                                        'config.template.detail.addEditProduct',
                                        'Add/Edit Product'
                                    ),
                                    <Pencil className="w-3.5 h-3.5" />
                                )}
                            </TabPanel>
                        </div>
                    </TabPanel>
                </>
            ) : null}

            {/* ═══════════════ ADD/EDIT SLIDE PANEL ═══════════════ */}
            <ProductAccessSlidePanel
                isOpen={isAddEditPanelOpen}
                onClose={handleCloseAddEditPanel}
                productMasterList={productMasterList}
                isLoading={isProductMasterLoading}
                existingProducts={productAccessData}
                onSave={handleSaveProducts}
                isSaving={isSavingProducts}
            />

            {/* ═══════════════ CONFIGURATION SLIDE PANEL ═══════════════ */}
            <ConfigurationSlidePanel
                isOpen={!!configProduct}
                onClose={handleCloseConfigPanel}
                product={configProduct}
                onSave={handleSaveConfig}
                isSaving={isSavingConfig}
            />
        </div>
    )
}
