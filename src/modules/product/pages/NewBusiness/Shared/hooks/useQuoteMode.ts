/**
 * Quote Mode Hook
 * Provides permissions based on current quote mode
 *
 * Modes:
 * - edit: Full editing (agent creating quote)
 * - review: UW reviewing (actions, comments, modal edits, loading)
 * - view: Read-only (no interactions)
 */
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

export type QuoteMode = 'edit' | 'review' | 'view'

export interface QuoteModePermissions {
    mode: QuoteMode
    // Field editing
    canEditFields: boolean // Inline form field editing
    canEditViaModal: boolean // Edit sections via modal (UW review)
    // Actions
    canSave: boolean // Save draft
    canSubmit: boolean // Submit quote
    canTakeActions: boolean // Workflow actions (Refer, Approve, etc.)
    // Features
    canAddComments: boolean // Add new comments
    canViewComments: boolean // View existing comments
    canUploadDocs: boolean // Upload documents
    canViewDocs: boolean // View/download documents
    canEditTC: boolean // Edit Terms & Conditions
    canViewTC: boolean // View Terms & Conditions
    canAddLoading: boolean // Add loading/endorsements
    canCalculatePremium: boolean // Trigger premium calculation
    // Navigation
    canNavigateSteps: boolean // Navigate between steps
    showWizardFooter: boolean // Show footer with nav buttons
}

/**
 * Permission presets for each mode
 */
const MODE_PERMISSIONS: Record<
    QuoteMode,
    Omit<QuoteModePermissions, 'mode'>
> = {
    edit: {
        canEditFields: true,
        canEditViaModal: false,
        canSave: true,
        canSubmit: true,
        canTakeActions: false,
        canAddComments: true,
        canViewComments: true,
        canUploadDocs: true,
        canViewDocs: true,
        canEditTC: true,
        canViewTC: true,
        canAddLoading: false,
        canCalculatePremium: true,
        canNavigateSteps: true,
        showWizardFooter: true,
    },
    review: {
        canEditFields: false,
        canEditViaModal: true, // Edit via modal only
        canSave: false,
        canSubmit: false,
        canTakeActions: true, // Can take workflow actions
        canAddComments: true, // Can add comments
        canViewComments: true,
        canUploadDocs: true, // Can upload supporting docs
        canViewDocs: true,
        canEditTC: false,
        canViewTC: true,
        canAddLoading: true, // Can add loading/endorsements
        canCalculatePremium: true, // Can recalculate after edits
        canNavigateSteps: false, // Stay on review step
        showWizardFooter: false, // No wizard navigation
    },
    view: {
        canEditFields: false,
        canEditViaModal: false,
        canSave: false,
        canSubmit: false,
        canTakeActions: false,
        canAddComments: false,
        canViewComments: true, // Can view existing comments
        canUploadDocs: false,
        canViewDocs: true, // Can view/download docs
        canEditTC: false,
        canViewTC: true,
        canAddLoading: false,
        canCalculatePremium: false,
        canNavigateSteps: true, // Can browse steps (read-only)
        showWizardFooter: false, // No action footer
    },
}

/**
 * Determine quote mode from URL and user role
 */
export function useQuoteMode(): QuoteModePermissions {
    const [searchParams] = useSearchParams()
    const { user } = useAuthStore()

    const mode = useMemo<QuoteMode>(() => {
        // Check URL param first (explicit mode)
        const urlMode = searchParams.get('mode')
        if (urlMode === 'view') return 'view'
        if (urlMode === 'review') return 'review'

        // Infer from user role if on review step
        const step = searchParams.get('s')
        const isReviewStep = step === '5' || step === 'review'
        const isUWRole = ['UW', 'HOUW', 'ADMIN'].includes(user?.role || '')

        if (isReviewStep && isUWRole && urlMode !== 'edit') {
            return 'review'
        }

        return 'edit'
    }, [searchParams, user?.role])

    return useMemo(
        () => ({
            mode,
            ...MODE_PERMISSIONS[mode],
        }),
        [mode]
    )
}

/**
 * Hook to check if in read-only mode (view or review without modal edit)
 */
export function useIsReadOnly(): boolean {
    const { canEditFields } = useQuoteMode()
    return !canEditFields
}

export default useQuoteMode
