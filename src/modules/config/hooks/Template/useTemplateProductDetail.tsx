import { Settings } from 'lucide-react'
import React, { useMemo, useState, useCallback } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'

import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import type { SelectOption } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, getUser, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    useGetTemplateProductAccessData,
    updateDefaultProduct,
    updateTemplateProductAccessData,
    saveTemplateProducts,
    getProductMasterList,
} from '../../services/Template/templateService'
import type {
    ITemplateNavigationState,
    ITemplateProductAccessRow,
    IProductMasterItem,
    ISaveTemplateProductItem,
} from '../../types/Template/template.types'

// ============ VIEW MODE (dropdown) ============

type ViewMode = 'setup' | 'mapping'

const VIEW_MODE_OPTIONS: SelectOption[] = [
    { value: 'setup', label: 'Setup' },
    { value: 'mapping', label: 'Mapping' },
]

// ============ SETUP TABS ============

const SETUP_TABS = [
    { id: 'PRODACCESS', label: 'Product Access' },
    { id: 'PRODCONFIG', label: 'Product Config' },
    { id: 'PROPOSAL', label: 'Proposal' },
]

// ============ MAPPING TABS ============

const MAPPING_TABS = [
    { id: 'active-mapping', label: 'Active Mapping' },
    { id: 'history-archived', label: 'History Archived' },
]

// ============ HISTORY ARCHIVED SUB-TABS ============

const HISTORY_SUB_TABS = [{ id: 'history-prodaccess', label: 'Product Access' }]

// ============ PRODUCT ACCESS COLUMNS ============

const buildProductAccessColumns = (
    t: (key: string, fallback: string) => string,
    selectedUid: string | null,
    onSelect: (uid: string) => void,
    onSettings: (item: ITemplateProductAccessRow) => void
): IDraggableColumn<ITemplateProductAccessRow>[] => [
    {
        key: 'select',
        header: t('config.template.detail.select', 'Select'),
        width: '4rem',
        render: (item: ITemplateProductAccessRow) => (
            <div className="flex items-center justify-center">
                <input
                    type="radio"
                    name="product-select"
                    checked={selectedUid === item.templateproductaccessuid}
                    onChange={() => onSelect(item.templateproductaccessuid)}
                    className="w-4 h-4 text-primary-600 border-slate-300 focus:ring-primary-500 cursor-pointer"
                />
            </div>
        ),
    },
    {
        key: 'productid',
        header: t('config.template.detail.productId', 'Product ID'),
        render: (item: ITemplateProductAccessRow) => (
            <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                {item.productid}
            </span>
        ),
    },
    {
        key: 'productname',
        header: t('config.template.detail.productName', 'Product Name'),
        render: (item: ITemplateProductAccessRow) => (
            <span className="text-sm text-slate-700 dark:text-slate-300">
                {item.productname ?? '—'}
            </span>
        ),
    },
    {
        key: 'lob',
        header: t('config.template.detail.lob', 'LOB'),
        render: (item: ITemplateProductAccessRow) => (
            <span className="text-sm text-slate-600 dark:text-slate-400">
                {item.lob ?? '—'}
            </span>
        ),
    },
    {
        key: 'sublob',
        header: t('config.template.detail.sublob', 'Sub LOB'),
        render: (item: ITemplateProductAccessRow) => (
            <span className="text-sm text-slate-600 dark:text-slate-400">
                {item.sublob ?? '—'}
            </span>
        ),
    },
    {
        key: 'isdefault',
        header: t('config.template.detail.default', 'Default'),
        width: '5rem',
        align: 'center',
        render: (item: ITemplateProductAccessRow) => (
            <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    item.isdefault
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                }`}
            >
                {item.isdefault ? 'Yes' : 'No'}
            </span>
        ),
    },
    {
        key: 'actions',
        header: '',
        width: '3.5rem',
        align: 'center',
        cellType: 'actions',
        render: (item: ITemplateProductAccessRow) => (
            <button
                onClick={(e) => {
                    e.stopPropagation()
                    onSettings(item)
                }}
                className="flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                aria-label={t('common.settings', 'Settings')}
            >
                <Settings className="w-4 h-4" />
            </button>
        ),
    },
]

export const useTemplateProductDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { groupCode: routeGroupCode, templateId } = useParams<{
        groupCode: string
        templateId: string
    }>()
    const location = useLocation()
    const selectedConfig = getSelectedConfig() ?? {}
    const { companycode } = selectedConfig
    const user = getUser()

    // templateuid: URL param first, fallback to selectedConfig (set on table row click)
    const resolvedTemplateId = templateId ?? selectedConfig.templateuid ?? ''

    // ============ NAVIGATION STATE ============
    const navState = location?.state as ITemplateNavigationState | null
    const template = navState?.template
    const templateName = template?.templatename ?? resolvedTemplateId
    const sourceSubTabKey = navState?.subTabKey ?? null

    // ============ VIEW MODE (Setup / Mapping) ============
    const [viewMode, setViewMode] = useState<ViewMode>('setup')
    const viewModeOptions = VIEW_MODE_OPTIONS

    const handleViewModeChange = useCallback((value: string) => {
        setViewMode(value as ViewMode)
    }, [])

    // ============ SETUP TABS ============
    const initialSetupTab = sourceSubTabKey ?? SETUP_TABS[0].id
    const [activeSetupTab, setActiveSetupTab] = useState(initialSetupTab)

    const setupTabs = useMemo(
        () =>
            SETUP_TABS.filter((tab) =>
                sourceSubTabKey ? tab.id === sourceSubTabKey : true
            ).map((tab) => ({
                id: tab.id,
                label: t(`config.template.detail.tab.${tab.id}`, tab.label),
            })),
        [t, sourceSubTabKey]
    )

    // ============ MAPPING TABS ============
    const [activeMappingTab, setActiveMappingTab] = useState(MAPPING_TABS[0].id)

    const mappingTabs = useMemo(
        () =>
            MAPPING_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.template.detail.tab.${tab.id}`, tab.label),
            })),
        [t]
    )

    // ============ HISTORY ARCHIVED SUB-TABS ============
    const [activeHistorySubTab, setActiveHistorySubTab] = useState(
        HISTORY_SUB_TABS[0].id
    )

    const historySubTabs = useMemo(
        () =>
            HISTORY_SUB_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.template.detail.tab.${tab.id}`, tab.label),
            })),
        [t]
    )

    // ============ SELECTION STATE ============
    const [selectedProductUid, setSelectedProductUid] = useState<string | null>(
        null
    )

    const handleSelectProduct = useCallback((uid: string) => {
        setSelectedProductUid((prev) => (prev === uid ? null : uid))
    }, [])

    // ============ CONFIGURATION PANEL ============
    const [configProduct, setConfigProduct] =
        useState<ITemplateProductAccessRow | null>(null)
    const [isSavingConfig, setIsSavingConfig] = useState(false)

    const handleProductSettings = useCallback(
        (item: ITemplateProductAccessRow) => {
            // Store templateproductaccessuid in selectedConfig
            useAuthStore.getState().setSelectedConfig({
                ...getSelectedConfig(),
                templateproductaccessuid: item.templateproductaccessuid,
            })
            setConfigProduct(item)
        },
        []
    )

    const handleCloseConfigPanel = useCallback(() => {
        setConfigProduct(null)
    }, [])

    const handleSaveConfig = useCallback(
        async (_productUid: string, config: Record<string, unknown>) => {
            if (!configProduct || !resolvedTemplateId || !companycode) return

            const accessUid =
                configProduct.templateproductaccessuid ??
                getSelectedConfig()?.templateproductaccessuid ??
                ''

            setIsSavingConfig(true)
            try {
                await updateTemplateProductAccessData({
                    templateproductaccessuid: accessUid,
                    templateuid: resolvedTemplateId,
                    productid: configProduct.productid,
                    templateproductaccessconfigs: {
                        isonepagerallowed:
                            (config.isonepagerallowed as boolean) ?? false,
                        isrecommended:
                            (config.isrecommended as boolean) ?? false,
                        posversionallowed:
                            (config.posversionallowed as boolean) ?? false,
                        ispartnerdiscountallowed:
                            (config.ispartnerdiscountallowed as boolean) ??
                            false,
                        wmmallowed: (config.wmmallowed as boolean) ?? false,
                        isisnpallowed:
                            (config.isisnpallowed as boolean) ?? false,
                        isnginjourney:
                            (config.isnginjourney as boolean) ?? false,
                        isshortjourneyallowed:
                            (config.isshortjourneyallowed as boolean) ?? false,
                        isstaffrateallowed:
                            (config.isstaffrateallowed as boolean) ?? false,
                        issisoallowed:
                            (config.issisoallowed as boolean) ?? false,
                        sisominpremiumamt:
                            (config.sisominpremiumamt as number) ?? 0,
                        pivcforir: (config.pivcforir as string) ?? 'DISABLED',
                        pivcfornri: (config.pivcfornri as string) ?? 'DISABLED',
                    },
                    companycode,
                    addedby: user?.email ?? 'System',
                })
                toast.success(
                    t(
                        'config.template.config.saved',
                        'Configuration saved successfully'
                    )
                )
                queryClient.invalidateQueries({
                    queryKey: [
                        'template-product-access',
                        resolvedTemplateId,
                        companycode,
                    ],
                })
                setConfigProduct(null)
            } catch (error: unknown) {
                const err = error as {
                    response?: {
                        data?: { statusMsg?: string; message?: string }
                    }
                    message?: string
                }
                toast.error(
                    err?.response?.data?.statusMsg ||
                        err?.response?.data?.message ||
                        err?.message ||
                        'Failed to save configuration'
                )
            } finally {
                setIsSavingConfig(false)
            }
        },
        [configProduct, resolvedTemplateId, companycode, user, queryClient, t]
    )

    // ============ PRODUCT ACCESS DATA ============
    const {
        data: productAccessRaw,
        isLoading: isProductAccessLoading,
        isError: isProductAccessError,
    } = useGetTemplateProductAccessData(
        resolvedTemplateId,
        companycode ?? '',
        !!resolvedTemplateId && !!companycode
    )

    const productAccessData = useMemo<ITemplateProductAccessRow[]>(() => {
        const raw = productAccessRaw?.data?.response
        return Array.isArray(raw) ? raw : []
    }, [productAccessRaw])

    // Auto-select the default product when data loads
    React.useEffect(() => {
        if (productAccessData.length > 0 && !selectedProductUid) {
            const defaultProduct = productAccessData.find((p) => p.isdefault)
            if (defaultProduct) {
                setSelectedProductUid(defaultProduct.templateproductaccessuid)
            }
        }
    }, [productAccessData]) // eslint-disable-line react-hooks/exhaustive-deps

    // ============ COLUMNS ============
    const productAccessColumns = useMemo(
        () =>
            buildProductAccessColumns(
                t,
                selectedProductUid,
                handleSelectProduct,
                handleProductSettings
            ),
        [t, selectedProductUid, handleSelectProduct, handleProductSettings]
    )

    // ============ SEARCH KEYS ============
    const searchKeys = useMemo<string[]>(
        () => ['productid', 'productname', 'lob', 'sublob'],
        []
    )

    // ============ SAVE AS DEFAULT ============
    const [isSavingDefault, setIsSavingDefault] = useState(false)

    const handleSaveDefault = useCallback(async () => {
        if (!selectedProductUid) {
            toast.error(
                t(
                    'config.template.detail.selectProductFirst',
                    'Please select a product first'
                )
            )
            return
        }
        if (!resolvedTemplateId || !companycode) return

        setIsSavingDefault(true)
        try {
            await updateDefaultProduct({
                templateuid: resolvedTemplateId,
                templateproductaccessuid: selectedProductUid,
                addedby: user?.email ?? 'System',
                companycode,
            })
            toast.success(
                t(
                    'config.template.detail.defaultSaved',
                    'Default product saved successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: [
                    'template-product-access',
                    resolvedTemplateId,
                    companycode,
                ],
            })
        } catch (error: unknown) {
            const err = error as {
                response?: { data?: { statusMsg?: string; message?: string } }
                message?: string
            }
            toast.error(
                err?.response?.data?.statusMsg ||
                    err?.response?.data?.message ||
                    err?.message ||
                    'Failed to save default product'
            )
        } finally {
            setIsSavingDefault(false)
        }
    }, [
        selectedProductUid,
        resolvedTemplateId,
        companycode,
        user,
        queryClient,
        t,
    ])

    // ============ ADD/EDIT SLIDE PANEL ============
    const [isAddEditPanelOpen, setIsAddEditPanelOpen] = useState(false)
    const [productMasterList, setProductMasterList] = useState<
        IProductMasterItem[]
    >([])
    const [isProductMasterLoading, setIsProductMasterLoading] = useState(false)

    const fetchProductMasterList = useCallback(async () => {
        if (!companycode) return
        setIsProductMasterLoading(true)
        try {
            const res = await getProductMasterList(companycode)
            const response = res?.data?.response
            // Response is array of { productmaster: {...}, insuredcategory: [] }
            if (Array.isArray(response)) {
                const products = response
                    .map(
                        (item: Record<string, unknown>) =>
                            item.productmaster as IProductMasterItem
                    )
                    .filter(Boolean)
                setProductMasterList(products)
                return
            }
            setProductMasterList([])
        } catch {
            toast.error(
                t(
                    'config.template.detail.productListError',
                    'Failed to load product list'
                )
            )
            setProductMasterList([])
        } finally {
            setIsProductMasterLoading(false)
        }
    }, [companycode, t])

    const handleOpenAddEditPanel = useCallback(() => {
        setIsAddEditPanelOpen(true)
        fetchProductMasterList()
    }, [fetchProductMasterList])

    const handleCloseAddEditPanel = useCallback(() => {
        setIsAddEditPanelOpen(false)
    }, [])

    const [isSavingProducts, setIsSavingProducts] = useState(false)

    const handleSaveProducts = useCallback(
        async (selectedProductIds: number[]) => {
            if (selectedProductIds.length === 0) return
            if (!resolvedTemplateId || !companycode) return

            // Build templateproducts array from selected IDs + productMasterList
            const templateproducts: ISaveTemplateProductItem[] =
                selectedProductIds
                    .map((id) => {
                        const product = productMasterList.find(
                            (p) => p.productid === id
                        )
                        if (!product) return null
                        return {
                            productid: product.productid,
                            productname: product.productname,
                            lob: product.lob,
                            sublob: product.sublob,
                        }
                    })
                    .filter(Boolean) as ISaveTemplateProductItem[]

            setIsSavingProducts(true)
            try {
                await saveTemplateProducts({
                    templateuid: resolvedTemplateId,
                    templateproducts,
                    companycode,
                    addedby: user?.email ?? 'System',
                })
                toast.success(
                    t(
                        'config.template.detail.productsSaved',
                        'Products saved successfully'
                    )
                )
                queryClient.invalidateQueries({
                    queryKey: [
                        'template-product-access',
                        resolvedTemplateId,
                        companycode,
                    ],
                })
                setIsAddEditPanelOpen(false)
            } catch (error: unknown) {
                const err = error as {
                    response?: {
                        data?: { statusMsg?: string; message?: string }
                    }
                    message?: string
                }
                toast.error(
                    err?.response?.data?.statusMsg ||
                        err?.response?.data?.message ||
                        err?.message ||
                        'Failed to save products'
                )
            } finally {
                setIsSavingProducts(false)
            }
        },
        [
            resolvedTemplateId,
            companycode,
            user,
            productMasterList,
            queryClient,
            t,
        ]
    )

    // ============ NAVIGATION ============
    const handleBack = () => {
        navigate('/config/template')
    }

    return {
        t,
        groupCode: routeGroupCode,
        templateId: resolvedTemplateId,
        companycode: companycode ?? '',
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
        // Product access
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
    }
}
