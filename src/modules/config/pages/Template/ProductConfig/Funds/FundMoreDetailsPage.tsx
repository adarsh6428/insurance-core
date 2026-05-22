import {
    Edit3,
    Landmark,
    Plus,
    Save,
    Settings as SettingsIcon,
    ShieldCheck,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'

import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/Breadcrumb'
import { Button, IconButton } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { Tooltip } from '@/components/ui/Tooltip'

import { ControlEditPanel } from '../../../../components/Template/ControlEditPanel'
import {
    useTemplateFundMoreDetails,
    type IFundInputRow,
    type IProductKeywordRow,
    type IValidationRuleRow,
} from '../../../../hooks/Template/useTemplateFundMoreDetails'
import type { IModuleFormMappingItem } from '../../../../types/Template/template.types'
import { VariationPage } from '../../Variation/VariationPage'

// ============ TABLE CONFIG ============

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ============ VALIDATION SUB-TAB BUTTONS ============

type ValidationView = 'product_rules' | 'add_new_rule'

const VALIDATION_DRAGGABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: true,
    enablePagination: true,
    enableSearch: true,
}

const VALIDATION_PAGINATION: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ============ COMPONENT ============

export const FundMoreDetailsPage = () => {
    const {
        t,
        templateId,
        templateName,
        productId,
        productName,
        fundStrategyCode,
        fundStrategyName,
        companycode,
        fundCode,
        fundName,
        lob,
        sublob,
        activeTab,
        setActiveTab,
        tabs,
        inputRows,
        isLoading,
        searchKeys,
        keywordRows,
        isLoadingKeywords,
        keywordSearchKeys,
        validationRows,
        isLoadingValidation,
        handleValidationReorder,
        handleSaveSequence,
        isSavingSequence,
    } = useTemplateFundMoreDetails()

    const [searchTerm, setSearchTerm] = useState('')
    const [validationView, setValidationView] =
        useState<ValidationView>('product_rules')

    // ============ CONTROL EDIT PANEL STATE ============
    const [editingItem, setEditingItem] =
        useState<IModuleFormMappingItem | null>(null)
    const isPanelOpen = editingItem !== null

    const handleEditClick = useCallback(
        (_row: IFundInputRow) => {
            setEditingItem({
                id: 0,
                sequence: 0,
                parentid: '',
                controlid: fundCode,
                controlidproperty: null,
                caption: fundName,
                controltype: 'Text',
                filterdataquery: null,
                fieldvaluemasterdata: '',
                regcode: '',
                productid: productId ? String(productId) : null,
                riderid: null,
                lob: lob || null,
                sublob: sublob || null,
                transactioncode: 'ISSU',
                companycode,
            })
        },
        [companycode, productId, fundCode, fundName, lob, sublob]
    )

    const handlePanelClose = useCallback(() => {
        setEditingItem(null)
    }, [])

    const handleSaveSuccess = useCallback(() => {
        setEditingItem(null)
    }, [])

    const handleKeywordEditClick = useCallback(
        (row: IProductKeywordRow) => {
            setEditingItem({
                id: 0,
                sequence: 0,
                parentid: '',
                controlid: row.keyword,
                controlidproperty: null,
                caption: row.keywordcaption,
                controltype: row.keywordtype,
                filterdataquery: null,
                fieldvaluemasterdata: 'KEYWORD',
                regcode: '',
                productid: productId ? String(productId) : null,
                riderid: null,
                lob: lob || null,
                sublob: sublob || null,
                transactioncode: 'ISSU',
                companycode,
            })
        },
        [companycode, productId, lob, sublob]
    )

    // ============ KEYWORD COLUMNS ============
    const keywordColumns = useMemo<IDraggableColumn<IProductKeywordRow>[]>(
        () => [
            {
                key: 'keywordcaption',
                header: t('config.template.fundMore.caption', 'Caption'),
                render: (item: IProductKeywordRow) => (
                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm">
                        {item.keywordcaption}
                    </span>
                ),
            },
            {
                key: 'keyword',
                header: t(
                    'config.template.fundMore.keywordName',
                    'Keyword Name'
                ),
                render: (item: IProductKeywordRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'keywordtype',
                header: t(
                    'config.template.fundMore.keywordType',
                    'Keyword Type'
                ),
                width: '150px',
                render: (item: IProductKeywordRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.keywordtype}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                width: '90px',
                align: 'center',
                cellType: 'actions',
                render: (item: IProductKeywordRow) => (
                    <div className="flex items-center justify-center">
                        <Tooltip
                            content={t(
                                'common.editProperties',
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
                                    handleKeywordEditClick(item)
                                }}
                                className="p-1.5! rounded-md! text-primary-500! dark:text-primary-400! hover:text-primary-600! dark:hover:text-primary-300! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, handleKeywordEditClick]
    )

    // ============ PRODUCT INPUT COLUMNS ============
    const inputColumns = useMemo<IDraggableColumn<IFundInputRow>[]>(
        () => [
            {
                key: 'propertyname',
                header: t(
                    'config.template.fundMore.propertyName',
                    'Property Name'
                ),
                width: '200px',
                render: (item: IFundInputRow) => (
                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm">
                        {item.propertyname}
                    </span>
                ),
            },
            {
                key: 'propertyvalue',
                header: t('config.template.fundMore.value', 'Value'),
                render: (item: IFundInputRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.propertyvalue ?? '—'}
                    </span>
                ),
            },
            {
                key: 'hasdependency',
                header: (
                    <span className="block text-center w-full">
                        {t('config.template.fundMore.dependency', 'Dependency')}
                    </span>
                ),
                width: '100px',
                align: 'center',
                render: (item: IFundInputRow) => (
                    <div className="flex items-center justify-center">
                        <Checkbox
                            checked={item.hasdependency}
                            onChange={() => {}}
                            disabled
                            size="sm"
                        />
                    </div>
                ),
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                width: '90px',
                align: 'center',
                cellType: 'actions',
                render: (item: IFundInputRow) => (
                    <div className="flex items-center justify-center">
                        <Tooltip
                            content={t(
                                'common.editProperties',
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

    // ============ VALIDATION COLUMNS ============
    const validationColumns = useMemo<IDraggableColumn<IValidationRuleRow>[]>(
        () => [
            {
                key: 'ruleName',
                header: t('config.template.fundMore.ruleName', 'RULE NAME'),
                render: (item: IValidationRuleRow) => (
                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm">
                        {item.ruleName}
                    </span>
                ),
            },
            {
                key: 'type',
                header: t('config.template.fundMore.type', 'TYPE'),
                width: '150px',
                render: (item: IValidationRuleRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.type}
                    </span>
                ),
            },
            {
                key: 'keyword',
                header: t('config.template.fundMore.keyword', 'KEY WORD'),
                render: (item: IValidationRuleRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'conditionType',
                header: t(
                    'config.template.fundMore.conditionType',
                    'CONDITION TYPE'
                ),
                width: '150px',
                render: (item: IValidationRuleRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.conditionType}
                    </span>
                ),
            },
            {
                key: 'dependency',
                header: t('config.template.fundMore.dependency', 'DEPENDENCY'),
                width: '150px',
                render: (item: IValidationRuleRow) => (
                    <span className="text-slate-600 dark:text-slate-400 text-sm">
                        {item.dependency}
                    </span>
                ),
            },
        ],
        [t]
    )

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
        { label: productName },
        { label: t('config.template.fund.title', 'Fund Strategy') },
        { label: fundStrategyName },
        { label: fundName },
    ]

    return (
        <div className="flex flex-col h-full">
            <div className="shrink-0 space-y-4 pb-2">
                <Breadcrumb
                    showHome={false}
                    size="sm"
                    items={breadcrumbItems}
                />

                <ListingHeader
                    title={fundName}
                    subtitle={`${productName} — ${fundStrategyName}`}
                    icon={Landmark}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t('common.search', 'Search...')}
                    hiddenControls={['filter', 'sort']}
                />

                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="default"
                    size="md"
                />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto mt-2">
                {/* ─── Tab 1: Product Input ─── */}
                <TabPanel tabId="PRODUCT_INPUT" activeTab={activeTab}>
                    <div className="space-y-6">
                        {isLoading ? (
                            <SectionLoader />
                        ) : inputRows.length > 0 ? (
                            <DraggableTable<IFundInputRow>
                                columns={inputColumns}
                                data={inputRows}
                                keyExtractor={(item) => item.propertyname}
                                config={TABLE_CONFIG}
                                pagination={PAGINATION_CONFIG}
                                loading={false}
                                searchTerm={searchTerm}
                                searchKeys={
                                    searchKeys as (keyof IFundInputRow)[]
                                }
                                onRowClick={handleEditClick}
                                stickyHeader
                            />
                        ) : null}

                        {/* ─── Product Keywords ─── */}
                        {isLoadingKeywords ? (
                            <SectionLoader />
                        ) : keywordRows.length > 0 ? (
                            <div>
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                                    {t(
                                        'config.template.fundMore.productKeywords',
                                        'Product Keywords'
                                    )}
                                </h3>
                                <DraggableTable<IProductKeywordRow>
                                    columns={keywordColumns}
                                    data={keywordRows}
                                    keyExtractor={(item) => item.keywordid}
                                    config={TABLE_CONFIG}
                                    pagination={PAGINATION_CONFIG}
                                    loading={false}
                                    searchTerm={searchTerm}
                                    searchKeys={
                                        searchKeys as (keyof IProductKeywordRow)[]
                                    }
                                    onRowClick={handleKeywordEditClick}
                                    stickyHeader
                                />
                            </div>
                        ) : null}
                    </div>
                </TabPanel>

                {/* ─── Tab 2: Product PTPPT (Variation) ─── */}
                <TabPanel tabId="PRODUCT_PTPPT" activeTab={activeTab}>
                    <VariationPage
                        companycode={companycode}
                        templateId={templateId}
                        controlId={fundCode}
                        propertyLabel={fundName}
                    />
                </TabPanel>

                {/* ─── Tab 3: Product Validation ─── */}
                <TabPanel tabId="PRODUCT_VALIDATION" activeTab={activeTab}>
                    <div className="space-y-3">
                        {/* Sub-tab Buttons */}
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant={
                                    validationView === 'product_rules'
                                        ? 'primary'
                                        : 'outline'
                                }
                                onClick={() =>
                                    setValidationView('product_rules')
                                }
                                icon={<ShieldCheck className="w-4 h-4" />}
                                className="font-semibold tracking-wide"
                            >
                                {t(
                                    'config.template.fundMore.productRules',
                                    'PRODUCT RULES'
                                )}
                            </Button>
                            <Button
                                variant={
                                    validationView === 'add_new_rule'
                                        ? 'primary'
                                        : 'outline'
                                }
                                onClick={() =>
                                    setValidationView('add_new_rule')
                                }
                                icon={<Plus className="w-4 h-4" />}
                                className="font-semibold tracking-wide"
                            >
                                {t(
                                    'config.template.fundMore.addNewRule',
                                    'ADD NEW RULE'
                                )}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={handleSaveSequence}
                                icon={<Save className="w-4 h-4" />}
                                className="font-semibold tracking-wide"
                                loading={isSavingSequence}
                            >
                                {t(
                                    'config.template.fundMore.saveSequence',
                                    'SAVE SEQUENCE'
                                )}
                            </Button>
                        </div>

                        {/* Content Area */}
                        {validationView === 'product_rules' ? (
                            isLoadingValidation ? (
                                <SectionLoader />
                            ) : validationRows.length > 0 ? (
                                <DraggableTable<IValidationRuleRow>
                                    columns={validationColumns}
                                    data={validationRows}
                                    keyExtractor={(item) => item.id}
                                    onReorder={handleValidationReorder}
                                    config={VALIDATION_DRAGGABLE_CONFIG}
                                    pagination={VALIDATION_PAGINATION}
                                    loading={false}
                                    stickyHeader
                                    mobileConfig={{
                                        titleKey: 'ruleName',
                                        subtitleKey: 'type',
                                    }}
                                />
                            ) : (
                                <div className="overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full border-separate border-spacing-0">
                                            <thead>
                                                <tr className="bg-slate-50 dark:bg-slate-800/60">
                                                    {validationColumns.map(
                                                        (col) => (
                                                            <th
                                                                key={String(
                                                                    col.key
                                                                )}
                                                                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700"
                                                                style={
                                                                    col.width
                                                                        ? {
                                                                              width: col.width,
                                                                          }
                                                                        : undefined
                                                                }
                                                            >
                                                                {typeof col.header ===
                                                                'string'
                                                                    ? col.header
                                                                    : col.header}
                                                            </th>
                                                        )
                                                    )}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                <tr>
                                                    <td
                                                        colSpan={
                                                            validationColumns.length
                                                        }
                                                        className="px-4 py-12 text-center text-sm text-slate-400 dark:text-slate-500"
                                                    >
                                                        {t(
                                                            'config.template.fundMore.noValidations',
                                                            'No validation rules found'
                                                        )}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )
                        ) : null}

                        {validationView === 'add_new_rule' ? (
                            <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-8 text-center text-gray-500 dark:text-gray-400">
                                {t(
                                    'config.template.fundMore.addNewRulePlaceholder',
                                    'Add New Rule form will be implemented here'
                                )}
                            </div>
                        ) : null}
                    </div>
                </TabPanel>

                {/* ─── ControlEditPanel ─── */}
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
                    isFundPanel
                />
            </div>
        </div>
    )
}
