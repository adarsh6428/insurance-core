import {
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    Settings,
} from 'lucide-react'
import React, { useMemo, useState } from 'react'

import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IErrorsSectionProps,
    ITemplateErrorItem,
    ISystemErrorItem,
    IProductStandardErrorItem,
    IProductMasterItem,
    IProductCustomErrorItem,
} from '../../../types/Template/template.types'
import { ErrorConfigModal } from './ErrorConfigModal'
import { ProductStandardErrorConfigModal } from './ProductStandardErrorConfigModal'
import { SystemErrorConfigModal } from './SystemErrorConfigModal'
import { useErrorsSection } from './useErrorsSection'

// ─── Constants ───────────────────────────────────────────────────────────────

const ERROR_TABS = [
    { id: 'API', label: 'API' },
    { id: 'PRODUCT', label: 'Product' },
    { id: 'SYSTEM', label: 'System' },
]

const PRODUCT_SUB_TABS = [
    { id: 'STANDARD', label: 'Standard' },
    { id: 'CUSTOM', label: 'Custom' },
]

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ─── Component ───────────────────────────────────────────────────────────────

export const ErrorsSection: React.FC<IErrorsSectionProps> = ({
    templateId,
    companycode,
}) => {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState(ERROR_TABS[0].id)
    const [activeProductSubTab, setActiveProductSubTab] = useState(
        PRODUCT_SUB_TABS[0].id
    )

    // ─── Hook data ────────────────────────────────────────────────────────────
    const {
        errors: apiErrors,
        columns: apiColumns,
        searchKeys: apiSearchKeys,
        isLoading: isApiLoading,
        refetchErrors,
        systemErrors,
        systemColumns,
        systemSearchKeys,
        isSystemLoading,
        refetchSystemErrors,
        productStandardErrors,
        productStandardColumns,
        productStandardSearchKeys,
        isProductStandardLoading,
        refetchProductStandardErrors,
        productCustomItems,
        productCustomColumns,
        productCustomSearchKeys,
        isProductCustomLoading,
        selectedProduct,
        handleProductCustomClick,
        handleProductCustomBack,
        productCustomErrors,
        productCustomErrorColumns,
        productCustomErrorSearchKeys,
        isProductCustomErrorLoading,
    } = useErrorsSection({
        templateId,
        companycode,
        activeTab,
        activeProductSubTab,
    })

    // ─── Modal state ──────────────────────────────────────────────────────────
    const [apiConfigItem, setApiConfigItem] =
        useState<ITemplateErrorItem | null>(null)
    const [systemConfigItem, setSystemConfigItem] =
        useState<ISystemErrorItem | null>(null)
    const [productStandardConfigItem, setProductStandardConfigItem] =
        useState<IProductStandardErrorItem | null>(null)

    // ─── Resolve data per active tab ──────────────────────────────────────────
    const isApiTab = activeTab === 'API'
    const isProductTab = activeTab === 'PRODUCT'
    const isSystemTab = activeTab === 'SYSTEM'

    // ─── Table Columns per tab ──────────────────────────────────────────────
    const apiColumnsWithActions = useMemo(
        () => [
            ...apiColumns,
            {
                key: 'actions',
                header: '',
                align: 'right' as const,
                width: '4rem',
                cellType: 'actions' as const,
                render: (item: ITemplateErrorItem) => (
                    <div
                        className="flex justify-end items-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <TooltipIconButton
                            tooltip={t('common.settings', 'Settings')}
                            icon={<Settings className="w-4 h-4" />}
                            onClick={() => setApiConfigItem(item)}
                            className="p-1.5! text-primary-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                        />
                    </div>
                ),
            },
        ],
        [apiColumns, t]
    )

    const systemColumnsWithActions = useMemo(
        () => [
            ...systemColumns,
            {
                key: 'actions',
                header: '',
                align: 'right' as const,
                width: '4rem',
                cellType: 'actions' as const,
                render: (item: ISystemErrorItem) => (
                    <div
                        className="flex justify-end items-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <TooltipIconButton
                            tooltip={t('common.settings', 'Settings')}
                            icon={<Settings className="w-4 h-4" />}
                            onClick={() => setSystemConfigItem(item)}
                            className="p-1.5! text-primary-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                        />
                    </div>
                ),
            },
        ],
        [systemColumns, t]
    )

    const productStandardColumnsWithActions = useMemo(
        () => [
            ...productStandardColumns,
            {
                key: 'actions',
                header: '',
                align: 'right' as const,
                width: '4rem',
                cellType: 'actions' as const,
                render: (item: IProductStandardErrorItem) => (
                    <div
                        className="flex justify-end items-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <TooltipIconButton
                            tooltip={t('common.settings', 'Settings')}
                            icon={<Settings className="w-4 h-4" />}
                            onClick={() => setProductStandardConfigItem(item)}
                            className="p-1.5! text-primary-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                        />
                    </div>
                ),
            },
        ],
        [productStandardColumns, t]
    )

    const productCustomColumnsWithActions = useMemo(
        () => [
            ...productCustomColumns,
            {
                key: 'actions',
                header: '',
                align: 'right' as const,
                width: '4rem',
                cellType: 'actions' as const,
                render: (item: IProductMasterItem) => (
                    <div
                        className="flex justify-end items-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <TooltipIconButton
                            tooltip={t('common.view', 'View')}
                            icon={<ChevronRight className="w-4 h-4" />}
                            onClick={() => handleProductCustomClick(item)}
                            className="p-1.5! text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                        />
                    </div>
                ),
            },
        ],
        [productCustomColumns, t, handleProductCustomClick]
    )

    const tabs = useMemo(
        () =>
            ERROR_TABS.map((tab) => ({
                id: tab.id,
                label: t(
                    `config.template.content.errors.tab.${tab.id.toLowerCase()}`,
                    tab.label
                ),
            })),
        [t]
    )

    const productSubTabs = useMemo(
        () =>
            PRODUCT_SUB_TABS.map((tab) => ({
                id: tab.id,
                label: t(
                    `config.template.content.errors.product.${tab.id.toLowerCase()}`,
                    tab.label
                ),
            })),
        [t]
    )

    const tableContainerClass =
        'bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden'
    const emptyIcon = (
        <AlertTriangle className="w-10 h-10 text-slate-300 dark:text-slate-600" />
    )
    const emptyMessage = t(
        'config.template.content.errors.noErrors',
        'No errors found'
    )

    return (
        <>
            <div className="space-y-3">
                {/* Sub-tabs: API | Product | System */}
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="boxed"
                    size="sm"
                />

                {/* API tab table */}
                {isApiTab ? (
                    <div className={tableContainerClass}>
                        <DraggableTable<ITemplateErrorItem>
                            columns={apiColumnsWithActions}
                            data={apiErrors}
                            keyExtractor={(item) => item.apimsguid}
                            config={TABLE_CONFIG}
                            pagination={PAGINATION_CONFIG}
                            loading={isApiLoading}
                            searchKeys={apiSearchKeys}
                            emptyMessage={emptyMessage}
                            emptyIcon={emptyIcon}
                        />
                    </div>
                ) : null}

                {/* System tab table */}
                {isSystemTab ? (
                    <div className={tableContainerClass}>
                        <DraggableTable<ISystemErrorItem>
                            columns={systemColumnsWithActions}
                            data={systemErrors}
                            keyExtractor={(item) => String(item.messageid)}
                            config={TABLE_CONFIG}
                            pagination={PAGINATION_CONFIG}
                            loading={isSystemLoading}
                            searchKeys={systemSearchKeys}
                            emptyMessage={emptyMessage}
                            emptyIcon={emptyIcon}
                        />
                    </div>
                ) : null}

                {/* Product tab with Standard / Custom sub-tabs */}
                {isProductTab ? (
                    <div className="space-y-3">
                        <Tabs
                            tabs={productSubTabs}
                            activeTab={activeProductSubTab}
                            onChange={setActiveProductSubTab}
                            variant="boxed"
                            size="sm"
                        />

                        {activeProductSubTab === 'STANDARD' ? (
                            <div className={tableContainerClass}>
                                <DraggableTable<IProductStandardErrorItem>
                                    columns={productStandardColumnsWithActions}
                                    data={productStandardErrors}
                                    keyExtractor={(item) =>
                                        String(item.errorcode)
                                    }
                                    config={TABLE_CONFIG}
                                    pagination={PAGINATION_CONFIG}
                                    loading={isProductStandardLoading}
                                    searchKeys={productStandardSearchKeys}
                                    emptyMessage={emptyMessage}
                                    emptyIcon={emptyIcon}
                                />
                            </div>
                        ) : null}

                        {activeProductSubTab === 'CUSTOM' ? (
                            selectedProduct ? (
                                <div className="space-y-3">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleProductCustomBack}
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                        {selectedProduct.productname}
                                    </Button>
                                    <div className={tableContainerClass}>
                                        <DraggableTable<IProductCustomErrorItem>
                                            columns={productCustomErrorColumns}
                                            data={productCustomErrors}
                                            keyExtractor={(item) =>
                                                item.validationcode
                                            }
                                            config={TABLE_CONFIG}
                                            pagination={PAGINATION_CONFIG}
                                            loading={
                                                isProductCustomErrorLoading
                                            }
                                            searchKeys={
                                                productCustomErrorSearchKeys
                                            }
                                            emptyMessage={emptyMessage}
                                            emptyIcon={emptyIcon}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className={tableContainerClass}>
                                    <DraggableTable<IProductMasterItem>
                                        columns={
                                            productCustomColumnsWithActions
                                        }
                                        data={productCustomItems}
                                        keyExtractor={(item) =>
                                            String(item.productid)
                                        }
                                        config={TABLE_CONFIG}
                                        pagination={PAGINATION_CONFIG}
                                        loading={isProductCustomLoading}
                                        searchKeys={productCustomSearchKeys}
                                        emptyMessage={emptyMessage}
                                        emptyIcon={emptyIcon}
                                    />
                                </div>
                            )
                        ) : null}
                    </div>
                ) : null}
            </div>

            {/* API Error Config Modal */}
            <ErrorConfigModal
                isOpen={!!apiConfigItem}
                templateId={templateId}
                companycode={companycode}
                item={apiConfigItem}
                onClose={() => setApiConfigItem(null)}
                onSaveSuccess={refetchErrors}
            />

            {/* System Error Config Modal */}
            <SystemErrorConfigModal
                isOpen={!!systemConfigItem}
                templateId={templateId}
                companycode={companycode}
                item={systemConfigItem}
                onClose={() => setSystemConfigItem(null)}
                onSaveSuccess={refetchSystemErrors}
            />

            {/* Product Standard Error Config Modal */}
            <ProductStandardErrorConfigModal
                isOpen={!!productStandardConfigItem}
                templateId={templateId}
                item={productStandardConfigItem}
                onClose={() => setProductStandardConfigItem(null)}
                onSaveSuccess={refetchProductStandardErrors}
            />
        </>
    )
}
