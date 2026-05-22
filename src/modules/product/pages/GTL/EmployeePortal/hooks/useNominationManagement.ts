/**
 * useNominationManagement Hook (GTL)
 *
 * CRUD operations for nominees with share % validation (must total 100%).
 * Uses mock data for development.
 */
import { useState, useCallback, useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// ============================================================================
// Types
// ============================================================================

interface IGTLNomineeRecord {
    id: string
    name: string
    dob: string
    relationship: string
    sharePercent: number
    contactNumber: string
    email: string
    isMinor: boolean
    appointeeName?: string
    appointeeRelationship?: string
}

interface IGTLNomineeFormData {
    name: string
    dob: string
    relationship: string
    sharePercent: string
    contactNumber: string
    email: string
    appointeeName: string
    appointeeRelationship: string
}

interface IGTLNomineeFormErrors {
    name?: string
    dob?: string
    relationship?: string
    sharePercent?: string
    contactNumber?: string
    appointeeName?: string
}

interface IUseNominationManagementReturn {
    nominees: IGTLNomineeRecord[]
    totalSharePercent: number
    isShareValid: boolean
    isEditing: string | null
    formData: IGTLNomineeFormData
    errors: IGTLNomineeFormErrors
    isSaving: boolean
    startAdd: () => void
    startEdit: (id: string) => void
    cancelEdit: () => void
    updateField: (field: keyof IGTLNomineeFormData, value: string) => void
    handleSave: () => Promise<void>
    handleDelete: (id: string) => void
}

// ============================================================================
// Constants
// ============================================================================

const EMPTY_FORM: IGTLNomineeFormData = {
    name: '',
    dob: '',
    relationship: '',
    sharePercent: '',
    contactNumber: '',
    email: '',
    appointeeName: '',
    appointeeRelationship: '',
}

const MOCK_NOMINEES: IGTLNomineeRecord[] = [
    {
        id: 'NOM-001',
        name: 'Priya Sharma',
        dob: '1990-11-22',
        relationship: 'Spouse',
        sharePercent: 50,
        contactNumber: '+91 98765 43211',
        email: 'priya.sharma@email.com',
        isMinor: false,
    },
    {
        id: 'NOM-002',
        name: 'Arjun Sharma',
        dob: '2015-03-10',
        relationship: 'Son',
        sharePercent: 25,
        contactNumber: '',
        email: '',
        isMinor: true,
        appointeeName: 'Priya Sharma',
        appointeeRelationship: 'Mother',
    },
    {
        id: 'NOM-003',
        name: 'Ananya Sharma',
        dob: '2018-09-05',
        relationship: 'Daughter',
        sharePercent: 25,
        contactNumber: '',
        email: '',
        isMinor: true,
        appointeeName: 'Priya Sharma',
        appointeeRelationship: 'Mother',
    },
]

// ============================================================================
// Helpers
// ============================================================================

function isMinorByDob(dob: string): boolean {
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
        age--
    }
    return age < 18
}

// ============================================================================
// Hook
// ============================================================================

export function useNominationManagement(): IUseNominationManagementReturn {
    const { t } = useTranslation()
    const [nominees, setNominees] = useState<IGTLNomineeRecord[]>(MOCK_NOMINEES)
    const [isEditing, setIsEditing] = useState<string | null>(null)
    const [formData, setFormData] = useState<IGTLNomineeFormData>(EMPTY_FORM)
    const [errors, setErrors] = useState<IGTLNomineeFormErrors>({})
    const [isSaving, setIsSaving] = useState(false)

    const totalSharePercent = useMemo(() => {
        return nominees.reduce((sum, n) => sum + n.sharePercent, 0)
    }, [nominees])

    const isShareValid = totalSharePercent === 100

    const updateField = useCallback(
        (field: keyof IGTLNomineeFormData, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setErrors((prev) => ({ ...prev, [field]: undefined }))
        },
        []
    )

    const startAdd = useCallback(() => {
        setFormData(EMPTY_FORM)
        setErrors({})
        setIsEditing('NEW')
    }, [])

    const startEdit = useCallback(
        (id: string) => {
            const nominee = nominees.find((n) => n.id === id)
            if (!nominee) return
            setFormData({
                name: nominee.name,
                dob: nominee.dob,
                relationship: nominee.relationship,
                sharePercent: String(nominee.sharePercent),
                contactNumber: nominee.contactNumber,
                email: nominee.email,
                appointeeName: nominee.appointeeName || '',
                appointeeRelationship: nominee.appointeeRelationship || '',
            })
            setErrors({})
            setIsEditing(id)
        },
        [nominees]
    )

    const cancelEdit = useCallback(() => {
        setIsEditing(null)
        setFormData(EMPTY_FORM)
        setErrors({})
    }, [])

    const validate = useCallback((): boolean => {
        const newErrors: IGTLNomineeFormErrors = {}

        if (!formData.name.trim())
            newErrors.name = t(
                'gtl.nomination.error.nameRequired',
                'Nominee name is required'
            )
        if (!formData.dob)
            newErrors.dob = t(
                'gtl.nomination.error.dobRequired',
                'Date of birth is required'
            )
        if (!formData.relationship.trim())
            newErrors.relationship = t(
                'gtl.nomination.error.relationshipRequired',
                'Relationship is required'
            )
        if (
            !formData.sharePercent ||
            isNaN(Number(formData.sharePercent)) ||
            Number(formData.sharePercent) <= 0 ||
            Number(formData.sharePercent) > 100
        ) {
            newErrors.sharePercent = t(
                'gtl.nomination.error.invalidShare',
                'Share must be between 1 and 100'
            )
        }

        if (
            formData.dob &&
            isMinorByDob(formData.dob) &&
            !formData.appointeeName.trim()
        ) {
            newErrors.appointeeName = t(
                'gtl.nomination.error.appointeeRequired',
                'Appointee required for minor nominees'
            )
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [formData, t])

    const handleSave = useCallback(async () => {
        if (!validate()) return

        setIsSaving(true)
        try {
            await new Promise((resolve) => setTimeout(resolve, 800))

            const minor = formData.dob ? isMinorByDob(formData.dob) : false
            const record: IGTLNomineeRecord = {
                id:
                    isEditing === 'NEW'
                        ? `NOM-${Date.now().toString().slice(-6)}`
                        : isEditing!,
                name: formData.name,
                dob: formData.dob,
                relationship: formData.relationship,
                sharePercent: Number(formData.sharePercent),
                contactNumber: formData.contactNumber,
                email: formData.email,
                isMinor: minor,
                appointeeName: minor ? formData.appointeeName : undefined,
                appointeeRelationship: minor
                    ? formData.appointeeRelationship
                    : undefined,
            }

            if (isEditing === 'NEW') {
                setNominees((prev) => [...prev, record])
                toast.success(
                    t(
                        'gtl.nomination.toast.added',
                        'Nominee added successfully'
                    )
                )
            } else {
                setNominees((prev) =>
                    prev.map((n) => (n.id === isEditing ? record : n))
                )
                toast.success(
                    t(
                        'gtl.nomination.toast.updated',
                        'Nominee updated successfully'
                    )
                )
            }

            setIsEditing(null)
            setFormData(EMPTY_FORM)
        } catch (err) {
            logger.error(
                'useNominationManagement',
                'Failed to save nominee',
                err
            )
            toast.error(
                t('gtl.nomination.toast.saveFailed', 'Failed to save nominee')
            )
        } finally {
            setIsSaving(false)
        }
    }, [formData, isEditing, validate, t])

    const handleDelete = useCallback(
        (id: string) => {
            setNominees((prev) => prev.filter((n) => n.id !== id))
            toast.success(t('gtl.nomination.toast.deleted', 'Nominee removed'))
        },
        [t]
    )

    return {
        nominees,
        totalSharePercent,
        isShareValid,
        isEditing,
        formData,
        errors,
        isSaving,
        startAdd,
        startEdit,
        cancelEdit,
        updateField,
        handleSave,
        handleDelete,
    }
}

export type { IGTLNomineeRecord, IGTLNomineeFormData }
