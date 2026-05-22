/**
 * useRIProductConfig Hook
 * Manages RI Product Group Master data fetching, CRUD operations, and state management
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { useDebouncedValue } from '@/hooks'
import type { PaginatedResponse } from '@/types/reinsurance'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'

import type {
    IRIProductGroupMaster,
    IRIProductGroupMap,
    IRIProductGroupFormData,
    IProductMappingFormData,
    WizardStep,
} from '../Components/types'

const EMPTY_DATA: PaginatedResponse<IRIProductGroupMaster> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
}

// Query keys
const QUERY_KEYS = {
    riProductGroupMaster: ['ri', 'productGroupMaster'] as const,
    riProductGroupMap: ['ri', 'productGroupMap'] as const,
}

export function useRIProductConfig() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { regcode, companycode } = getSelectedConfig()

    // Pagination and search state
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [statusFilter, setStatusFilter] = useState<string>('')

    // Modal states
    const [selectedGroup, setSelectedGroup] =
        useState<IRIProductGroupMaster | null>(null)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [isViewModalOpen, setIsViewModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [isMappingModalOpen, setIsMappingModalOpen] = useState(false)

    // Form states
    const [formData, setFormData] = useState<IRIProductGroupFormData>({
        riproductgroupcode: '',
        riproductgroupname: '',
        description: '',
        status: 'ACTV',
    })
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Wizard state
    const [wizardStep, setWizardStep] = useState<WizardStep>(1)
    const [productMappings, setProductMappings] = useState<
        IProductMappingFormData[]
    >([])
    const [deletedMappingIds, setDeletedMappingIds] = useState<number[]>([])

    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

    // Fetch RI Product Group Master list
    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: [
            ...QUERY_KEYS.riProductGroupMaster,
            { page, pageSize, searchTerm: debouncedSearchTerm, statusFilter },
        ],
        queryFn: async () => {
            try {
                const response = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MASTER,
                    {
                        riproductgroupmasterid: null,
                        riproductgroupcode: null,
                        riproductgroupname: debouncedSearchTerm || null,
                        status: statusFilter || null,
                        companycode,
                        regcode,
                    }
                )

                if (response.data?.statusCode === 200) {
                    const items: IRIProductGroupMaster[] =
                        response.data.response || []

                    // For each group, get the count of mapped products
                    const groupsWithCounts = await Promise.all(
                        items.map(async (group) => {
                            try {
                                const mapResponse = await apiClient.post(
                                    API_ENDPOINTS.REINSURANCE
                                        .GET_RI_PRODUCT_GROUP_MAP,
                                    {
                                        riproductgroupcode:
                                            group.riproductgroupcode,
                                        companycode,
                                        regcode,
                                    }
                                )
                                const mappings =
                                    mapResponse.data?.response || []
                                return {
                                    ...group,
                                    productMappedCount: mappings.length,
                                }
                            } catch {
                                return { ...group, productMappedCount: 0 }
                            }
                        })
                    )

                    // Client-side pagination
                    const startIndex = (page - 1) * pageSize
                    const paginatedData = groupsWithCounts.slice(
                        startIndex,
                        startIndex + pageSize
                    )

                    return {
                        data: paginatedData,
                        total: groupsWithCounts.length,
                        page,
                        pageSize,
                        totalPages: Math.ceil(
                            groupsWithCounts.length / pageSize
                        ),
                    }
                }
                return EMPTY_DATA
            } catch (error) {
                console.error('Failed to fetch RI Product Group Master:', error)
                return EMPTY_DATA
            }
        },
        staleTime: 30 * 1000, // 30 seconds
    })

    // Fetch product mappings for a specific group
    const fetchProductMappings = useCallback(
        async (riproductgroupcode: string): Promise<IRIProductGroupMap[]> => {
            try {
                const response = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MAP,
                    {
                        riproductgroupcode,
                        companycode,
                        regcode,
                    }
                )
                if (response.data?.statusCode === 200) {
                    return response.data.response || []
                }
                return []
            } catch (error) {
                console.error('Failed to fetch product mappings:', error)
                return []
            }
        },
        [companycode, regcode]
    )

    // Invalidate queries - invalidate all related queries to ensure fresh data
    const invalidate = useCallback(() => {
        // Invalidate main product group master list
        queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.riProductGroupMaster,
        })
        // Invalidate product group mappings batch query
        queryClient.invalidateQueries({
            queryKey: ['ri', 'product-group-maps-batch'],
        })
        // Invalidate cession counts batch query
        queryClient.invalidateQueries({
            queryKey: ['ri', 'cession-counts-batch'],
        })
    }, [queryClient])

    // Modal handlers
    const handleAdd = () => {
        setSelectedGroup(null)
        setFormData({
            riproductgroupcode: '',
            riproductgroupname: '',
            description: '',
            status: 'ACTV',
        })
        setFormErrors({})
        setWizardStep(1)
        setProductMappings([])
        setDeletedMappingIds([])
        setIsEditModalOpen(true)
    }

    const handleEdit = (item: IRIProductGroupMaster) => {
        setSelectedGroup(item)
        setFormData({
            id: item.riproductgroupmasterid,
            riproductgroupcode: item.riproductgroupcode,
            riproductgroupname: item.riproductgroupname,
            description: item.description || '',
            status: item.status || 'active',
        })
        setFormErrors({})
        setWizardStep(1)
        setProductMappings([])
        setDeletedMappingIds([])
        setIsEditModalOpen(true)
    }

    const handleView = (item: IRIProductGroupMaster) => {
        setSelectedGroup(item)
        setIsViewModalOpen(true)
    }

    const handleDeleteClick = (item: IRIProductGroupMaster) => {
        setSelectedGroup(item)
        setIsDeleteModalOpen(true)
    }

    const handleMappingClick = async (item: IRIProductGroupMaster) => {
        setSelectedGroup(item)
        setFormData({
            id: item.riproductgroupmasterid,
            riproductgroupcode: item.riproductgroupcode,
            riproductgroupname: item.riproductgroupname,
            description: item.description || '',
            status: item.status || 'active',
        })

        // Load existing mappings
        const mappings = await fetchProductMappings(item.riproductgroupcode)
        const formattedMappings: IProductMappingFormData[] = mappings.map(
            (m) => ({
                id: m.riproductgroupid,
                productid: m.productid,
                productname: m.productname || `Product ${m.productid}`,
                fromeffectivedate: m.fromeffectivedate?.split('T')[0] || '',
                toeffectivedate: m.toeffectivedate?.split('T')[0] || '',
                fromuwdate: m.fromuwdate?.split('T')[0] || '',
                touwdate: m.touwdate?.split('T')[0] || '',
                isNew: false,
                isEditing: false,
            })
        )

        setProductMappings(formattedMappings)
        setDeletedMappingIds([])
        setWizardStep(2)
        setIsEditModalOpen(true)
    }

    const handleUpdateField = <K extends keyof IRIProductGroupFormData>(
        field: K,
        value: IRIProductGroupFormData[K]
    ) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
        if (formErrors[field]) {
            setFormErrors((prev) => {
                const newErrors = { ...prev }
                delete newErrors[field]
                return newErrors
            })
        }
    }

    // Validation
    const validateForm = (): boolean => {
        const errors: Record<string, string> = {}
        if (!formData.riproductgroupcode.trim()) {
            errors.riproductgroupcode = t('common.required', 'Required')
        }
        if (!formData.riproductgroupname.trim()) {
            errors.riproductgroupname = t('common.required', 'Required')
        }
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    // Save group master only (without mapping)
    const handleSaveWithoutMapping = async () => {
        if (!validateForm()) return false
        setIsSaving(true)
        try {
            const payload = {
                id: selectedGroup?.riproductgroupmasterid || 0,
                riproductgroupcode: formData.riproductgroupcode.trim(),
                riproductgroupname: formData.riproductgroupname.trim(),
                description: formData.description?.trim() || null,
                status: 'ACTV',
                metadata: null,
                regcode,
                companycode,
            }

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_RI_PRODUCT_GROUP_MASTER,
                payload
            )

            if (response.data?.statusCode === 200) {
                setIsEditModalOpen(false)
                invalidate()
                return true
            } else {
                const errorMsg =
                    response.data?.message?.[0]?.value || 'Failed to save'
                setFormErrors({ general: errorMsg })
                return false
            }
        } catch (error) {
            console.error('Failed to save group:', error)
            setFormErrors({ general: t('common.error.save', 'Failed to save') })
            return false
        } finally {
            setIsSaving(false)
        }
    }

    // Validate product mapping date fields
    const validateProductMappingDates = (): boolean => {
        for (const mapping of productMappings) {
            if (
                !mapping.fromeffectivedate ||
                !mapping.toeffectivedate ||
                !mapping.fromuwdate ||
                !mapping.touwdate
            ) {
                setFormErrors({
                    general: t(
                        'reinsurance.riProductConfig.allDatesRequired',
                        'All date fields are required for each product mapping'
                    ),
                })
                return false
            }
        }
        return true
    }

    // Save product mappings
    const handleSaveProductMappings = async () => {
        if (productMappings.length === 0 && deletedMappingIds.length === 0) {
            setIsMappingModalOpen(false)
            return true
        }

        // Validate all date fields are filled
        if (!validateProductMappingDates()) {
            return false
        }

        setIsSaving(true)
        try {
            // Delete removed mappings first
            for (const mappingId of deletedMappingIds) {
                await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.DELETE_RI_PRODUCT_GROUP_MAP,
                    {
                        riproductgroupid: mappingId,
                        companycode,
                    }
                )
            }

            // Save/update mappings using bulk API
            if (productMappings.length > 0) {
                const bulkPayload = {
                    riproductgroupcode: formData.riproductgroupcode,
                    regcode,
                    companycode,
                    products: productMappings.map((m) => ({
                        id: m.isNew ? 0 : m.id,
                        productid: m.productid,
                        fromeffectivedate: m.fromeffectivedate || null,
                        toeffectivedate: m.toeffectivedate || null,
                        fromuwdate: m.fromuwdate || null,
                        touwdate: m.touwdate || null,
                        metadata: null,
                    })),
                }

                const response = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.SAVE_RI_PRODUCT_GROUP_MAP_BULK,
                    bulkPayload
                )

                if (response.data?.statusCode !== 200) {
                    const errorMsg =
                        response.data?.message?.[0]?.value ||
                        'Failed to save mappings'
                    setFormErrors({ general: errorMsg })
                    return false
                }
            }

            setIsMappingModalOpen(false)
            setIsEditModalOpen(false)
            invalidate()
            return true
        } catch (error) {
            console.error('Failed to save product mappings:', error)
            setFormErrors({
                general: t('common.error.save', 'Failed to save mappings'),
            })
            return false
        } finally {
            setIsSaving(false)
        }
    }

    // Move to next step (product mapping)
    const handleNextStep = async () => {
        if (!validateForm()) return

        // If creating new, save the master first
        if (!selectedGroup) {
            setIsSaving(true)
            try {
                const payload = {
                    id: 0,
                    riproductgroupcode: formData.riproductgroupcode.trim(),
                    riproductgroupname: formData.riproductgroupname.trim(),
                    description: formData.description?.trim() || null,
                    status: 'ACTV',
                    metadata: null,
                    regcode,
                    companycode,
                }

                const response = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.SAVE_RI_PRODUCT_GROUP_MASTER,
                    payload
                )

                if (response.data?.statusCode === 200) {
                    const savedGroup = response.data.response
                    setSelectedGroup(savedGroup)
                    setFormData((prev) => ({
                        ...prev,
                        id: savedGroup.riproductgroupmasterid,
                    }))
                    setWizardStep(2)
                } else {
                    const errorMsg =
                        response.data?.message?.[0]?.value || 'Failed to save'
                    setFormErrors({ general: errorMsg })
                }
            } catch (error) {
                console.error('Failed to save group:', error)
                setFormErrors({
                    general: t('common.error.save', 'Failed to save'),
                })
            } finally {
                setIsSaving(false)
            }
        } else {
            // If editing existing, fetch existing mappings then move to next step
            setIsSaving(true)
            try {
                const mappings = await fetchProductMappings(
                    selectedGroup.riproductgroupcode
                )
                const formattedMappings: IProductMappingFormData[] =
                    mappings.map((m) => ({
                        id: m.riproductgroupid,
                        productid: m.productid,
                        productname: m.productname || `Product ${m.productid}`,
                        fromeffectivedate:
                            m.fromeffectivedate?.split('T')[0] || '',
                        toeffectivedate: m.toeffectivedate?.split('T')[0] || '',
                        fromuwdate: m.fromuwdate?.split('T')[0] || '',
                        touwdate: m.touwdate?.split('T')[0] || '',
                        isNew: false,
                        isEditing: false,
                    }))
                setProductMappings(formattedMappings)
                setDeletedMappingIds([])
            } finally {
                setIsSaving(false)
            }
            setWizardStep(2)
        }
    }

    // Delete group
    const handleDeleteConfirm = async () => {
        if (!selectedGroup) return
        setIsSaving(true)
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.DELETE_RI_PRODUCT_GROUP_MASTER,
                {
                    riproductgroupmasterid:
                        selectedGroup.riproductgroupmasterid,
                    companycode,
                }
            )

            if (response.data?.statusCode === 200) {
                setIsDeleteModalOpen(false)
                invalidate()
            } else {
                console.error('Failed to delete group:', response.data?.message)
            }
        } catch (error) {
            console.error('Failed to delete group:', error)
        } finally {
            setIsSaving(false)
        }
    }

    // Product mapping handlers
    const handleAddProductMapping = (product: {
        productid: number
        productname: string
    }) => {
        // Check if already exists
        const exists = productMappings.some(
            (m) => m.productid === product.productid
        )
        if (exists) return

        const newMapping: IProductMappingFormData = {
            id: 0,
            productid: product.productid,
            productname: product.productname,
            fromeffectivedate: '',
            toeffectivedate: '',
            fromuwdate: '',
            touwdate: '',
            isNew: true,
            isEditing: true,
        }
        setProductMappings((prev) => [...prev, newMapping])
    }

    const handleUpdateProductMapping = (
        index: number,
        updates: Partial<IProductMappingFormData>
    ) => {
        setProductMappings((prev) => {
            const newMappings = [...prev]
            newMappings[index] = { ...newMappings[index], ...updates }
            return newMappings
        })
    }

    const handleDeleteProductMapping = (index: number) => {
        const mapping = productMappings[index]
        if (!mapping.isNew && mapping.id) {
            setDeletedMappingIds((prev) => [...prev, mapping.id])
        }
        setProductMappings((prev) => prev.filter((_, i) => i !== index))
    }

    const handleEditProductMapping = (index: number) => {
        setProductMappings((prev) => {
            const newMappings = [...prev]
            newMappings[index] = { ...newMappings[index], isEditing: true }
            return newMappings
        })
    }

    const handleSaveProductMappingRow = (index: number) => {
        const mapping = productMappings[index]
        // Validate all date fields are filled for this row
        if (
            !mapping.fromeffectivedate ||
            !mapping.toeffectivedate ||
            !mapping.fromuwdate ||
            !mapping.touwdate
        ) {
            setFormErrors({
                general: t(
                    'reinsurance.riProductConfig.allDatesRequired',
                    'All date fields are required for each product mapping'
                ),
            })
            return
        }
        // Clear any previous errors
        setFormErrors({})
        setProductMappings((prev) => {
            const newMappings = [...prev]
            newMappings[index] = { ...newMappings[index], isEditing: false }
            return newMappings
        })
    }

    return {
        // Data
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        statusFilter,
        setStatusFilter,

        // Selected item
        selectedGroup,

        // Modal states
        isEditModalOpen,
        setIsEditModalOpen,
        isViewModalOpen,
        setIsViewModalOpen,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        isMappingModalOpen,
        setIsMappingModalOpen,

        // Form states
        formData,
        formErrors,
        isSaving,

        // Wizard
        wizardStep,
        setWizardStep,
        productMappings,
        setProductMappings,

        // Handlers
        handleAdd,
        handleEdit,
        handleView,
        handleDeleteClick,
        handleMappingClick,
        handleUpdateField,
        handleSaveWithoutMapping,
        handleNextStep,
        handleSaveProductMappings,
        handleDeleteConfirm,

        // Product mapping handlers
        handleAddProductMapping,
        handleUpdateProductMapping,
        handleDeleteProductMapping,
        handleEditProductMapping,
        handleSaveProductMappingRow,

        // Utils
        loadData: invalidate,
        fetchProductMappings,
    }
}
