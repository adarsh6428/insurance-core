import { clsx } from 'clsx'
import {
    Calendar,
    CircleDot,
    Edit3,
    FileCode,
    Hash,
    List,
    Settings,
    ToggleLeft,
    Type,
} from 'lucide-react'
import React, { useCallback, useMemo, useState, type ElementType } from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { IconButton } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { Tooltip } from '@/components/ui/Tooltip'

import { ControlEditPanel } from '../../../../components/Template/ControlEditPanel'
import { useTemplateRiderDetail } from '../../../../hooks/Template/useTemplateRiderDetail'
import type { IRiderKeywordItem } from '../../../../types/Template/riderDetail.types'
import type { IModuleFormMappingItem } from '../../../../types/Template/template.types'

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

// ─── Keyword type → icon + color config (same pattern as config/keywords) ─────

const KEYWORD_TYPE_CONFIG: Record<
    string,
    { icon: ElementType; color: string; bg: string }
> = {
    String: {
        icon: Type,
        color: 'text-blue-600 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-900/30',
    },
    Integer: {
        icon: Hash,
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
    Decimal: {
        icon: CircleDot,
        color: 'text-violet-600 dark:text-violet-400',
        bg: 'bg-violet-50 dark:bg-violet-900/30',
    },
    Date: {
        icon: Calendar,
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/30',
    },
    List: {
        icon: List,
        color: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-cyan-900/30',
    },
    Boolean: {
        icon: ToggleLeft,
        color: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-900/30',
    },
}

const KeywordTypeBadge: React.FC<{ type: string }> = ({ type }) => {
    const config = KEYWORD_TYPE_CONFIG[type] ?? KEYWORD_TYPE_CONFIG.String
    const Icon = config.icon
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium',
                config.color,
                config.bg
            )}
        >
            <Icon className="w-3 h-3" />
            {type}
        </span>
    )
}

// ─── Helper: map keyword to IModuleFormMappingItem for ControlEditPanel ───────

const mapKeywordToFormItem = (
    item: IRiderKeywordItem,
    pageProductId?: number,
    pageRiderId?: number
): IModuleFormMappingItem => ({
    id: Number(item.keywordid) || 0,
    sequence: item.keysequence ?? 0,
    parentid: item.parentkeyword ?? '',
    controlid: item.keyword,
    controlidproperty: null,
    caption: item.keywordcaption,
    controltype: item.keywordtype,
    filterdataquery: null,
    fieldvaluemasterdata: item.defaultvalue ?? '',
    regcode: '',
    productid: item.productid
        ? String(item.productid)
        : pageProductId
          ? String(pageProductId)
          : null,
    riderid: item.riderid ?? (pageRiderId ? String(pageRiderId) : null),
    lob: item.lob,
    sublob: item.sublob,
    transactioncode: item.transactioncode,
    companycode: '',
})

// ─── Rider detail tabs ────────────────────────────────────────────────────────

const RIDER_DETAIL_TABS = [{ id: 'PRODUCT_INPUT', label: 'Product Input' }]

// ─── Component ────────────────────────────────────────────────────────────────

export const RiderDetailsPage: React.FC = () => {
    const {
        t,
        templateId,
        templateName,
        productId,
        productName,
        riderId,
        riderName,
        companycode,
        keywords,
        isLoading,
        searchKeys,
        refetch,
    } = useTemplateRiderDetail()

    const [searchTerm, setSearchTerm] = useState('')
    const [activeTab, setActiveTab] = useState(RIDER_DETAIL_TABS[0].id)

    const riderDetailTabs = useMemo(
        () =>
            RIDER_DETAIL_TABS.map((tab) => ({
                id: tab.id,
                label: t(
                    `config.template.riderDetail.tab.${tab.id}`,
                    tab.label
                ),
            })),
        [t]
    )

    const [editingItem, setEditingItem] =
        useState<IModuleFormMappingItem | null>(null)
    const isPanelOpen = editingItem !== null

    const handleEditClick = useCallback(
        (item: IRiderKeywordItem) => {
            setEditingItem(mapKeywordToFormItem(item, productId, riderId))
        },
        [productId, riderId]
    )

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
            icon: <Settings className="w-3.5 h-3.5" />,
        },
        {
            label: t('config.template.title', 'Template'),
            href: '/config/template',
        },
        { label: templateName },
        { label: productName },
        { label: t('config.template.riders.title', 'Riders') },
        { label: riderName },
    ]

    const columns = useMemo<IDraggableColumn<IRiderKeywordItem>[]>(
        () => [
            {
                key: 'keyword',
                header: t('config.template.riderDetail.keywordName', 'Keyword'),
                width: '180px',
                render: (item: IRiderKeywordItem) => (
                    <span className="font-medium text-gray-800 dark:text-slate-200">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'keywordcaption',
                header: t('config.template.riderDetail.caption', 'Caption'),
                render: (item: IRiderKeywordItem) => (
                    <span className="text-gray-600 dark:text-slate-400">
                        {item.keywordcaption || '—'}
                    </span>
                ),
            },
            {
                key: 'keywordtype',
                header: t('config.template.riderDetail.keywordType', 'Type'),
                width: '110px',
                render: (item: IRiderKeywordItem) => (
                    <KeywordTypeBadge type={item.keywordtype} />
                ),
            },
            {
                key: '',
                header: t('config.template.riderDetail.actions', 'Actions'),
                width: '90px',
                align: 'center',
                cellType: 'actions',
                render: (item: IRiderKeywordItem) => (
                    <div className="flex items-center justify-center gap-1">
                        <Tooltip
                            content={t(
                                'config.template.riderDetail.editProperties',
                                'Edit Properties'
                            )}
                            position="top"
                            arrow
                        >
                            <IconButton
                                icon={<Edit3 size={14} />}
                                aria-label={t('common.edit', 'Edit')}
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleEditClick(item)
                                }}
                                className="p-1.5! rounded-md! text-primary-500! dark:text-primary-400! hover:text-primary-600! dark:hover:text-primary-300! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, handleEditClick]
    )

    return (
        <div className="space-y-4">
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            <ListingHeader
                title={riderName}
                subtitle={productName}
                icon={FileCode}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t('common.search', 'Search...')}
                hiddenControls={['filter', 'sort']}
            />

            <Tabs
                tabs={riderDetailTabs}
                activeTab={activeTab}
                onChange={setActiveTab}
                variant="default"
                size="md"
            />

            <TabPanel tabId="PRODUCT_INPUT" activeTab={activeTab}>
                {isLoading ? (
                    <SectionLoader />
                ) : (
                    <DraggableTable<IRiderKeywordItem>
                        columns={columns}
                        data={keywords}
                        keyExtractor={(item) => item.keywordid}
                        config={TABLE_CONFIG}
                        pagination={PAGINATION_CONFIG}
                        loading={false}
                        searchTerm={searchTerm}
                        searchKeys={searchKeys}
                        onRowClick={handleEditClick}
                        stickyHeader
                        emptyMessage={t(
                            'config.template.riderDetail.noKeywords',
                            'No keywords found for this rider'
                        )}
                        emptyIcon={
                            <FileCode className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                        }
                    />
                )}
            </TabPanel>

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
