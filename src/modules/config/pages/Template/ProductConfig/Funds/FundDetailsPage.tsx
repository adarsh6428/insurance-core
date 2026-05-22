import {
    ChevronRight,
    Landmark,
    Pencil,
    Settings as SettingsIcon,
    Save,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { IconButton } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'

import { ControlEditPanel } from '../../../../components/Template/ControlEditPanel'
import {
    useTemplateFundDetails,
    type IFundAllocationRow,
} from '../../../../hooks/Template/useTemplateFundDetails'
import type { IModuleFormMappingItem } from '../../../../types/Template/template.types'

// ============ TABLE CONFIG ============

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 15,
}

// ============ COMPONENT ============

export const FundDetailsPage = () => {
    const {
        t,
        templateId,
        productId,
        templateName,
        productName,
        fundStrategyCode,
        fundStrategyName,
        companycode,
        fundRows,
        isLoading,
        isSaving,
        allocationSum,
        isBondLiquidLevel,
        handleAllocationChange,
        handleVisibilityToggle,
        handleSave,
        handleForward,
        refetchFunds,
    } = useTemplateFundDetails()

    // ============ CONTROL EDIT PANEL STATE ============
    const [editingItem, setEditingItem] =
        useState<IModuleFormMappingItem | null>(null)
    const isPanelOpen = editingItem !== null

    const handleEditClick = useCallback(
        (row: IFundAllocationRow) => {
            setEditingItem({
                id: 0,
                sequence: 0,
                parentid: '',
                controlid: row.fundcode,
                controlidproperty: null,
                caption: row.fundname,
                controltype: 'Text',
                filterdataquery: null,
                fieldvaluemasterdata: '',
                regcode: '',
                productid: productId ? String(productId) : null,
                riderid: null,
                lob: null,
                sublob: null,
                transactioncode: 'ISSU',
                companycode,
            })
        },
        [companycode, productId]
    )

    const handlePanelClose = useCallback(() => {
        setEditingItem(null)
    }, [])

    const handleSaveSuccess = useCallback(() => {
        setEditingItem(null)
        refetchFunds()
    }, [refetchFunds])

    // ============ COLUMNS ============
    const columns = useMemo<IDraggableColumn<IFundAllocationRow>[]>(() => {
        const cols: IDraggableColumn<IFundAllocationRow>[] = [
            {
                key: 'fundname',
                header: t('config.template.fund.fundName', 'Fund Name'),
                render: (item: IFundAllocationRow) => (
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {item.fundname || '—'}
                    </span>
                ),
            },
            {
                key: 'allocation',
                header: t('config.template.fund.allocation', 'Allocation (%)'),
                width: '10rem',
                render: (item: IFundAllocationRow) => (
                    <div onClick={(e) => e.stopPropagation()}>
                        <Input
                            type="number"
                            value={item.allocation ?? ''}
                            onChange={(e) => {
                                const val = e.target.value
                                handleAllocationChange(
                                    item.fundcode,
                                    val === '' ? null : Number(val)
                                )
                            }}
                            size="sm"
                            min={0}
                            max={100}
                            placeholder="0"
                        />
                    </div>
                ),
            },
            {
                key: 'isVisible',
                header: (
                    <span className="block text-center w-full">
                        {t('config.template.fund.visibility', 'Visibility')}
                    </span>
                ),
                width: '6rem',
                align: 'center',
                render: (item: IFundAllocationRow) => (
                    <div
                        className="flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Checkbox
                            checked={item.isVisible}
                            onChange={(e) => {
                                e.stopPropagation()
                                handleVisibilityToggle(item.fundcode)
                            }}
                            size="sm"
                        />
                    </div>
                ),
            },
        ]

        // Actions column — forward arrow for all rows, edit pencil only for Bond/Liquid
        cols.push({
            key: 'actions',
            header: '',
            width: isBondLiquidLevel ? '5rem' : '3rem',
            align: 'center',
            cellType: 'actions',
            render: (item: IFundAllocationRow) => (
                <div
                    className="flex items-center justify-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                >
                    {isBondLiquidLevel && (
                        <IconButton
                            icon={<Pencil className="w-3.5 h-3.5" />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditClick(item)}
                            aria-label={t('common.edit', 'Edit')}
                        />
                    )}
                    <IconButton
                        icon={<ChevronRight className="w-4 h-4" />}
                        variant="ghost"
                        size="sm"
                        onClick={() => handleForward(item)}
                        aria-label={t('common.view', 'View')}
                    />
                </div>
            ),
        })

        return cols
    }, [
        t,
        isBondLiquidLevel,
        handleAllocationChange,
        handleVisibilityToggle,
        handleEditClick,
        handleForward,
    ])

    // ============ BREADCRUMBS ============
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
        { label: fundStrategyName },
    ]

    // ============ ALLOCATION STATUS ============
    const isAllocationValid = allocationSum === 100
    const allocationStatusColor = isAllocationValid
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-red-500 dark:text-red-400'

    return (
        <div className="space-y-5">
            <Breadcrumb showHome={false} size="sm" items={breadcrumbItems} />

            <ListingHeader
                title={
                    isBondLiquidLevel
                        ? fundStrategyName
                        : t('config.template.fund.funds', 'Funds')
                }
                subtitle={`${productName} — ${t('config.template.fund.allocation', 'Allocation')}`}
                icon={Landmark}
                actions={[
                    {
                        key: 'save-allocation',
                        label: t(
                            'config.template.fund.saveAllocation',
                            'Save Allocation'
                        ),
                        icon: <Save className="w-3.5 h-3.5" />,
                        onClick: handleSave,
                        variant: 'primary' as const,
                        loading: isSaving,
                        disabled: isSaving,
                    },
                ]}
                hiddenControls={['filter', 'sort', 'search']}
            />

            {/* Allocation Summary Bar */}
            <div className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-3 shadow-sm">
                <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'config.template.fund.totalAllocation',
                            'Total Allocation'
                        )}
                    </span>
                    <span
                        className={`text-lg font-semibold tabular-nums ${allocationStatusColor}`}
                    >
                        {allocationSum}%
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        / 100%
                    </span>
                </div>
                {!isAllocationValid && (
                    <span className="text-xs font-medium text-red-500 dark:text-red-400">
                        {allocationSum < 100
                            ? t(
                                  'config.template.fund.underAllocated',
                                  'Under-allocated by {{diff}}%'
                              ).replace('{{diff}}', String(100 - allocationSum))
                            : t(
                                  'config.template.fund.overAllocated',
                                  'Over-allocated by {{diff}}%'
                              ).replace(
                                  '{{diff}}',
                                  String(allocationSum - 100)
                              )}
                    </span>
                )}
                {isAllocationValid && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {t(
                            'config.template.fund.allocationComplete',
                            'Allocation complete'
                        )}
                    </span>
                )}
            </div>

            {/* Funds Table */}
            {isLoading ? (
                <SectionLoader />
            ) : (
                <DraggableTable<IFundAllocationRow>
                    columns={columns}
                    data={fundRows}
                    keyExtractor={(item) => String(item.fundcode)}
                    config={TABLE_CONFIG}
                    pagination={PAGINATION_CONFIG}
                    loading={false}
                    stickyHeader
                    emptyMessage={t(
                        'config.template.fund.noFundsDetail',
                        'No funds found for this strategy'
                    )}
                    emptyIcon={
                        <Landmark className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    }
                />
            )}

            {/* ControlEditPanel for Bond/Liquid edit */}
            {isBondLiquidLevel && (
                <ControlEditPanel
                    isOpen={isPanelOpen}
                    onClose={handlePanelClose}
                    item={editingItem}
                    templateId={templateId}
                    module=""
                    moduleformcode=""
                    companycode={companycode}
                    fundstrategycode={fundStrategyCode}
                    onSaveSuccess={handleSaveSuccess}
                />
            )}
        </div>
    )
}
