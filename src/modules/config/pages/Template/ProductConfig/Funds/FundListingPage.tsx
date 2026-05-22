import { Landmark, Settings as SettingsIcon } from 'lucide-react'
import { useState, useCallback } from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'

import { ControlEditPanel } from '../../../../components/Template/ControlEditPanel'
import { useTemplateFundListing } from '../../../../hooks/Template/useTemplateFundListing'
import type {
    IFundStrategyItem,
    IModuleFormMappingItem,
} from '../../../../types/Template/template.types'

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

export const FundListingPage = () => {
    const {
        t,
        templateId,
        productId,
        templateName,
        productName,
        companycode,
        lob,
        sublob,
        fundList,
        columns,
        isLoading,
        searchKeys,
        refetch,
        handleForward,
    } = useTemplateFundListing()

    const [searchTerm, setSearchTerm] = useState('')

    // ============ CONTROL EDIT PANEL STATE ============
    const [editingItem, setEditingItem] =
        useState<IModuleFormMappingItem | null>(null)
    const isPanelOpen = editingItem !== null

    const handleConfigurationClick = useCallback(() => {
        setEditingItem({
            id: 0,
            sequence: 0,
            parentid: '',
            controlid: 'FUNDSTRATEGYID',
            controlidproperty: null,
            caption: 'Fund Strategy Configuration',
            controltype: 'List',
            filterdataquery: null,
            fieldvaluemasterdata: '',
            regcode: '',
            productid: productId ? String(productId) : null,
            riderid: null,
            lob: lob || null,
            sublob: sublob || null,
            transactioncode: 'ISSU',
            companycode: companycode,
        })
    }, [companycode, productId, lob, sublob])

    const handlePanelClose = useCallback(() => {
        setEditingItem(null)
    }, [])

    const handleSaveSuccess = useCallback(() => {
        setEditingItem(null)
        refetch()
    }, [refetch])

    const breadcrumbItems: BreadcrumbItem[] = [
        {
            label: t('config.source.title', 'Source Config'),
            href: '/config/source',
            icon: <SettingsIcon className="w-3.5 h-3.5" />,
        },
        {
            label: t('config.template.title', 'Template'),
            href: '/config/template',
        },
        { label: templateName },
        {
            label: t('config.template.productConfig.title', 'Product Config'),
        },
        { label: productName },
        { label: t('config.template.fund.title', 'Fund Strategy') },
    ]

    return (
        <div className="space-y-5">
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            <ListingHeader
                title={t('config.template.fund.title', 'Fund Strategy')}
                subtitle={productName}
                icon={Landmark}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t('common.search', 'Search...')}
                actions={[
                    {
                        key: 'configuration',
                        label: t('common.configuration', 'Configuration'),
                        icon: <SettingsIcon className="w-3.5 h-3.5" />,
                        onClick: handleConfigurationClick,
                        variant: 'primary' as const,
                    },
                ]}
                hiddenControls={['filter', 'sort']}
            />

            {isLoading ? (
                <SectionLoader />
            ) : (
                <DraggableTable<IFundStrategyItem>
                    columns={columns}
                    data={fundList}
                    keyExtractor={(item) => item.keywordvalue}
                    config={TABLE_CONFIG}
                    pagination={PAGINATION_CONFIG}
                    loading={false}
                    searchTerm={searchTerm}
                    searchKeys={searchKeys}
                    onRowClick={handleForward}
                    stickyHeader
                    emptyMessage={t(
                        'config.template.fund.noFunds',
                        'No fund strategies found for this product'
                    )}
                    emptyIcon={
                        <Landmark className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    }
                />
            )}

            <ControlEditPanel
                isOpen={isPanelOpen}
                onClose={handlePanelClose}
                item={editingItem}
                templateId={templateId}
                module=""
                moduleformcode=""
                companycode={companycode}
                onSaveSuccess={handleSaveSuccess}
            />
        </div>
    )
}
