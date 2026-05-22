import { ChevronRight, FileText, Landmark } from 'lucide-react'
import React, { useMemo, useState, useCallback } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { IconButton } from '@/components/ui/Button'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { getProductMasterList } from '../../services/Template/templateService'
import type {
    ITemplateNavigationState,
    IProductMasterItem,
} from '../../types/Template/template.types'

// ─── Columns ──────────────────────────────────────────────────────────────────

const buildColumns = (
    t: (key: string, fallback: string) => string,
    onRiders: (item: IProductMasterItem) => void,
    onFund: (item: IProductMasterItem) => void,
    onForward: (item: IProductMasterItem) => void
): IDraggableColumn<IProductMasterItem>[] => [
    {
        key: 'productid',
        header: t('config.template.detail.productId', 'Product ID'),
        render: (item: IProductMasterItem) => (
            <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                {item.productid}
            </span>
        ),
    },
    {
        key: 'productname',
        header: t('config.template.detail.productName', 'Product Name'),
        render: (item: IProductMasterItem) => (
            <span className="text-sm text-slate-700 dark:text-slate-300">
                {item.productname ?? '—'}
            </span>
        ),
    },
    {
        key: 'lob',
        header: t('config.template.detail.lob', 'LOB'),
        render: (item: IProductMasterItem) => (
            <span className="text-sm text-slate-600 dark:text-slate-400">
                {item.lob ?? '—'}
            </span>
        ),
    },
    {
        key: 'sublob',
        header: t('config.template.detail.sublob', 'Sub LOB'),
        render: (item: IProductMasterItem) => (
            <span className="text-sm text-slate-600 dark:text-slate-400">
                {item.sublob ?? '—'}
            </span>
        ),
    },
    {
        key: 'actions',
        header: '',
        width: '7rem',
        align: 'right',
        cellType: 'actions',
        render: (item: IProductMasterItem) => (
            <div
                className="flex gap-1 justify-end items-center"
                onClick={(e) => e.stopPropagation()}
            >
                <Tooltip
                    content={t(
                        'config.template.productConfig.riders',
                        'Riders'
                    )}
                    position="top"
                    arrow
                >
                    <IconButton
                        icon={<FileText className="w-4 h-4" />}
                        variant="ghost"
                        size="sm"
                        onClick={() => onRiders(item)}
                        aria-label={t(
                            'config.template.productConfig.riders',
                            'Riders'
                        )}
                        className="p-1.5! rounded-md! text-primary-500! dark:text-primary-400! hover:text-primary-600! dark:hover:text-primary-300! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                    />
                </Tooltip>
                <Tooltip
                    content={t('config.template.productConfig.fund', 'Fund')}
                    position="top"
                    arrow
                >
                    <IconButton
                        icon={<Landmark className="w-4 h-4" />}
                        variant="ghost"
                        size="sm"
                        onClick={() => onFund(item)}
                        aria-label={t(
                            'config.template.productConfig.fund',
                            'Fund'
                        )}
                        className="p-1.5! rounded-md! text-gray-400! dark:text-slate-500! hover:text-amber-600! dark:hover:text-amber-400! hover:bg-amber-50! dark:hover:bg-amber-900/20!"
                    />
                </Tooltip>
                <IconButton
                    icon={<ChevronRight className="w-4 h-4" />}
                    variant="ghost"
                    size="sm"
                    onClick={() => onForward(item)}
                    aria-label={t('common.view', 'View')}
                    className="p-1.5! rounded-md! text-slate-400! dark:text-slate-500! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                />
            </div>
        ),
    },
]

export const useTemplateProductConfigDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { groupCode: routeGroupCode, templateId } = useParams<{
        groupCode: string
        templateId: string
    }>()
    const location = useLocation()
    const selectedConfig = getSelectedConfig() ?? {}
    const { companycode } = selectedConfig

    // ============ RESOLVED TEMPLATE ID ============
    const resolvedTemplateId = templateId ?? selectedConfig.templateuid ?? ''

    // ============ NAVIGATION STATE ============
    const navState = location?.state as ITemplateNavigationState | null
    const template = navState?.template
    const templateName = template?.templatename ?? resolvedTemplateId

    // ============ PRODUCT LIST ============
    const [productList, setProductList] = useState<IProductMasterItem[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const fetchProducts = useCallback(async () => {
        if (!companycode) return
        setIsLoading(true)
        try {
            const res = await getProductMasterList(companycode)
            const response = res?.data?.response
            if (Array.isArray(response)) {
                const products = response
                    .map(
                        (item: Record<string, unknown>) =>
                            item.productmaster as IProductMasterItem
                    )
                    .filter(Boolean)
                    .filter((p) => p.prodtype === 'PRODUCT')
                setProductList(products)
                return
            }
            setProductList([])
        } catch {
            toast.error(
                t(
                    'config.template.detail.productListError',
                    'Failed to load product list'
                )
            )
            setProductList([])
        } finally {
            setIsLoading(false)
        }
    }, [companycode, t])

    // Fetch on mount
    React.useEffect(() => {
        fetchProducts()
    }, [fetchProducts])

    // ============ PRODUCT FILTER ============
    const [selectedProductId, setSelectedProductId] = useState<string>('')

    const productOptions = useMemo(
        () => [
            {
                value: '',
                label: t(
                    'config.template.productConfig.allProducts',
                    'All Products'
                ),
            },
            ...productList.map((p) => ({
                value: String(p.productid),
                label: p.productname,
            })),
        ],
        [productList, t]
    )

    const filteredProductList = useMemo(() => {
        if (!selectedProductId) return productList
        return productList.filter(
            (p) => String(p.productid) === selectedProductId
        )
    }, [productList, selectedProductId])

    const handleProductFilterChange = useCallback(
        (value: string | number | boolean) => {
            setSelectedProductId(String(value))
        },
        []
    )

    // ============ ACTIONS ============

    // FileText icon → navigate to rider listing page
    const handleFileAction1 = useCallback(
        (item: IProductMasterItem) => {
            // Store productid in selectedConfig
            useAuthStore.getState().setSelectedConfig({
                ...getSelectedConfig(),
                productid: item.productid,
                productname: item.productname,
            })
            navigate(
                `/config/template/riders/${resolvedTemplateId}/${item.productid}`,
                {
                    state: {
                        templateName,
                        productName: item.productname,
                    },
                }
            )
        },
        [navigate, resolvedTemplateId, templateName]
    )

    // Fund icon → navigate to fund listing page
    const handleFundAction = useCallback(
        (item: IProductMasterItem) => {
            useAuthStore.getState().setSelectedConfig({
                ...getSelectedConfig(),
                productid: item.productid,
                productname: item.productname,
            })
            navigate(
                `/config/template/fund-listing/${resolvedTemplateId}/${item.productid}`,
                {
                    state: {
                        templateName,
                        productName: item.productname,
                    },
                }
            )
        },
        [navigate, resolvedTemplateId, templateName]
    )

    // ChevronRight → navigate to fund more details page
    const handleForward = useCallback(
        (item: IProductMasterItem) => {
            useAuthStore.getState().setSelectedConfig({
                ...getSelectedConfig(),
                productid: item.productid,
                productname: item.productname,
            })
            navigate(
                `/config/template/fund-more-details/${resolvedTemplateId}/${item.productid}/0/0`,
                {
                    state: {
                        templateId: resolvedTemplateId,
                        templateName,
                        productId: item.productid,
                        productName: item.productname,
                        fundStrategyCode: '',
                        fundStrategyName: '',
                        companycode: companycode ?? '',
                        fundCode: '',
                        fundName: item.productname,
                        lob: item.lob,
                        sublob: item.sublob,
                    },
                }
            )
        },
        [navigate, resolvedTemplateId, templateName, companycode]
    )

    // ============ COLUMNS ============
    const columns = useMemo(
        () =>
            buildColumns(t, handleFileAction1, handleFundAction, handleForward),
        [t, handleFileAction1, handleFundAction, handleForward]
    )

    const searchKeys = useMemo<string[]>(
        () => ['productid', 'productname', 'lob', 'sublob'],
        []
    )

    // ============ NAVIGATION ============
    const handleBack = useCallback(() => {
        navigate('/config/template')
    }, [navigate])

    return {
        t,
        groupCode: routeGroupCode,
        templateId: resolvedTemplateId,
        companycode: companycode ?? '',
        templateName,
        // Product list
        productList: filteredProductList,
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
    }
}
