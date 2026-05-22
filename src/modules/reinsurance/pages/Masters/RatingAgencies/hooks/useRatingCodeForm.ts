import { ratingMasterService } from '@/services/reinsurance'
import type { RatingMasterItem } from '@/services/reinsurance/mockService'
import { useCallback, useState } from 'react'
import { type RatingCodeFormData, initialRatingCodeForm } from '../types'

// Re-export for convenience
export type { RatingCodeFormData } from '../types'
export { initialRatingCodeForm } from '../types'

interface UseRatingCodeFormOptions {
    onSuccess?: () => void
}

/**
 * Hook for managing Rating Code form state and CRUD operations
 */
export const useRatingCodeForm = (options?: UseRatingCodeFormOptions) => {
    const { onSuccess } = options || {}

    // Modal state
    const [showModal, setShowModal] = useState(false)
    const [editingRating, setEditingRating] = useState<RatingMasterItem | null>(
        null
    )
    const [formData, setFormData] = useState<RatingCodeFormData>(
        initialRatingCodeForm
    )
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Current agency context
    const [agencyCode, setAgencyCode] = useState<string>('')
    const [agencyName, setAgencyName] = useState<string>('')

    // Open modal for add/edit
    const openModal = useCallback(
        (rating?: RatingMasterItem, currentRatingsCount = 0) => {
            if (rating) {
                setEditingRating(rating)
                setFormData({
                    id: rating.id,
                    ratingCode: rating.ratingCode,
                    ratingDescription: rating.ratingDescription,
                    ratingRank: rating.ratingRank,
                    ratingCategory: rating.ratingCategory || '',
                    isCbrEligible: rating.isCbrEligible,
                })
            } else {
                setEditingRating(null)
                setFormData({
                    ...initialRatingCodeForm,
                    ratingRank: currentRatingsCount + 1,
                })
            }
            setFormErrors({})
            setShowModal(true)
        },
        []
    )

    // Close modal
    const closeModal = useCallback(() => {
        setShowModal(false)
        setEditingRating(null)
        setFormData(initialRatingCodeForm)
        setFormErrors({})
    }, [])

    // Set agency context
    const setAgencyContext = useCallback((code: string, name: string) => {
        setAgencyCode(code)
        setAgencyName(name)
    }, [])

    // Update form field
    const updateField = useCallback(
        <K extends keyof RatingCodeFormData>(
            field: K,
            value: RatingCodeFormData[K]
        ) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setFormErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        },
        []
    )

    // Validate form
    const validateForm = useCallback((): boolean => {
        const errors: Record<string, string> = {}
        if (!formData.ratingCode.trim()) {
            errors.ratingCode = 'Rating code is required'
        }
        if (!formData.ratingDescription.trim()) {
            errors.ratingDescription = 'Description is required'
        }
        if (formData.ratingRank < 1) {
            errors.ratingRank = 'Rank must be at least 1'
        }
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [formData])

    // Save rating code
    const handleSave = useCallback(async () => {
        if (!validateForm() || !agencyCode) return

        setIsSaving(true)
        try {
            const ratingData = {
                agencyCode,
                agencyName,
                ratingCode: formData.ratingCode.toUpperCase(),
                ratingDescription: formData.ratingDescription,
                ratingRank: formData.ratingRank,
                ratingCategory: formData.ratingCategory || undefined,
                isCbrEligible: formData.isCbrEligible,
            }

            if (editingRating) {
                await ratingMasterService.update(editingRating.id, ratingData)
            } else {
                await ratingMasterService.create(ratingData)
            }

            closeModal()
            onSuccess?.()
        } catch (error) {
            console.error('Failed to save rating:', error)
            alert('Failed to save rating. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }, [
        validateForm,
        agencyCode,
        agencyName,
        formData,
        editingRating,
        closeModal,
        onSuccess,
    ])

    // Delete rating code
    const handleDelete = useCallback(
        async (rating: RatingMasterItem) => {
            if (
                confirm(
                    `Are you sure you want to delete rating "${rating.ratingCode} - ${rating.ratingDescription}"?`
                )
            ) {
                try {
                    await ratingMasterService.delete(rating.id)
                    onSuccess?.()
                } catch (error) {
                    console.error('Failed to delete rating:', error)
                    alert('Failed to delete rating. Please try again.')
                }
            }
        },
        [onSuccess]
    )

    return {
        // Modal state
        showModal,
        editingRating,
        formData,
        formErrors,
        isSaving,
        agencyName,

        // Actions
        openModal,
        closeModal,
        updateField,
        handleSave,
        handleDelete,
        setAgencyContext,
    }
}
