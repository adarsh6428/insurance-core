import { ArrowLeft, FileCode, Package, Search } from 'lucide-react'
import React from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { Input } from '@/components/ui/form-inputs/Input'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'

import { useTemplateProducts } from './hooks/useTemplateProducts'
import type { ITemplateProductAccessRow } from './hooks/useTemplateProducts'

// ─── Table config ─────────────────────────────────────────────────────────────
const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ─── Component ────────────────────────────────────────────────────────────────
export const TemplateProductsPage: React.FC = () => {
    const {
        t,
        templateId,
        productAccessData,
        columns,
        isLoading,
        isError,
        searchKeys,
        handleBack,
    } = useTemplateProducts()

    const [searchTerm, setSearchTerm] = React.useState('')

    // ─── Breadcrumb ──────────────────────────────────────────────────────
    const breadcrumbItems: BreadcrumbItem[] = [
        {
            label: t('product.title', 'Product'),
            href: '/product/products',
            icon: <Package className="w-3.5 h-3.5" />,
        },
        {
            label: t('product.productAccess', 'Product Access'),
        },
    ]

    return (
        <div className="space-y-5">
            {/* Breadcrumb */}
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            {/* Header */}
            <div className="flex items-center gap-3">
                <button
                    onClick={handleBack}
                    className="flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-primary-900/20 transition-colors"
                    aria-label={t('common.back', 'Back')}
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>

                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 truncate">
                    {t('product.productAccess', 'Product Access')}
                </h1>

                {templateId && (
                    <span className="text-sm text-slate-500 dark:text-slate-400 truncate">
                        ({templateId})
                    </span>
                )}
            </div>

            {/* Error state */}
            {isError ? (
                <div className="flex flex-col items-center justify-center h-48 bg-white dark:bg-slate-800 rounded-xl border border-red-200 dark:border-red-800 p-6">
                    <p className="text-sm text-red-500 dark:text-red-400">
                        {t(
                            'common.errorLoading',
                            'Failed to load data. Please try again.'
                        )}
                    </p>
                </div>
            ) : isLoading ? (
                <SectionLoader />
            ) : (
                <div className="space-y-3">
                    {/* Search */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="w-64">
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t('common.search', 'Search...')}
                                size="sm"
                                leftIcon={
                                    <Search className="w-4 h-4 text-slate-400" />
                                }
                            />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="max-h-[calc(100vh-320px)] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
                        <DraggableTable<ITemplateProductAccessRow>
                            columns={columns}
                            data={productAccessData}
                            keyExtractor={(item) =>
                                item.templateproductaccessuid
                            }
                            config={TABLE_CONFIG}
                            pagination={PAGINATION_CONFIG}
                            loading={false}
                            searchTerm={searchTerm}
                            searchKeys={searchKeys}
                            stickyHeader
                            emptyMessage={t(
                                'product.noProductAccess',
                                'No product access data found'
                            )}
                            emptyIcon={
                                <FileCode className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                            }
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
