import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, useCallback } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import type { SelectOption } from '@/components/ui/form-inputs/Select'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { getUser, useAuthStore } from '@/store/authStore'
import { apiClient } from '@/utils'
import { toast } from '@/utils/toast'

import {
    useGetUIWorkflowData,
    getKeywordGroupTemplateProductMapping,
    fetchAllKeywordGroups,
    saveKeywordGroupTemplateProductMapping,
} from '../../services/Template/templateService'
import type { KeywordGroup } from '../../types/LobSetup'
import type {
    ITemplateNavigationState,
    IProductMasterItem,
} from '../../types/Template/template.types'
import type {
    IKeywordGroupTemplateProductMapRow,
    IProductMapTableRow,
} from '../../types/Template/proposal.types'

// ============ VIEW MODE (dropdown) ============

type ViewMode = 'setup'

const VIEW_MODE_OPTIONS: SelectOption[] = [{ value: 'setup', label: 'Setup' }]

// ============ SETUP TABS ============

const SETUP_TABS = [
    { id: 'PROPOSAL_LISTING', label: 'Proposal Listing' },
    { id: 'PROPOSAL_PRODUCT_MAP', label: 'Proposal Product Map' },
]

// ============ HOOK ============

export const useTemplateProposalDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const queryClient = useQueryClient()
    const { templateId } = useParams<{
        templateId: string
        groupCode: string
    }>()
    const { selectedConfig } = useAuthStore()
    const companycode = selectedConfig?.companycode || ''
    const user = getUser()

    // ============ TEMPLATE NAME ============
    const navState = location.state as ITemplateNavigationState | null
    const templateName =
        navState?.template?.templatename ||
        sessionStorage.getItem(`template-name-${templateId}`) ||
        t('config.template.detail.title', 'Proposal Config template')

    // ============ VIEW MODE ============
    const [viewMode, setViewMode] = useState<ViewMode>('setup')

    const handleViewModeChange = useCallback((value: string) => {
        setViewMode(value as ViewMode)
    }, [])

    // ============ SETUP TABS ============
    const setupTabs = useMemo(
        () =>
            SETUP_TABS.map((tab) => ({
                id: tab.id,
                label: t(
                    `config.template.proposal.tab.${tab.id.toLowerCase()}`,
                    tab.label
                ),
            })),
        [t]
    )
    const [activeSetupTab, setActiveSetupTab] = useState(SETUP_TABS[0].id)

    const isProductMapTabActive = activeSetupTab === 'PROPOSAL_PRODUCT_MAP'

    // ============ API 1: GetKeywordGroup (PROPOSAL LISTING) ============
    // Only send companycode — no calcstep/transactioncode filtering
    const {
        data: proposalListingData = [],
        isLoading: isProposalListingLoading,
    } = useQuery<KeywordGroup[]>({
        queryKey: ['proposal-keyword-groups', companycode],
        queryFn: async () => {
            const response = await fetchAllKeywordGroups(companycode)
            return (response?.data?.response as KeywordGroup[]) ?? []
        },
        enabled: !!companycode,
    })

    // ============ API 2: GetAllProductConfig ============
    const { data: productMasterData, isLoading: isProductMasterLoading } =
        useQuery<IProductMasterItem[]>({
            queryKey: ['product-master-list-proposal', companycode],
            queryFn: async () => {
                const response = await apiClient.post<{
                    response:
                        | { PRODUCTMASTER: IProductMasterItem[] }
                        | IProductMasterItem[]
                }>(API_ENDPOINTS?.SOURCECONFIG?.GET_ALL_PRODUCT_CONFIG, {
                    filterparam: {},
                    inforequired: { PRODUCTMASTER: '' },
                    companycode,
                })
                const raw = response?.data?.response
                // Response is array of { productmaster: {...}, ... }
                if (Array.isArray(raw)) {
                    return raw
                        .map(
                            (item: Record<string, unknown>) =>
                                item.productmaster as IProductMasterItem
                        )
                        .filter(Boolean)
                }
                return []
            },
            enabled: !!companycode && isProductMapTabActive,
        })

    const productMasterList = useMemo(
        () => productMasterData ?? [],
        [productMasterData]
    )

    // ============ API 3: GetUIWorkflowData ============
    const { data: workflowData, isLoading: isWorkflowLoading } =
        useGetUIWorkflowData(
            templateId ?? '',
            companycode,
            !!templateId && !!companycode
        )

    // ============ Product Map tab API: GetKeywordgroupTemplateProductMapping ============
    // Only fetches when the Product Map tab is active.
    // Use isLoading (not isFetching) so background refetches after save
    // do NOT flash a spinner — the table stays visible with current selections.
    const { data: productMapMappings, isLoading: isProductMapMappingsLoading } =
        useQuery<IKeywordGroupTemplateProductMapRow[]>({
            queryKey: [
                'keyword-group-template-product-mapping',
                templateId,
                companycode,
            ],
            queryFn: async () => {
                const response = await getKeywordGroupTemplateProductMapping(
                    templateId ?? '',
                    companycode
                )
                return response?.data?.response ?? []
            },
            enabled: !!templateId && !!companycode && isProductMapTabActive,
        })

    // ============ JOIN: All Products + Mappings → Table Rows ============
    // Show ALL products, pre-select dropdown for ones that have a mapping
    const productMapTableData = useMemo<IProductMapTableRow[]>(() => {
        if (productMasterList.length === 0) return []

        const mappings = productMapMappings ?? []
        // Build lookup: productid → keywordgroupid
        const mappingMap = new Map<number, string>()
        for (const m of mappings) {
            if (!m.isdeleted && m.productid) {
                mappingMap.set(Number(m.productid), m.keywordgroupid ?? '')
            }
        }

        return productMasterList
            .filter((product) => product.prodtype === 'PRODUCT')
            .map((product) => ({
                productid: product.productid,
                productname: product.productname,
                lob: product.lob,
                sublob: product.sublob,
                mappedKeywordGroupId: mappingMap.get(product.productid) ?? '',
            }))
    }, [productMasterList, productMapMappings])

    const isProductMapLoading =
        isProductMasterLoading || isProductMapMappingsLoading

    // ============ LISTING STATE ============
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    const PAGE_SIZE = 10

    const filteredListingData = useMemo(() => {
        if (!searchTerm) return proposalListingData
        const q = searchTerm.toLowerCase()
        return proposalListingData.filter((g) =>
            g.keywordgroupname?.toLowerCase().includes(q)
        )
    }, [proposalListingData, searchTerm])

    const paginatedListingData = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE
        return filteredListingData.slice(start, start + PAGE_SIZE)
    }, [filteredListingData, currentPage])

    const handleSearchChange = useCallback((value: string) => {
        setSearchTerm(value)
        setCurrentPage(1)
    }, [])

    // Row click handler for proposal listing (chevron navigation)
    const handleListingRowClick = useCallback(
        (group: KeywordGroup) => {
            navigate(
                `/config/template/proposal/PROPOSAL/${templateId}/keywords/${group.keywordgroupid}`,
                {
                    state: {
                        keywordgroupid: group.keywordgroupid,
                        keywordgroupname: group.keywordgroupname,
                        templateuid: templateId,
                        templatename: templateName,
                    },
                }
            )
        },
        [navigate, templateId, templateName]
    )

    // ============ PRODUCT MAP STATE ============
    const [productMapSearchTerm, setProductMapSearchTerm] = useState('')
    const [productMapCurrentPage, setProductMapCurrentPage] = useState(1)

    // Local state for dropdown selections (productid -> keywordgroupid)
    const [productMapSelections, setProductMapSelections] = useState<
        Record<number, string>
    >({})

    const filteredProductMapData = useMemo(() => {
        if (!productMapSearchTerm) return productMapTableData
        const q = productMapSearchTerm.toLowerCase()
        return productMapTableData.filter((row) =>
            row.productname?.toLowerCase().includes(q)
        )
    }, [productMapTableData, productMapSearchTerm])

    const PRODUCT_MAP_PAGE_SIZE = 10

    const paginatedProductMapData = useMemo(() => {
        const start = (productMapCurrentPage - 1) * PRODUCT_MAP_PAGE_SIZE
        return filteredProductMapData.slice(
            start,
            start + PRODUCT_MAP_PAGE_SIZE
        )
    }, [filteredProductMapData, productMapCurrentPage])

    const handleProductMapSearchChange = useCallback((value: string) => {
        setProductMapSearchTerm(value)
        setProductMapCurrentPage(1)
    }, [])

    // Build dropdown options from proposal listing (keyword groups)
    const proposalDropdownOptions = useMemo(
        () =>
            proposalListingData.map((g) => ({
                value: g.keywordgroupid,
                label: g.keywordgroupname,
            })),
        [proposalListingData]
    )

    const handleProposalSelect = useCallback(
        (productId: number, keywordgroupid: string) => {
            setProductMapSelections((prev) => ({
                ...prev,
                [productId]: keywordgroupid,
            }))
        },
        []
    )

    // Get the current selection for a product (local override > server data)
    const getSelectedProposal = useCallback(
        (row: IProductMapTableRow): string => {
            if (productMapSelections[row.productid] !== undefined) {
                return productMapSelections[row.productid]
            }
            return row.mappedKeywordGroupId
        },
        [productMapSelections]
    )

    // True when any local selection differs from the server-side mapping.
    // After a successful save + refetch, server data catches up to selections
    // so this automatically becomes false — no manual clearing needed.
    const hasProductMapChanges = useMemo(() => {
        const entries = Object.entries(productMapSelections)
        if (entries.length === 0) return false
        return entries.some(([productId, selectedGroupId]) => {
            const row = productMapTableData.find(
                (r) => r.productid === Number(productId)
            )
            if (!row) return true
            return row.mappedKeywordGroupId !== selectedGroupId
        })
    }, [productMapSelections, productMapTableData])

    // ============ SAVE PRODUCT MAP MUTATION ============
    const saveProductMapMutation = useMutation({
        mutationFn: async () => {
            // Build payload for ALL products (not just changed ones)
            const keygrpmodel = productMapTableData.map((row) => {
                const selectedGroupId =
                    productMapSelections[row.productid] !== undefined
                        ? productMapSelections[row.productid]
                        : row.mappedKeywordGroupId
                return {
                    productid: row.productid,
                    lob: row.lob ?? 'LIFE',
                    sublob: row.sublob,
                    prodtype: 'PRODUCT',
                    companycode,
                    fkkeywordgroupuid: selectedGroupId || null,
                }
            })

            await saveKeywordGroupTemplateProductMapping({
                fktemplateuid: templateId ?? '',
                keygrpmodel,
                addedby: user?.email ?? 'System',
                fromeffectivedate: null,
                toeffectivedate: null,
                fromversionid: 1,
                toversionid: 1,
            })
        },
        onSuccess: () => {
            toast.success(t('common.savedSuccessfully', 'Saved successfully'))
            // Refetch server data — selections are NOT cleared here.
            // Once the refetch completes, productMapTableData updates with
            // the new server values, and hasProductMapChanges auto-resolves
            // to false (selections now match server data).
            void queryClient.invalidateQueries({
                queryKey: [
                    'keyword-group-template-product-mapping',
                    templateId,
                    companycode,
                ],
            })
        },
        onError: (error: unknown) => {
            const apiMessage = (
                error as {
                    response?: { data?: { message?: string[] | string } }
                }
            )?.response?.data?.message
            const displayMessage = Array.isArray(apiMessage)
                ? apiMessage.join(', ')
                : apiMessage || t('common.saveFailed', 'Failed to save')
            toast.error(displayMessage)
        },
    })

    const handleSaveProductMap = useCallback(() => {
        saveProductMapMutation.mutate()
    }, [saveProductMapMutation])

    // ============ NAVIGATION ============
    const handleBack = useCallback(() => {
        navigate('/config/template')
    }, [navigate])

    return {
        t,
        templateName,
        // View mode
        viewMode,
        viewModeOptions: VIEW_MODE_OPTIONS,
        handleViewModeChange,
        // Setup tabs
        setupTabs,
        activeSetupTab,
        setActiveSetupTab,
        // Proposal listing (API 1: GetKeywordGroup)
        filteredListingData,
        paginatedListingData,
        isProposalListingLoading,
        searchTerm,
        handleSearchChange,
        currentPage,
        setCurrentPage,
        totalListingCount: filteredListingData.length,
        PAGE_SIZE,
        // Product master (API 2: GetAllProductConfig)
        productMasterList,
        isProductMasterLoading,
        // Workflow data (API 3: GetUIWorkflowData)
        workflowData,
        isWorkflowLoading,
        // Listing row click
        handleListingRowClick,
        // Product map (lazy — fetches on tab click)
        filteredProductMapData,
        paginatedProductMapData,
        isProductMapLoading,
        productMapSearchTerm,
        handleProductMapSearchChange,
        productMapCurrentPage,
        setProductMapCurrentPage,
        totalProductMapCount: filteredProductMapData.length,
        proposalDropdownOptions,
        handleProposalSelect,
        getSelectedProposal,
        hasProductMapChanges,
        handleSaveProductMap,
        isSavingProductMap: saveProductMapMutation.isPending,
        // Navigation
        handleBack,
    }
}
