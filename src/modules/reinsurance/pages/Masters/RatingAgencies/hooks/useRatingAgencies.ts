import { useEffect } from 'react'
import { useRatingAgencyForm } from './useRatingAgencyForm'
import { useRatingAgencyList } from './useRatingAgencyList'
import { useRatingCodeForm } from './useRatingCodeForm'

// Re-export types for convenience
export type {
    AgencyFormData,
    RatingCodeFormData,
    RatingFormData,
} from '../types'

/**
 * Composition hook that combines list, agency form, and rating code form hooks
 * Provides a unified interface for the Rating Agencies page
 */
export const useRatingAgencies = () => {
    // List and expanded row management
    const list = useRatingAgencyList()

    // Agency form (add/edit modal)
    const agencyForm = useRatingAgencyForm({
        onSuccess: list.loadData,
        onDeleteSuccess: (agency) => {
            // If deleted agency was expanded, collapse it
            if (list.expandedAgency === agency.authorityCode) {
                list.collapseExpanded()
            }
        },
    })

    // Rating code form (nested modal)
    const ratingCodeForm = useRatingCodeForm({
        onSuccess: () => {
            if (list.expandedAgency) {
                list.loadAgencyRatings(list.expandedAgency)
            }
        },
    })

    // Sync agency context when expanded agency changes
    useEffect(() => {
        if (list.expandedAgency && list.expandedAgencyName) {
            ratingCodeForm.setAgencyContext(
                list.expandedAgency,
                list.expandedAgencyName
            )
        }
    }, [
        list.expandedAgency,
        list.expandedAgencyName,
        ratingCodeForm.setAgencyContext,
    ])

    return {
        // List state
        data: list.data,
        page: list.page,
        setPage: list.setPage,
        pageSize: list.pageSize,
        setPageSize: list.setPageSize,
        isLoading: list.isLoading,
        searchTerm: list.searchTerm,
        setSearchTerm: list.setSearchTerm,
        totalPages: list.totalPages,
        loadData: list.loadData,

        // Expanded row state
        expandedAgency: list.expandedAgency,
        expandedAgencyName: list.expandedAgencyName,
        agencyRatings: list.agencyRatings,
        isLoadingRatings: list.isLoadingRatings,
        toggleExpand: list.toggleExpand,

        // Agency modal state (for rating agencies CRUD)
        showAgencyModal: agencyForm.showModal,
        editingAgency: agencyForm.editingAgency,
        agencyForm: agencyForm.formData,
        agencyFormErrors: agencyForm.formErrors,
        isSavingAgency: agencyForm.isSaving,
        openAgencyModal: agencyForm.openModal,
        closeAgencyModal: agencyForm.closeModal,
        updateAgencyForm: agencyForm.updateField,
        handleSaveAgency: agencyForm.handleSave,
        handleDeleteAgency: agencyForm.handleDelete,

        // Rating code modal state (for individual rating codes)
        showRatingModal: ratingCodeForm.showModal,
        editingRating: ratingCodeForm.editingRating,
        ratingForm: ratingCodeForm.formData,
        ratingFormErrors: ratingCodeForm.formErrors,
        isSavingRating: ratingCodeForm.isSaving,
        openRatingModal: (
            rating?: Parameters<typeof ratingCodeForm.openModal>[0]
        ) => ratingCodeForm.openModal(rating, list.agencyRatings.length),
        closeRatingModal: ratingCodeForm.closeModal,
        updateRatingForm: ratingCodeForm.updateField,
        handleSaveRating: ratingCodeForm.handleSave,
        handleDeleteRating: ratingCodeForm.handleDelete,
    }
}
