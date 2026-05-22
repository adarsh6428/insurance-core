/**
 * AttrMapPage
 * Standalone page for managing SI & Premium Attribute Mappings for a cession group.
 * Navigated to from the Cession Config listing via a Database icon.
 */
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Database } from 'lucide-react'

import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'

import { RiPageHeader } from '../../shared'
import { AttrMapPanel } from './components/AttrMapPanel'

// Route state passed from the listing page
interface AttrMapRouteState {
    cessionGroup?: {
        ricessiongroupid: number
        cessiongroupcode: string
        cessionname: string | null
        riproductgroupcode: string
        riproductgroupname?: string
    }
}

export function AttrMapPage() {
    const location = useLocation()
    const { t } = useTranslation()
    const goBack = useGoBack('/reinsurance/masters/reinsurance-product')

    const routeState = location.state as AttrMapRouteState | null
    const cessionGroup = routeState?.cessionGroup

    const ricessiongroupid = cessionGroup?.ricessiongroupid ?? null

    const { companycode } = getSelectedConfig()

    // Fetch transaction codes from Transaction Master API
    const { data: transactionCodeOptions = [] } = useQuery({
        queryKey: ['ri', 'transactionMaster', 'attrMapPage', companycode],
        queryFn: async () => {
            const res = await apiClient.post<{
                statusCode: number
                response: {
                    transactioncode: string
                    transactionname: string
                }[]
            }>(API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL, {
                filterparam: {
                    NOOFRECORD: 5000,
                },
                companycode,
            })
            const items = Array.isArray(res.data?.response)
                ? res.data.response
                : []
            return [
                { value: '', label: 'All Transactions (Default)' },
                ...items.map((txn) => ({
                    value: txn.transactioncode,
                    label: `${txn.transactioncode} — ${txn.transactionname}`,
                })),
            ]
        },
        staleTime: 5 * 60 * 1000,
    })

    // Fetch products from Product Master API
    const { data: productOptions = [] } = useQuery({
        queryKey: ['ri', 'productMaster', 'attrMapPage', companycode],
        queryFn: async () => {
            const res = await apiClient.post<{
                statusCode: number
                response: {
                    productid: number
                    productname: string
                    productcode?: string
                }[]
            }>(API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST, {
                filterparam: {
                    NOOFRECORD: 5000,
                },
                companycode,
            })
            const items = Array.isArray(res.data?.response)
                ? res.data.response
                : []
            return items.map((p) => ({
                value: String(p.productid),
                label: p.productcode
                    ? `${p.productname} (${p.productcode})`
                    : p.productname,
            }))
        },
        staleTime: 5 * 60 * 1000,
    })

    const cessionLabel = cessionGroup
        ? cessionGroup.cessionname || cessionGroup.cessiongroupcode
        : ''
    const productGroupLabel = cessionGroup
        ? cessionGroup.riproductgroupname || cessionGroup.riproductgroupcode
        : ''

    return (
        <div className="p-6">
            <RiPageHeader
                title={t('reinsurance.attrMap.pageTitle', 'Attribute Mappings')}
                subtitle={
                    cessionGroup ? (
                        <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                                {cessionLabel}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                {productGroupLabel}
                            </span>
                        </div>
                    ) : undefined
                }
                icon={Database}
                onBack={goBack}
            />

            <div className="mt-6">
                <AttrMapPanel
                    ricessiongroupid={ricessiongroupid}
                    transactionCodeOptions={transactionCodeOptions}
                    productOptions={productOptions}
                />
            </div>
        </div>
    )
}
