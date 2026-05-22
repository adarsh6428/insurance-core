import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import type { PaginatedResponse, Period } from '@/types/reinsurance'
import { periodService } from '@/services/reinsurance'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import {
    EMPTY_PERIOD_FORM,
    type PeriodFormData,
    type PeriodTypeCode,
} from '../types'

export function usePeriods() {
    const { t } = useLanguage()

    // List state
    const [data, setData] = useState<PaginatedResponse<Period>>({
        data: [],
        total: 0,
        page: 1,
        pageSize: 25,
        totalPages: 0,
    })
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [periodTypeFilter, setPeriodTypeFilter] = useState<
        PeriodTypeCode | ''
    >('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)

    // View modal state
    const [viewModalOpen, setViewModalOpen] = useState(false)
    const [selectedPeriod, setSelectedPeriod] = useState<Period | null>(null)

    // Edit modal state
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [editingPeriod, setEditingPeriod] = useState<Period | null>(null)
    const [formData, setFormData] = useState<PeriodFormData>(EMPTY_PERIOD_FORM)
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Delete modal state
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [deletingPeriod, setDeletingPeriod] = useState<Period | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const loadData = useCallback(async () => {
        setIsLoading(true)
        try {
            const result = await periodService.list({
                page,
                pageSize,
                searchTerm,
                periodTypeCode: periodTypeFilter || undefined,
            })
            setData(result)
        } catch (error) {
            logger.error('Failed to load periods:', error)
            toast.error(
                t(
                    'reinsurance.pages.periods.failedToLoad',
                    'Failed to load periods'
                )
            )
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize, searchTerm, periodTypeFilter, t])

    useEffect(() => {
        loadData()
    }, [loadData])

    // View modal handlers
    const openViewModal = (period: Period) => {
        setSelectedPeriod(period)
        setViewModalOpen(true)
    }

    const closeViewModal = () => {
        setViewModalOpen(false)
        setSelectedPeriod(null)
    }

    const switchToEditMode = () => {
        if (selectedPeriod) {
            closeViewModal()
            openEditModal(selectedPeriod)
        }
    }

    // Edit modal handlers
    const openEditModal = (period?: Period) => {
        if (period) {
            setEditingPeriod(period)
            setFormData({
                periodTypeCode:
                    (period.periodTypeCode as PeriodTypeCode) ||
                    'accountingyear',
                periodCode: period.periodCode,
                periodName: period.periodName,
                startDate: period.startDate
                    ? period.startDate.split('T')[0]
                    : '',
                endDate: period.endDate ? period.endDate.split('T')[0] : '',
                parentPeriodId: period.parentPeriodId || null,
                countryCode: period.countryCode || '',
                isActive: period.isActive,
            })
        } else {
            setEditingPeriod(null)
            setFormData(EMPTY_PERIOD_FORM)
        }
        setFormErrors({})
        setEditModalOpen(true)
    }

    const closeEditModal = () => {
        setEditModalOpen(false)
        setEditingPeriod(null)
        setFormData(EMPTY_PERIOD_FORM)
        setFormErrors({})
    }

    // Delete modal handlers
    const openDeleteModal = (period: Period) => {
        setDeletingPeriod(period)
        setDeleteModalOpen(true)
    }

    const closeDeleteModal = () => {
        setDeleteModalOpen(false)
        setDeletingPeriod(null)
    }

    const updateFormField = <K extends keyof PeriodFormData>(
        field: K,
        value: PeriodFormData[K]
    ) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
        if (formErrors[field as string]) {
            setFormErrors((prev) => {
                const next = { ...prev }
                delete next[field as string]
                return next
            })
        }
    }

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {}
        if (!formData.periodTypeCode)
            errors.periodTypeCode = 'Period type is required'
        if (!formData.periodCode.trim())
            errors.periodCode = 'Period code is required'
        if (!formData.periodName.trim())
            errors.periodName = 'Period name is required'
        if (!formData.startDate) errors.startDate = 'Start date is required'
        if (!formData.endDate) errors.endDate = 'End date is required'
        if (
            formData.startDate &&
            formData.endDate &&
            new Date(formData.endDate) <= new Date(formData.startDate)
        ) {
            errors.endDate = 'End date must be after start date'
        }
        if (!formData.countryCode) errors.countryCode = 'Country is required'
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    const handleSave = async () => {
        if (!validateForm()) return
        setIsSaving(true)
        try {
            const periodLevel =
                formData.periodTypeCode === 'accountingperiod'
                    ? 'quarter'
                    : 'year'
            const payload = {
                periodCode: formData.periodCode,
                periodName: formData.periodName,
                periodTypeCode: formData.periodTypeCode,
                startDate: formData.startDate,
                endDate: formData.endDate,
                periodLevel,
                parentPeriodId: formData.parentPeriodId || undefined,
                countryCode: formData.countryCode,
                isActive: true,
            }
            if (editingPeriod) {
                await periodService.update(editingPeriod.id, payload)
                toast.success(
                    t(
                        'reinsurance.pages.periods.periodUpdated',
                        'Period updated successfully'
                    )
                )
            } else {
                await periodService.create(payload as Omit<Period, 'id'>)
                toast.success(
                    t(
                        'reinsurance.pages.periods.periodCreated',
                        'Period created successfully'
                    )
                )
            }
            closeEditModal()
            loadData()
        } catch (error) {
            logger.error('Failed to save period:', error)
            toast.error(
                error instanceof Error
                    ? error.message
                    : t(
                          'reinsurance.pages.periods.failedToSave',
                          'Failed to save period'
                      )
            )
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async () => {
        if (!deletingPeriod) return
        setIsDeleting(true)
        try {
            await periodService.delete(deletingPeriod.id)
            toast.success(
                t(
                    'reinsurance.pages.periods.periodDeleted',
                    'Period deleted successfully'
                )
            )
            closeDeleteModal()
            loadData()
        } catch (error) {
            logger.error('Failed to delete period:', error)
            toast.error(
                error instanceof Error
                    ? error.message
                    : t(
                          'reinsurance.pages.periods.failedToDelete',
                          'Failed to delete period'
                      )
            )
        } finally {
            setIsDeleting(false)
        }
    }

    return {
        // List state
        data,
        page,
        setPage,
        pageSize,
        setPageSize,
        isLoading,
        searchTerm,
        setSearchTerm,
        periodTypeFilter,
        setPeriodTypeFilter,
        loadData,

        // View modal
        viewModalOpen,
        selectedPeriod,
        openViewModal,
        closeViewModal,
        switchToEditMode,

        // Edit modal
        editModalOpen,
        editingPeriod,
        formData,
        formErrors,
        isSaving,
        openEditModal,
        closeEditModal,
        updateFormField,
        handleSave,

        // Delete modal
        deleteModalOpen,
        deletingPeriod,
        isDeleting,
        openDeleteModal,
        closeDeleteModal,
        handleDelete,
    }
}
