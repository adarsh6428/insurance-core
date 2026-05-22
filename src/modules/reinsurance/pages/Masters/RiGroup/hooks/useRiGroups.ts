import { useDebouncedValue } from '@/hooks'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { riGroupService } from '@/services/reinsurance'
import { getUniqueLobs } from '@/services/lobService'
import type { PaginatedResponse, RIGroup } from '@/types/reinsurance'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import type { RiGroupFormData } from '../Components'

const INITIAL_FORM_DATA: RiGroupFormData = {
    id: undefined,
    groupType: 'PROP',
    code: '',
    name: '',
    lob: '',
    isActive: true,
    description: '',
    effectiveFrom: '',
    effectiveTo: '',
}

const EMPTY_DATA: PaginatedResponse<RIGroup> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
}

export function useRiGroups() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [typeFilter, setTypeFilter] = useState<string>('')
    const [lobFilter, setLobFilter] = useState<string>('')
    const [statusFilter, setStatusFilter] = useState<string>('')

    // LOB list for filter options
    const { data: lobSubLobData = [], isLoading: isLoadingLob } =
        useLobSubLobMaster()
    const lobList = getUniqueLobs(lobSubLobData)

    // Modal States
    const [selectedGroup, setSelectedGroup] = useState<RIGroup | null>(null)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [isViewModalOpen, setIsViewModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [formData, setFormData] = useState<RiGroupFormData>(INITIAL_FORM_DATA)
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

    // List query with client-side filters via select
    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.riGroups.list({
            page,
            pageSize,
            searchTerm: debouncedSearchTerm,
        }),
        queryFn: () =>
            riGroupService.list({
                page,
                pageSize,
                searchTerm: debouncedSearchTerm,
            }),
        select: (result) => {
            if (!typeFilter && !lobFilter && !statusFilter) return result
            let filteredData = result.data
            if (typeFilter) {
                filteredData = filteredData.filter(
                    (p) => p.groupType === typeFilter
                )
            }
            if (lobFilter) {
                filteredData = filteredData.filter(
                    (p) => p.lobCode === lobFilter || p.lob === lobFilter
                )
            }
            if (statusFilter) {
                const isActiveFilter = statusFilter === 'active'
                filteredData = filteredData.filter(
                    (p) => p.isActive === isActiveFilter
                )
            }
            return { ...result, data: filteredData, total: filteredData.length }
        },
        ...CACHE_TIMES.STATIC,
    })

    const invalidate = useCallback(
        () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.riGroups.all,
            }),
        [queryClient]
    )

    // Form field update handler
    const handleUpdateField = useCallback(
        <K extends keyof RiGroupFormData>(
            field: K,
            value: RiGroupFormData[K]
        ) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            // Clear error when field is updated
            if (formErrors[field]) {
                setFormErrors((prev) => {
                    const newErrors = { ...prev }
                    delete newErrors[field]
                    return newErrors
                })
            }
        },
        [formErrors]
    )

    // Modal Handlers
    const handleAdd = useCallback(() => {
        setSelectedGroup(null)
        setFormData(INITIAL_FORM_DATA)
        setFormErrors({})
        setIsEditModalOpen(true)
    }, [])

    const handleEdit = useCallback((item: RIGroup) => {
        setSelectedGroup(item)
        setFormData({
            id: item.id,
            groupType: item.groupType,
            code: item.groupCode,
            name: item.groupName,
            lob: item.lobCode || item.lob || '',
            isActive: item.isActive,
            description: item.description || '',
            effectiveFrom: item.effectiveFrom?.split('T')[0] || '',
            effectiveTo: item.effectiveTo?.split('T')[0] || '',
        })
        setFormErrors({})
        setIsEditModalOpen(true)
    }, [])

    const handleView = useCallback((item: RIGroup) => {
        setSelectedGroup(item)
        setIsViewModalOpen(true)
    }, [])

    const handleDeleteClick = useCallback((item: RIGroup) => {
        setSelectedGroup(item)
        setIsDeleteModalOpen(true)
    }, [])

    // Validate form
    const validateForm = useCallback(() => {
        const errors: Record<string, string> = {}
        if (!formData.code.trim())
            errors.code = t('common.required', 'Required')
        if (!formData.name.trim())
            errors.name = t('common.required', 'Required')
        if (!formData.lob.trim()) errors.lob = t('common.required', 'Required')
        if (!formData.effectiveFrom)
            errors.effectiveFrom = t('common.required', 'Required')
        if (!formData.effectiveTo)
            errors.effectiveTo = t('common.required', 'Required')
        if (
            formData.effectiveFrom &&
            formData.effectiveTo &&
            formData.effectiveTo <= formData.effectiveFrom
        ) {
            errors.effectiveTo = t(
                'reinsurance.validation.dateRange',
                'End date must be after start date'
            )
        }
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [formData, t])

    // Save handler
    const handleSave = useCallback(async () => {
        if (!validateForm()) return
        setIsSaving(true)
        try {
            const result = await riGroupService.save({
                riprogramgroupid: selectedGroup?.id
                    ? parseInt(selectedGroup.id, 10)
                    : 0,
                riprogramgroupcode: formData.code,
                riprogramgroupname: formData.name,
                riprogramgrouptype: formData.groupType,
                description: formData.description || undefined,
                lob: formData.lob,
                fromeffectivedate: formData.effectiveFrom,
                toeffectivedate: formData.effectiveTo,
            })

            if (result.success) {
                setIsEditModalOpen(false)
                invalidate()
            } else {
                // Show validation errors from API
                const apiErrors: Record<string, string> = {}
                result.errors?.forEach((err) => {
                    // Map API error messages to form fields
                    if (err.toLowerCase().includes('group name'))
                        apiErrors.name = err
                    else if (err.toLowerCase().includes('group code'))
                        apiErrors.code = err
                    else if (err.toLowerCase().includes('lob'))
                        apiErrors.lob = err
                    else if (err.toLowerCase().includes('date'))
                        apiErrors.effectiveTo = err
                    else apiErrors.general = err
                })
                setFormErrors(apiErrors)
            }
        } catch (error) {
            console.error('Failed to save group:', error)
            setFormErrors({
                general: t('common.error.save', 'Failed to save'),
            })
        } finally {
            setIsSaving(false)
        }
    }, [validateForm, selectedGroup, formData, invalidate, t])

    // Delete handler
    const handleDeleteConfirm = useCallback(async () => {
        if (!selectedGroup) return
        setIsSaving(true)
        try {
            const result = await riGroupService.delete(selectedGroup.id)
            if (result.success) {
                setIsDeleteModalOpen(false)
                invalidate()
            } else {
                console.error('Failed to delete group:', result.errors)
            }
        } catch (error) {
            console.error('Failed to delete group:', error)
        } finally {
            setIsSaving(false)
        }
    }, [selectedGroup, invalidate])

    return {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        typeFilter,
        setTypeFilter,
        lobFilter,
        setLobFilter,
        statusFilter,
        setStatusFilter,
        lobList,
        isLoadingLob,
        selectedGroup,
        isEditModalOpen,
        setIsEditModalOpen,
        isViewModalOpen,
        setIsViewModalOpen,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        formData,
        formErrors,
        isSaving,
        handleAdd,
        handleEdit,
        handleView,
        handleDeleteClick,
        handleUpdateField,
        handleSave,
        handleDeleteConfirm,
        loadData: refetch,
    }
}
