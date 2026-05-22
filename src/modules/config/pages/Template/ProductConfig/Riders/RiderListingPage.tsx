import { FileCode, Save, Settings } from 'lucide-react'
import { useState } from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'

import { useTemplateRiderListing } from '../../../../hooks/Template/useTemplateRiderListing'
import type { IRiderMasterItem } from '../../../../types/Template/template.types'

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

export const RiderListingPage = () => {
    const {
        t,
        templateName,
        productName,
        riderList,
        columns,
        isLoading,
        searchKeys,
        isSaving,
        handleSave,
        handleForward,
    } = useTemplateRiderListing()

    const [searchTerm, setSearchTerm] = useState('')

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
        { label: templateName },
        { label: t('config.template.productConfig.title', 'Product Config') },
        { label: productName },
        { label: t('config.template.riders.title', 'Riders') },
    ]

    return (
        <div className="space-y-5">
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            <ListingHeader
                title={t('config.template.riders.title', 'Riders')}
                subtitle={productName}
                icon={FileCode}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t('common.search', 'Search...')}
                actions={[
                    {
                        key: 'save',
                        label: t('common.save', 'Save'),
                        icon: <Save className="w-3.5 h-3.5" />,
                        onClick: handleSave,
                        variant: 'primary' as const,
                        loading: isSaving,
                    },
                ]}
                hiddenControls={['filter', 'sort']}
            />

            {isLoading ? (
                <SectionLoader />
            ) : (
                <div className="space-y-3">
                    <div className="max-h-[calc(100vh-320px)] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
                        <DraggableTable<IRiderMasterItem>
                            columns={columns}
                            data={riderList}
                            keyExtractor={(item) => String(item.productid)}
                            config={TABLE_CONFIG}
                            pagination={PAGINATION_CONFIG}
                            loading={false}
                            searchTerm={searchTerm}
                            searchKeys={searchKeys}
                            onRowClick={handleForward}
                            stickyHeader
                            emptyMessage={t(
                                'config.template.riders.noRiders',
                                'No riders found for this product'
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
