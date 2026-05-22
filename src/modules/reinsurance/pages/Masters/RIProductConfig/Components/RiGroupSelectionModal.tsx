/**
 * RI Group Selection Modal
 * Allows selecting an RI Program Group before configuring cession
 * Optionally filters by product ID to show only mapped RI groups
 */
import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { X, Search } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import type { RIGroup } from '@/types/reinsurance'
import type { IRIProductGroupMaster } from './types'

interface RiGroupSelectionModalProps {
    isOpen: boolean
    onSelect: (group: RIGroup) => void
    onClose: () => void
    productId?: string
}

export function RiGroupSelectionModal({
    isOpen,
    onSelect,
    onClose,
    productId,
}: RiGroupSelectionModalProps) {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const { companycode, regcode } = getSelectedConfig()

    // Fetch RI Product Group Masters if productId is provided
    const { data: productGroupMasters = [] } = useQuery({
        queryKey: ['ri', 'product-group-masters', productId],
        queryFn: async () => {
            if (!productId) return []

            const response = await apiClient.post<{
                statusCode: number
                response: IRIProductGroupMaster[]
            }>(API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MASTER, {
                riproductgroupmasterid: null,
                riproductgroupcode: null,
                riproductgroupname: null,
                status: null,
                productid: productId,
                companycode,
                regcode,
                appcode: 'INSURANCEAPP',
            })

            if (response.data?.statusCode === 200 && response.data?.response) {
                return response.data.response
            }
            return []
        },
        staleTime: 5 * 60 * 1000,
        enabled: isOpen && !!productId,
    })

    // Fetch all RI Program Groups (for when no product is selected, or to get full group details)
    const { data: allRiGroups = [], isLoading } = useQuery({
        queryKey: ['ri', 'groups', 'cession-selection'],
        queryFn: async () => {
            const response = await apiClient.post<{
                statusCode: number
                response: RIGroup[]
            }>(API_ENDPOINTS.REINSURANCE.GET_RIGROUP, {
                riprogramgroupid: null,
                riprogramgroupcode: null,
                riprogramgroupname: null,
                riprogramgrouptype: null,
                status: 'ACTV',
                companycode,
                regcode,
                appcode: 'INSURANCEAPP',
            })

            if (response.data?.statusCode === 200 && response.data?.response) {
                return response.data.response
            }
            return []
        },
        staleTime: 5 * 60 * 1000,
        enabled: isOpen,
    })

    // Filter RI groups based on product selection
    const riGroups = useMemo(() => {
        if (!productId || productGroupMasters.length === 0) {
            return allRiGroups
        }

        // Get the RI group codes from product group masters
        const mappedGroupCodes = productGroupMasters.map(
            (master) => master.ripropgroup
        )

        // Filter all RI groups to only show those mapped to this product
        return allRiGroups.filter((group) =>
            mappedGroupCodes.includes(group.groupCode)
        )
    }, [allRiGroups, productGroupMasters, productId])

    const filteredGroups = useMemo(() => {
        if (!searchTerm) return riGroups
        const searchLower = searchTerm.toLowerCase()
        return riGroups.filter(
            (group) =>
                group.groupCode?.toLowerCase().includes(searchLower) ||
                group.groupName?.toLowerCase().includes(searchLower) ||
                group.lob?.toLowerCase().includes(searchLower)
        )
    }, [riGroups, searchTerm])

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {t(
                            'reinsurance.cessionConfig.selectRiGroup',
                            'Select RI Program Group'
                        )}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Search */}
                <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t(
                                'reinsurance.cessionConfig.searchRiGroup',
                                'Search by code, name, or LOB...'
                            )}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>

                {/* Groups List */}
                <div className="flex-1 overflow-y-auto p-4">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-slate-500 dark:text-slate-400">
                                {t('common.loading', 'Loading...')}
                            </div>
                        </div>
                    ) : filteredGroups.length === 0 ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'reinsurance.cessionConfig.noRiGroups',
                                    'No RI groups found'
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {filteredGroups.map((group) => (
                                <button
                                    key={group.id}
                                    onClick={() => {
                                        onSelect(group)
                                        onClose()
                                    }}
                                    className="w-full p-4 text-left border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700 transition-colors group"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                                {group.groupName}
                                            </div>
                                            <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                                                {group.groupCode}
                                            </div>
                                            {group.lob && (
                                                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                                    {t(
                                                        'reinsurance.common.lob',
                                                        'LOB'
                                                    )}
                                                    : {group.lob}
                                                </div>
                                            )}
                                            {group.description && (
                                                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                                    {group.description}
                                                </div>
                                            )}
                                        </div>
                                        <div className="ml-2 px-2 py-1 rounded text-xs font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                            {group.groupType}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
