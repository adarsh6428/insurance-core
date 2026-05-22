import React from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { useFormContext } from 'react-hook-form'
import {
    RHFTextInput,
    RHFDateInput,
    RHFDropdown,
} from '@/components/ui/form-inputs/rhf'
import { DEMO_CREATE_POLICY } from '../../constants/healthEndorsementCreate.constants'

const GENDER_OPTIONS = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
]

const RELATIONSHIP_OPTIONS = [
    { label: 'Spouse', value: 'SPOUSE' },
    { label: 'Son', value: 'SON' },
    { label: 'Daughter', value: 'DAUGHTER' },
    { label: 'Father', value: 'FATHER' },
    { label: 'Mother', value: 'MOTHER' },
    { label: 'Father-in-law', value: 'FATHER_IN_LAW' },
    { label: 'Mother-in-law', value: 'MOTHER_IN_LAW' },
]

const AGE_LIMITS: Record<string, { min: number; max: number; label: string }> =
    {
        SPOUSE: { min: 18, max: 65, label: 'Spouse' },
        SON: { min: 0, max: 25, label: 'Son' },
        DAUGHTER: { min: 0, max: 25, label: 'Daughter' },
        FATHER: { min: 40, max: 80, label: 'Father' },
        MOTHER: { min: 40, max: 80, label: 'Mother' },
        FATHER_IN_LAW: { min: 40, max: 80, label: 'Father-in-law' },
        MOTHER_IN_LAW: { min: 40, max: 80, label: 'Mother-in-law' },
    }

export const MemberAdditionForm: React.FC = () => {
    const { watch } = useFormContext()
    const dob = watch('memberDob') as string | undefined
    const relationship = watch('memberRelationship') as string | undefined

    // Calculate age
    const age = dob
        ? Math.floor(
              (Date.now() - new Date(dob).getTime()) / (365.25 * 86400000)
          )
        : null

    // Check age eligibility
    const limit = relationship ? AGE_LIMITS[relationship] : null
    const isAgeOutOfRange =
        age !== null && limit && (age < limit.min || age > limit.max)

    // Check duplicate relationship
    const existingRelationships = DEMO_CREATE_POLICY.members.map((m) =>
        m.relationship.toUpperCase().replace(/[- ]/g, '_')
    )
    const isDuplicateRelationship = relationship
        ? ['SPOUSE'].includes(relationship) &&
          existingRelationships.includes(relationship)
        : false

    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                Enter the details of the new member to be added to the policy.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RHFTextInput
                    name="memberName"
                    label="Member Full Name"
                    required
                />
                <RHFDateInput
                    name="memberDob"
                    label="Date of Birth"
                    storeAsString
                    required
                />
                <RHFDropdown
                    name="memberGender"
                    label="Gender"
                    options={GENDER_OPTIONS}
                    required
                />
                <RHFDropdown
                    name="memberRelationship"
                    label="Relationship"
                    options={RELATIONSHIP_OPTIONS}
                    required
                />
            </div>

            {/* Age eligibility warning */}
            {isAgeOutOfRange && limit && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                            Age eligibility warning
                        </p>
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                            {limit.label} must be between {limit.min}–
                            {limit.max} years. Current age: {age} years. This
                            endorsement may require underwriting review.
                        </p>
                    </div>
                </div>
            )}

            {/* Duplicate relationship warning */}
            {isDuplicateRelationship && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                        A <strong>Spouse</strong> is already covered under this
                        policy. Adding another spouse may require additional
                        verification.
                    </p>
                </div>
            )}

            {/* Age display */}
            {age !== null && age >= 0 && (
                <p className="text-xs text-slate-400 dark:text-slate-500">
                    Member age:{' '}
                    <strong className="text-slate-600 dark:text-slate-300">
                        {age} years
                    </strong>
                    {age >= 45 &&
                        ' — Medical examination may be required for members aged 45+'}
                </p>
            )}
        </div>
    )
}
