/**
 * ViewRIProductConfigModal - View RI Product Group details
 */
import { useQuery } from '@tanstack/react-query'
import { Package, Pencil, Link2, CheckCircle, XCircle } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'

import type { IRIProductGroupMaster, IRIProductGroupMap } from './types'

interface ViewRIProductConfigModalProps {
    isOpen: boolean
    group: IRIProductGroupMaster | null
    onClose: () => void
    onEdit: () => void
    onMapping: () => void
}

export function ViewRIProductConfigModal({
    isOpen,
    group,
    onClose,
    onEdit,
    onMapping,
}: ViewRIProductConfigModalProps) {
    const { t } = useTranslation()
    const { companycode, regcode } = getSelectedConfig()
    // Fetch product mappings for this group
    const { data: mappings = [], isLoading: isLoadingMappings } = useQuery({
        queryKey: ['ri', 'productGroupMap', group?.riproductgroupcode],
        queryFn: async () => {
            if (!group?.riproductgroupcode) return []
            try {
                const response = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MAP,
                    {
                        riproductgroupcode: group.riproductgroupcode,
                        companycode,
                        regcode,
                    }
                )
                if (response.data?.statusCode === 200) {
                    return response.data.response || []
                }
                return []
            } catch {
                return []
            }
        },
        enabled: isOpen && !!group?.riproductgroupcode,
    })

    if (!group) return null

    const formatDate = (date: string | null | undefined) => {
        if (!date) return '-'
        const d = new Date(date)
        const day = String(d.getDate()).padStart(2, '0')
        const month = d.toLocaleString('en-US', { month: 'short' })
        const year = d.getFullYear()
        return `${day}-${month}-${year}`
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.riProductConfig.viewGroup',
                'View Product Group'
            )}
            subtitle={`${group.riproductgroupname} · ${group.riproductgroupcode}`}
            headerIcon={<Package className="w-5 h-5" />}
            size="wide"
            contentClassName="px-6 py-5"
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={onMapping}
                        icon={<Link2 className="w-4 h-4" />}
                    >
                        {t(
                            'reinsurance.riProductConfig.manageMapping',
                            'Manage Mapping'
                        )}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onEdit}
                        icon={<Pencil className="w-4 h-4" />}
                    >
                        {t('common.edit', 'Edit')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-6">
                {/* Group Info Card */}
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg">
                            <Package className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                        {group.riproductgroupname}
                                    </h3>
                                    <p className="text-sm font-mono text-gray-500 dark:text-gray-400">
                                        {group.riproductgroupcode}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {group.status === 'ACTV' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                            <CheckCircle className="w-3 h-3" />
                                            {t(
                                                'reinsurance.common.active',
                                                'Active'
                                            )}
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                                            <XCircle className="w-3 h-3" />
                                            {t(
                                                'reinsurance.common.inactive',
                                                'Inactive'
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                            {group.description && (
                                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                    {group.description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Product Mappings */}
                <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                        {t(
                            'reinsurance.riProductConfig.mappedProducts',
                            'Mapped Products'
                        )}{' '}
                        ({mappings.length})
                    </h4>

                    {isLoadingMappings ? (
                        <div className="p-4 text-center text-sm text-gray-500">
                            {t('common.loading', 'Loading...')}
                        </div>
                    ) : mappings.length === 0 ? (
                        <div className="p-4 text-center text-sm text-gray-500 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            {t(
                                'reinsurance.riProductConfig.noProductsMapped',
                                'No products mapped to this group'
                            )}
                        </div>
                    ) : (
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-800">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                            {t(
                                                'reinsurance.riProductConfig.productName',
                                                'Product'
                                            )}
                                        </th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                            {t(
                                                'reinsurance.riProductConfig.fromEffective',
                                                'From Effective Date'
                                            )}
                                        </th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                            {t(
                                                'reinsurance.riProductConfig.toEffective',
                                                'To Effective Date'
                                            )}
                                        </th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                            {t(
                                                'reinsurance.riProductConfig.fromUW',
                                                'From Underwriting Date'
                                            )}
                                        </th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                            {t(
                                                'reinsurance.riProductConfig.toUW',
                                                'To Underwriting Date'
                                            )}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {mappings.map(
                                        (mapping: IRIProductGroupMap) => (
                                            <tr
                                                key={mapping.riproductgroupid}
                                                className="hover:bg-gray-50 dark:hover:bg-gray-800"
                                            >
                                                <td className="px-4 py-2">
                                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {mapping.productname ||
                                                            `Product ${mapping.productid}`}
                                                    </span>
                                                    <span className="text-xs text-gray-500 ml-1">
                                                        ({mapping.productid})
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.fromeffectivedate
                                                    )}
                                                </td>
                                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.toeffectivedate
                                                    )}
                                                </td>
                                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.fromuwdate
                                                    )}
                                                </td>
                                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.touwdate
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </SlidePanel>
    )
}
