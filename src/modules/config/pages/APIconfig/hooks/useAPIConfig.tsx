/**
 * useAPIConfig - Hook for API Config page state & handlers
 */

import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { Settings2, Layers } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import type {
    ApiListItem,
    ApiConfigRouteState,
    ApiMappingRouteState,
    PartnerMappingRouteState,
    ApiParams,
} from '../../../types/apiConfig/apiConfig.types'
import type { FilterField } from '@/components/ui'

export function useAPIConfig() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const [activeTab, setActiveTab] = useState('api-list')
    const [searchTerm, setSearchTerm] = useState('')
    const [filterOpen, setFilterOpen] = useState(false)
    const [filterValues, setFilterValues] = useState<Record<string, string>>({
        purpose: 'EXTERNALSEND',
    })
    const [addApiPanelOpen, setAddApiPanelOpen] = useState(false)
    const [editingApi, setEditingApi] = useState<ApiListItem | null>(null)

    const routeState = location.state as ApiConfigRouteState | undefined

    // Shared API params for both tabs
    const apiParams: ApiParams = useMemo(
        () => ({
            productid:
                routeState?.productid || selectedConfig?.productid || null,
            lob: routeState?.lob || selectedConfig?.lob || null,
            sublob: routeState?.sublob || selectedConfig?.sublob || null,
            transactioncode:
                routeState?.transactioncode ||
                selectedConfig?.transactioncode ||
                null,
            effectivedate: null,
            versionid: Number(
                routeState?.versionid ?? selectedConfig?.versionid ?? 1
            ),
            apipurpose: routeState?.apipurpose || null,
            companycode:
                routeState?.companycode || selectedConfig?.companycode || '',
            filterparam: { noofrecord: -1 },
        }),
        [routeState, selectedConfig]
    )

    const handleAddNewApi = useCallback(() => {
        navigate('/config/api-config/add', {
            state: { panelMode: 'add' },
        })
    }, [navigate])

    const handleEditApi = useCallback(
        (item: ApiListItem) => {
            navigate('/config/api-config/add', {
                state: { editingApi: item, panelMode: 'edit' },
            })
        },
        [navigate]
    )

    const handleAddApiClose = useCallback(() => {
        setAddApiPanelOpen(false)
        setEditingApi(null)
    }, [])

    const handleOpenMapping = useCallback(
        (item: {
            apiname: string
            apicode: string
            id?: string
            [key: string]: unknown
        }) => {
            const mappingState: ApiMappingRouteState = {
                apicode: item.apicode,
                apiname: item.apiname,
                jsonuploadid: String(item.jsonuploadid || item.id || ''),
                productcode: String(item.productcode || ''),
            }
            navigate(`/config/api-config/${item.apiname}`, {
                state: mappingState,
            })
        },
        [navigate]
    )

    const handleOpenPartnerMapping = useCallback(
        (item: {
            apiname: string
            apicode: string
            [key: string]: unknown
        }) => {
            const partnerState: PartnerMappingRouteState = {
                apicode: item.apicode,
                apiname: item.apiname,
                companycode: selectedConfig?.companycode || '',
                jsonuploadid: String(item.jsonuploadid || item.id || ''),
            }
            navigate(`/config/api-config/${item.apiname}/partner-mapping`, {
                state: partnerState,
            })
        },
        [navigate, selectedConfig]
    )

    const handleFilterChange = useCallback((id: string, value: string) => {
        setFilterValues((prev) => ({ ...prev, [id]: value }))
    }, [])

    const handleClearFilters = useCallback(() => {
        setSearchTerm('')
        setFilterValues({ purpose: 'EXTERNALSEND' })
    }, [])

    const tabs = useMemo(
        () => [
            {
                id: 'api-list',
                label: t('config.apiConfig.tabs.apiList', 'API List'),
                icon: <Settings2 className="w-4 h-4" />,
            },
            {
                id: 'api-groups',
                label: t('config.apiConfig.tabs.apiGroups', 'API Groups'),
                icon: <Layers className="w-4 h-4" />,
            },
        ],
        [t]
    )

    const filters: FilterField[] = useMemo(
        () => [
            {
                id: 'purpose',
                label: t('config.apiConfig.filterPurpose', 'API Purpose'),
                type: 'select',
                options: [
                    {
                        value: 'UICONFIG',
                        label: t(
                            'config.apiConfig.purpose.uiConfig',
                            'UI Config'
                        ),
                    },
                    {
                        value: 'EXTERNALSEND',
                        label: t(
                            'config.apiConfig.purpose.externalSend',
                            'External Send'
                        ),
                    },
                    {
                        value: 'EXTERNALPULL',
                        label: t(
                            'config.apiConfig.purpose.externalPull',
                            'External Pull'
                        ),
                    },
                ],
                placeholder: t('config.apiConfig.allPurposes', 'All Purposes'),
            },
        ],
        [t]
    )

    return {
        t,
        activeTab,
        setActiveTab,
        searchTerm,
        setSearchTerm,
        filterOpen,
        setFilterOpen,
        filterValues,
        addApiPanelOpen,
        setAddApiPanelOpen,
        editingApi,
        setEditingApi,
        apiParams,
        tabs,
        filters,
        handleAddNewApi,
        handleEditApi,
        handleAddApiClose,
        handleOpenMapping,
        handleOpenPartnerMapping,
        handleFilterChange,
        handleClearFilters,
    }
}
