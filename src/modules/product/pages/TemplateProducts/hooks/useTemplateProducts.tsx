import { Pencil, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { CACHE_TIMES } from '@/lib/queryClient'
import { getSelectedConfig } from '@/store/authStore'
import { apiClient } from '@/utils'

// ============ ENV ============

const SOURCE_CONFIG_MASTER_DATA = import.meta.env.VITE_SOURCE_MASTER_API_URL

// ============ TYPES ============

export interface ITemplateProductAccessRow {
    templateproductaccessuid: string
    templateuid: string
    productid: number
    productsequence: number
    metadata: string | null
    regcode: string
    addedby: string
    updatedby: string
    addeddate: string
    updateddate: string
    isdeleted: boolean
    fromversionid: number | null
    toversionid: number | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    companycode: string | null
    productname: string | null
    lob: string | null
    sublob: string | null
    isdefault: boolean
    templateu: string | null
    [key: string]: unknown
}

// ============ API HOOK ============

const useGetTemplateProductAccessData = (
    templateId: string,
    companycode: string,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['template-product-access', templateId, companycode],
        queryFn: () =>
            apiClient.get<{ response: ITemplateProductAccessRow[] }>(
                `${API_ENDPOINTS.SOURCECONFIG.GET_TEMPLATE_PRODUCT_ACCESS_DATA}/${templateId}/${companycode}`,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!templateId && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

// ============ COLUMNS ============

const buildColumns = (
    t: (key: string, fallback: string) => string,
    selectedUid: string | null,
    onSelect: (uid: string) => void,
    onEdit: (item: ITemplateProductAccessRow) => void,
    onDelete: (item: ITemplateProductAccessRow) => void
): IDraggableColumn<ITemplateProductAccessRow>[] => [
    {
        key: 'select',
        header: t('common.select', 'Select'),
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
        key: 'actions',
        header: t('common.actions', 'Actions'),
        width: '6rem',
        align: 'center',
        cellType: 'actions',
        render: (item: ITemplateProductAccessRow) => (
            <div className="flex items-center justify-center gap-1">
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onEdit(item)
                    }}
                    className="flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:text-primary-400 dark:hover:bg-primary-900/20 transition-colors"
                    aria-label={t('common.edit', 'Edit')}
                >
                    <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onDelete(item)
                    }}
                    className="flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                    aria-label={t('common.delete', 'Delete')}
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            </div>
        ),
    },
]

// ============ HOOK ============

export const useTemplateProducts = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { templateId } = useParams<{ templateId: string }>()
    const { companycode } = getSelectedConfig() ?? {}

    // ============ SELECTION STATE ============
    const [selectedProductUid, setSelectedProductUid] = useState<string | null>(
        null
    )

    const handleSelectProduct = useCallback((uid: string) => {
        setSelectedProductUid((prev) => (prev === uid ? null : uid))
    }, [])

    // ============ ACTION HANDLERS ============
    const handleEdit = useCallback((_item: ITemplateProductAccessRow) => {
        // TODO: open edit modal/panel
    }, [])

    const handleDelete = useCallback((_item: ITemplateProductAccessRow) => {
        // TODO: open delete confirmation
    }, [])

    // ============ PRODUCT ACCESS DATA ============
    const {
        data: productAccessRaw,
        isLoading,
        isError,
    } = useGetTemplateProductAccessData(
        templateId ?? '',
        companycode ?? '',
        !!templateId && !!companycode
    )

    const productAccessData = useMemo<ITemplateProductAccessRow[]>(() => {
        const raw = productAccessRaw?.data?.response
        return Array.isArray(raw) ? raw : []
    }, [productAccessRaw])

    // ============ COLUMNS ============
    const columns = useMemo(
        () =>
            buildColumns(
                t,
                selectedProductUid,
                handleSelectProduct,
                handleEdit,
                handleDelete
            ),
        [t, selectedProductUid, handleSelectProduct, handleEdit, handleDelete]
    )

    // ============ SEARCH KEYS ============
    const searchKeys = useMemo<string[]>(
        () => ['productid', 'productname', 'lob', 'sublob'],
        []
    )

    // ============ NAVIGATION ============
    const handleBack = useCallback(() => {
        navigate(-1)
    }, [navigate])

    return {
        t,
        templateId: templateId ?? '',
        companycode: companycode ?? '',
        productAccessData,
        columns,
        isLoading,
        isError,
        searchKeys,
        handleBack,
    }
}
