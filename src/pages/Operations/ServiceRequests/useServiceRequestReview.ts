/**
 * useServiceRequestReview - Hook for Review/Edit logic in ServiceRequestDetailView
 * Manages visibility, save/cancel actions for editing inputstring data via modal
 */
import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { useUIStore } from '@/store/uiStore'
import {
    updateServiceRequestInputString,
    type ServiceRequestItem,
} from '@modules/banking/services/serviceRequestService'

interface UseServiceRequestReviewOptions {
    serviceRequest: ServiceRequestItem | null | undefined
    canTakeAction: boolean
}

interface UseServiceRequestReviewReturn {
    /** Whether the edit action should be available */
    isEditAvailable: boolean
    /** Whether the edit modal is open */
    isEditModalOpen: boolean
    /** Open the edit modal */
    openEditModal: () => void
    /** Close the edit modal */
    closeEditModal: () => void
    /** Whether a save operation is in progress */
    isSaving: boolean
    /** Save updated data back to the service request */
    handleSaveReview: (updatedData: Record<string, unknown>) => Promise<void>
}

export function useServiceRequestReview({
    serviceRequest,
    canTakeAction,
}: UseServiceRequestReviewOptions): UseServiceRequestReviewReturn {
    const { showToast } = useUIStore()
    const queryClient = useQueryClient()
    const { t } = useTranslation()
    const [isSaving, setIsSaving] = useState(false)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)

    const isEditAvailable = canTakeAction && !!serviceRequest

    const openEditModal = useCallback(() => {
        setIsEditModalOpen(true)
    }, [])

    const closeEditModal = useCallback(() => {
        setIsEditModalOpen(false)
    }, [])

    const handleSaveReview = useCallback(
        async (updatedData: Record<string, unknown>) => {
            if (!serviceRequest?.serviceid) return

            setIsSaving(true)
            try {
                await updateServiceRequestInputString({
                    serviceid: serviceRequest.serviceid,
                    request: updatedData,
                })

                showToast(
                    t(
                        'serviceRequest.reviewSaved',
                        'Review changes saved successfully'
                    ),
                    'success'
                )

                setIsEditModalOpen(false)
                await queryClient.invalidateQueries({
                    queryKey: ['serviceRequest'],
                })
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : t(
                              'serviceRequest.reviewSaveFailed',
                              'Failed to save review changes'
                          )
                showToast(message, 'error')
            } finally {
                setIsSaving(false)
            }
        },
        [serviceRequest?.serviceid, showToast, queryClient, t]
    )

    return {
        isEditAvailable,
        isEditModalOpen,
        openEditModal,
        closeEditModal,
        isSaving,
        handleSaveReview,
    }
}
