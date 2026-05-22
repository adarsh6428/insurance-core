import { ArrowLeft, Settings } from 'lucide-react'
import React from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'

import { TemplateDataTable } from '../../../components/Template/TemplateDataTable'
import { useTemplateProductConfigDetail } from '../../../hooks/Template/useTemplateProductConfigDetail'
import type { IProductMasterItem } from '../../../types/Template/template.types'

// ─── Component ────────────────────────────────────────────────────────────────
export const ProductConfigDetailPage: React.FC = () => {
    const {
        t,
        templateName,
        // Product list
        productList,
        columns,
        isLoading,
        searchKeys,
        // Product filter
        selectedProductId,
        productOptions,
        handleProductFilterChange,
        // Navigation
        handleBack,
        handleForward,
    } = useTemplateProductConfigDetail()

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
        {
            label: t('config.template.productConfig.title', 'Product Config'),
        },
    ]

    return (
        <div className="space-y-5">
            {/* Breadcrumb */}
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            {/* Header */}
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft className="w-5 h-5" />}
                        variant="ghost"
                        size="md"
                        onClick={handleBack}
                        aria-label={t('common.back', 'Back')}
                    />

                    <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 truncate">
                        {templateName}
                        <span className="text-base font-normal text-slate-500 dark:text-slate-400 ml-2">
                            —{' '}
                            {t(
                                'config.template.productConfig.title',
                                'Product Config'
                            )}
                        </span>
                    </h1>
                </div>

                {/* Product Name Filter */}
                <div className="w-64 shrink-0">
                    <Select
                        value={selectedProductId}
                        onChange={(val) =>
                            handleProductFilterChange(val as string)
                        }
                        options={productOptions}
                        size="sm"
                        placeholder={t(
                            'config.template.productConfig.selectProduct',
                            'Select Product'
                        )}
                    />
                </div>
            </div>

            {/* Product Table */}
            {isLoading ? (
                <SectionLoader />
            ) : (
                <TemplateDataTable<IProductMasterItem>
                    columns={columns}
                    data={productList}
                    isLoading={false}
                    keyExtractor={(item) => String(item.productid)}
                    searchKeys={searchKeys}
                    onRowClick={handleForward}
                    emptyMessage={t(
                        'config.template.productConfig.noProducts',
                        'No products found'
                    )}
                />
            )}
        </div>
    )
}
