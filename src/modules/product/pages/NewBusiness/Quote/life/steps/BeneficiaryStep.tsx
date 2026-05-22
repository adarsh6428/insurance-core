/**
 * BeneficiaryStep - Beneficiary/Nominee management for Life LOB
 *
 * ARCHITECTURE:
 * - Manages beneficiary array in formData
 * - Uses DynamicSectionRenderer for API-driven fields
 * - Section names from API: BENEFICIARYSECTION, NOMINEESECTION
 * - Supports multiple beneficiaries with share percentage validation
 * - Appointee is mandatory for minor nominees (age < 18)
 * - Appointee must be 18+ years old
 */
import React, { useMemo, useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { Button, IconButton } from '@/components/ui/Button'
import {
    Users,
    UserPlus,
    Trash2,
    AlertCircle,
    User,
    Shield,
    UserCheck,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { Select } from '@/components/ui'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { LifeFormData, Beneficiary } from '../../../Shared/types'
import { calculateAge } from '../../../Shared/utils/validation'
import { formatApiDate } from '@/constants/date'

// Section names from API (update when API is configured)
const BENEFICIARY_SECTION = 'BENEFICIARYSECTION'
const NOMINEE_SECTION = 'NOMINEESECTION'

// Appointee relationship options - module-level constant to avoid recreation
const APPOINTEE_RELATION_OPTIONS = [
    { keywordvalue: 'FATHER', keyworddisplay: 'Father' },
    { keywordvalue: 'MOTHER', keyworddisplay: 'Mother' },
    { keywordvalue: 'LEGAL_GUARDIAN', keyworddisplay: 'Legal Guardian' },
    { keywordvalue: 'GRANDPARENT', keyworddisplay: 'Grandparent' },
    { keywordvalue: 'UNCLE', keyworddisplay: 'Uncle' },
    { keywordvalue: 'AUNT', keyworddisplay: 'Aunt' },
    { keywordvalue: 'OTHER', keyworddisplay: 'Other' },
]

// Fallback relationship options if API doesn't provide
const FALLBACK_RELATIONSHIP_OPTIONS = [
    { keywordvalue: 'SPOUSE', keyworddisplay: 'Spouse' },
    { keywordvalue: 'CHILD', keyworddisplay: 'Child' },
    { keywordvalue: 'PARENT', keyworddisplay: 'Parent' },
    { keywordvalue: 'SIBLING', keyworddisplay: 'Sibling' },
    { keywordvalue: 'OTHER', keyworddisplay: 'Other' },
]

interface BeneficiaryStepProps {
    formData?: LifeFormData
    updateFormData?: (updates: Partial<LifeFormData>) => void
    addBeneficiary: () => void
    removeBeneficiary: (id: string) => void
    updateBeneficiary: (id: string, updates: Partial<Beneficiary>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

// Max date for appointee DOB (must be 18+ years old) - function to get fresh date
const getAppointeeMaxDate = (): string => {
    const today = new Date()
    const maxDate = new Date(
        today.getFullYear() - 18,
        today.getMonth(),
        today.getDate()
    )
    return formatApiDate(maxDate)
}

export const BeneficiaryStep: React.FC<BeneficiaryStepProps> = ({
    formData,
    updateFormData,
    addBeneficiary,
    removeBeneficiary,
    updateBeneficiary,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields, getKeywordOptions } = useProductConfig()

    // Props mode — receives formData from CRC QuotationWizard's renderStep
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Resolve beneficiaries from props or FormProvider context
    const formContext = useFormContext<LifeFormData>()
    const beneficiaries: LifeFormData['beneficiaries'] =
        formData?.beneficiaries ?? formContext.getValues().beneficiaries ?? []

    // Memoize fields from API sections
    const beneficiaryFields = useMemo(
        () => getSectionFields(BENEFICIARY_SECTION),
        [getSectionFields]
    )
    const nomineeFields = useMemo(
        () => getSectionFields(NOMINEE_SECTION),
        [getSectionFields]
    )
    const hasBeneficiaryFields = beneficiaryFields.length > 0
    const hasNomineeFields = nomineeFields.length > 0

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Calculate total nominee share
    const totalShare = useMemo(() => {
        return beneficiaries.reduce((sum, b) => {
            const share = parseFloat(b.nomineeShare) || 0
            return sum + share
        }, 0)
    }, [beneficiaries])

    const isShareValid = Math.abs(totalShare - 100) < 0.01
    const hasMultipleBeneficiaries = beneficiaries.length > 1

    // Check if any minor beneficiary has invalid appointee
    const hasMinorWithInvalidAppointee = useMemo(() => {
        return beneficiaries.some((b) => {
            if (!b.isMinor) return false
            // Check if appointee details are missing
            if (
                !b.appointeeName ||
                !b.appointeeRelationship ||
                !b.appointeeDateOfBirth
            )
                return true
            // Check if appointee is under 18
            const appointeeAge = calculateAge(b.appointeeDateOfBirth)
            return appointeeAge < 18
        })
    }, [beneficiaries])

    // Memoize relationship options (use API options or fallback)
    const relationshipOptions = useMemo(() => {
        const apiOptions = getKeywordOptions('NOMINEERELATION')
        return apiOptions.length > 0
            ? apiOptions
            : FALLBACK_RELATIONSHIP_OPTIONS
    }, [getKeywordOptions])

    // Memoized handler to prevent unnecessary re-renders
    const handleBeneficiaryFieldChange = useCallback(
        (beneficiaryId: string, field: keyof Beneficiary, value: string) => {
            const updates: Partial<Beneficiary> = { [field]: value }

            // Check if minor based on date of birth
            if (field === 'dateOfBirth' && value) {
                const age = calculateAge(value)
                updates.isMinor = age < 18
                // Clear appointee info if not minor
                if (age >= 18) {
                    updates.appointeeName = ''
                    updates.appointeeRelationship = ''
                    updates.appointeeDateOfBirth = ''
                    updates.appointeeContactNumber = ''
                }
            }

            updateBeneficiary(beneficiaryId, updates)
        },
        [updateBeneficiary]
    )

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'steps.beneficiary.title',
                    'Beneficiary / Nominee Details'
                )}
                subtitle={t(
                    'steps.beneficiary.subtitle',
                    'Add beneficiaries who will receive the policy benefits'
                )}
            />

            {/* Additional Nominee Fields from API */}
            {hasNomineeFields && (
                <Section
                    title={t(
                        'steps.beneficiary.nomineePreferences',
                        'Nominee Preferences'
                    )}
                    icon={<Shield className="w-5 h-5" />}
                    iconColor="text-primary-600 dark:text-primary-400"
                >
                    <DynamicSectionRenderer
                        sections={NOMINEE_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Beneficiaries List */}
            <Section
                title={t(
                    'steps.beneficiary.beneficiariesList',
                    'Beneficiaries'
                )}
                icon={<Users className="w-5 h-5" />}
                iconColor="text-blue-600 dark:text-blue-400"
            >
                {beneficiaries.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-gray-300 dark:border-slate-600 rounded-lg">
                        <Users className="w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-3" />
                        <p className="text-gray-600 dark:text-gray-400">
                            {t(
                                'steps.beneficiary.noBeneficiaries',
                                'No beneficiaries added yet'
                            )}
                        </p>
                        {!readOnly && (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<UserPlus />}
                                onClick={addBeneficiary}
                                className="mt-3"
                            >
                                {t(
                                    'steps.beneficiary.addFirstBeneficiary',
                                    'Add First Beneficiary'
                                )}
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Add Beneficiary Button */}
                        {!readOnly && (
                            <div className="flex justify-end">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<UserPlus />}
                                    onClick={addBeneficiary}
                                    className="text-primary-700! dark:text-primary-300! bg-primary-50! dark:bg-slate-700! hover:bg-primary-100! dark:hover:bg-slate-600!"
                                >
                                    {t(
                                        'steps.beneficiary.addBeneficiary',
                                        'Add Beneficiary'
                                    )}
                                </Button>
                            </div>
                        )}
                        {beneficiaries.map((beneficiary, index) => {
                            const appointeeAge =
                                beneficiary.appointeeDateOfBirth
                                    ? calculateAge(
                                          beneficiary.appointeeDateOfBirth
                                      )
                                    : 0
                            const isAppointeeUnder18 =
                                beneficiary.appointeeDateOfBirth &&
                                appointeeAge < 18

                            return (
                                <div
                                    key={beneficiary.id}
                                    className="relative bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-4"
                                >
                                    {/* Header */}
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                                                <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <span className="font-medium text-gray-900 dark:text-white">
                                                {t(
                                                    'steps.beneficiary.beneficiaryNumber',
                                                    'Beneficiary'
                                                )}{' '}
                                                #{index + 1}
                                            </span>
                                            {beneficiary.isMinor && (
                                                <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 rounded-full">
                                                    {t(
                                                        'steps.beneficiary.minor',
                                                        'Minor'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        {!readOnly &&
                                            hasMultipleBeneficiaries && (
                                                <IconButton
                                                    icon={<Trash2 />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        removeBeneficiary(
                                                            beneficiary.id
                                                        )
                                                    }
                                                    className="text-red-600! dark:text-red-400! hover:bg-red-50! dark:hover:bg-red-900/30!"
                                                    title={t(
                                                        'steps.beneficiary.removeBeneficiary',
                                                        'Remove Beneficiary'
                                                    )}
                                                />
                                            )}
                                    </div>

                                    {/* Beneficiary Fields */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {/* Name */}
                                        <div
                                            data-keyword={`beneficiary-${beneficiary.id}-name`}
                                            data-mandatory="true"
                                        >
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                {t(
                                                    'steps.beneficiary.name',
                                                    'Full Name'
                                                )}{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                type="text"
                                                value={beneficiary.name}
                                                onChange={(e) =>
                                                    handleBeneficiaryFieldChange(
                                                        beneficiary.id,
                                                        'name',
                                                        e.target.value
                                                    )
                                                }
                                                className={`input-base ${errorFields?.has(`beneficiary-${beneficiary.id}-name`) ? 'input-error' : ''}`}
                                                placeholder={t(
                                                    'steps.beneficiary.namePlaceholder',
                                                    'Enter full name'
                                                )}
                                                disabled={readOnly}
                                            />
                                            {errorFields?.has(
                                                `beneficiary-${beneficiary.id}-name`
                                            ) && (
                                                <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                    {t(
                                                        'common.required',
                                                        'Required'
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        {/* Relationship */}
                                        <div
                                            data-keyword={`beneficiary-${beneficiary.id}-relationship`}
                                            data-mandatory="true"
                                        >
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                {t(
                                                    'steps.beneficiary.relationship',
                                                    'Relationship'
                                                )}{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                type="hidden"
                                                value={
                                                    beneficiary.relationship ||
                                                    ''
                                                }
                                            />
                                            <Select
                                                value={beneficiary.relationship}
                                                onChange={(value) =>
                                                    handleBeneficiaryFieldChange(
                                                        beneficiary.id,
                                                        'relationship',
                                                        value as string
                                                    )
                                                }
                                                options={relationshipOptions.map(
                                                    (opt) => ({
                                                        value: opt.keywordvalue,
                                                        label: opt.keyworddisplay,
                                                    })
                                                )}
                                                placeholder={t(
                                                    'common.select',
                                                    'Select'
                                                )}
                                                disabled={readOnly}
                                                size="md"
                                                className={
                                                    errorFields?.has(
                                                        `beneficiary-${beneficiary.id}-relationship`
                                                    )
                                                        ? 'border-rose-300 dark:border-rose-600'
                                                        : ''
                                                }
                                            />
                                            {errorFields?.has(
                                                `beneficiary-${beneficiary.id}-relationship`
                                            ) && (
                                                <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                    {t(
                                                        'common.required',
                                                        'Required'
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        {/* Date of Birth */}
                                        <div
                                            data-keyword={`beneficiary-${beneficiary.id}-dateOfBirth`}
                                            data-mandatory="true"
                                        >
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                {t(
                                                    'steps.beneficiary.dateOfBirth',
                                                    'Date of Birth'
                                                )}{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                type="date"
                                                value={beneficiary.dateOfBirth}
                                                onChange={(e) =>
                                                    handleBeneficiaryFieldChange(
                                                        beneficiary.id,
                                                        'dateOfBirth',
                                                        e.target.value
                                                    )
                                                }
                                                className={`input-base ${errorFields?.has(`beneficiary-${beneficiary.id}-dateOfBirth`) ? 'input-error' : ''}`}
                                                disabled={readOnly}
                                            />
                                            {errorFields?.has(
                                                `beneficiary-${beneficiary.id}-dateOfBirth`
                                            ) && (
                                                <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                    {t(
                                                        'common.required',
                                                        'Required'
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        {/* Nominee Share */}
                                        <div
                                            data-keyword={`beneficiary-${beneficiary.id}-nomineeShare`}
                                            data-mandatory="true"
                                        >
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                {t(
                                                    'steps.beneficiary.nomineeShare',
                                                    'Share %'
                                                )}{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                value={beneficiary.nomineeShare}
                                                onChange={(e) =>
                                                    handleBeneficiaryFieldChange(
                                                        beneficiary.id,
                                                        'nomineeShare',
                                                        e.target.value
                                                    )
                                                }
                                                className={`input-base ${errorFields?.has(`beneficiary-${beneficiary.id}-nomineeShare`) ? 'input-error' : ''}`}
                                                placeholder="0"
                                                disabled={readOnly}
                                            />
                                            {errorFields?.has(
                                                `beneficiary-${beneficiary.id}-nomineeShare`
                                            ) && (
                                                <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                    {t(
                                                        'common.required',
                                                        'Required'
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        {/* Contact Number */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                {t(
                                                    'steps.beneficiary.contactNumber',
                                                    'Contact Number'
                                                )}
                                            </label>
                                            <input
                                                type="tel"
                                                value={
                                                    beneficiary.contactNumber ||
                                                    ''
                                                }
                                                onChange={(e) =>
                                                    handleBeneficiaryFieldChange(
                                                        beneficiary.id,
                                                        'contactNumber',
                                                        e.target.value
                                                    )
                                                }
                                                className="input-base"
                                                placeholder={t(
                                                    'steps.beneficiary.contactPlaceholder',
                                                    'Enter contact number'
                                                )}
                                                disabled={readOnly}
                                            />
                                        </div>
                                    </div>

                                    {/* Appointee Section (if nominee is minor) */}
                                    {beneficiary.isMinor && (
                                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                                            <div className="flex items-center gap-2 mb-3">
                                                <UserCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                                <span className="text-sm font-medium text-amber-800 dark:text-amber-300">
                                                    {t(
                                                        'steps.beneficiary.appointeeSection',
                                                        'Appointee Details'
                                                    )}
                                                </span>
                                                <span className="text-xs text-amber-600 dark:text-amber-400">
                                                    (
                                                    {t(
                                                        'steps.beneficiary.appointeeRequired',
                                                        'Required for minor nominee'
                                                    )}
                                                    )
                                                </span>
                                            </div>

                                            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mb-4">
                                                <p className="text-sm text-amber-700 dark:text-amber-400">
                                                    {t(
                                                        'steps.beneficiary.appointeeNote',
                                                        'Since the nominee is a minor (under 18 years), an appointee is mandatory. The appointee must be 18 years or older and will receive the benefits on behalf of the minor nominee.'
                                                    )}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                                {/* Appointee Name */}
                                                <div
                                                    data-keyword={`beneficiary-${beneficiary.id}-appointeeName`}
                                                    data-mandatory="true"
                                                >
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                        {t(
                                                            'steps.beneficiary.appointeeName',
                                                            'Appointee Name'
                                                        )}{' '}
                                                        <span className="text-rose-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={
                                                            beneficiary.appointeeName ||
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            handleBeneficiaryFieldChange(
                                                                beneficiary.id,
                                                                'appointeeName',
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`input-base ${errorFields?.has(`beneficiary-${beneficiary.id}-appointeeName`) ? 'input-error' : ''}`}
                                                        placeholder={t(
                                                            'steps.beneficiary.appointeeNamePlaceholder',
                                                            'Enter appointee name'
                                                        )}
                                                        disabled={readOnly}
                                                    />
                                                    {errorFields?.has(
                                                        `beneficiary-${beneficiary.id}-appointeeName`
                                                    ) && (
                                                        <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                            {t(
                                                                'common.required',
                                                                'Required'
                                                            )}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Appointee Relationship */}
                                                <div
                                                    data-keyword={`beneficiary-${beneficiary.id}-appointeeRelationship`}
                                                    data-mandatory="true"
                                                >
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                        {t(
                                                            'steps.beneficiary.appointeeRelation',
                                                            'Relationship to Nominee'
                                                        )}{' '}
                                                        <span className="text-rose-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <input
                                                        type="hidden"
                                                        value={
                                                            beneficiary.appointeeRelationship ||
                                                            ''
                                                        }
                                                    />
                                                    <Select
                                                        value={
                                                            beneficiary.appointeeRelationship ||
                                                            ''
                                                        }
                                                        onChange={(value) =>
                                                            handleBeneficiaryFieldChange(
                                                                beneficiary.id,
                                                                'appointeeRelationship',
                                                                value as string
                                                            )
                                                        }
                                                        options={APPOINTEE_RELATION_OPTIONS.map(
                                                            (opt) => ({
                                                                value: opt.keywordvalue,
                                                                label: opt.keyworddisplay,
                                                            })
                                                        )}
                                                        placeholder={t(
                                                            'common.select',
                                                            'Select'
                                                        )}
                                                        disabled={readOnly}
                                                        size="md"
                                                        className={
                                                            errorFields?.has(
                                                                `beneficiary-${beneficiary.id}-appointeeRelationship`
                                                            )
                                                                ? 'border-rose-300 dark:border-rose-600'
                                                                : ''
                                                        }
                                                    />
                                                    {errorFields?.has(
                                                        `beneficiary-${beneficiary.id}-appointeeRelationship`
                                                    ) && (
                                                        <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                            {t(
                                                                'common.required',
                                                                'Required'
                                                            )}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Appointee Date of Birth */}
                                                <div
                                                    data-keyword={`beneficiary-${beneficiary.id}-appointeeDateOfBirth`}
                                                    data-mandatory="true"
                                                >
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                        {t(
                                                            'steps.beneficiary.appointeeDOB',
                                                            'Appointee Date of Birth'
                                                        )}{' '}
                                                        <span className="text-rose-500">
                                                            *
                                                        </span>
                                                    </label>
                                                    <input
                                                        type="date"
                                                        value={
                                                            beneficiary.appointeeDateOfBirth ||
                                                            ''
                                                        }
                                                        max={getAppointeeMaxDate()}
                                                        onChange={(e) =>
                                                            handleBeneficiaryFieldChange(
                                                                beneficiary.id,
                                                                'appointeeDateOfBirth',
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`input-base ${isAppointeeUnder18 || errorFields?.has(`beneficiary-${beneficiary.id}-appointeeDateOfBirth`) ? 'input-error' : ''}`}
                                                        disabled={readOnly}
                                                    />
                                                    {errorFields?.has(
                                                        `beneficiary-${beneficiary.id}-appointeeDateOfBirth`
                                                    ) && (
                                                        <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">
                                                            {t(
                                                                'common.required',
                                                                'Required'
                                                            )}
                                                        </p>
                                                    )}
                                                    {isAppointeeUnder18 && (
                                                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                                            {t(
                                                                'steps.beneficiary.appointeeMustBe18',
                                                                'Appointee must be 18 years or older'
                                                            )}
                                                        </p>
                                                    )}
                                                    {beneficiary.appointeeDateOfBirth &&
                                                        !isAppointeeUnder18 && (
                                                            <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                                                                {t(
                                                                    'steps.beneficiary.appointeeAge',
                                                                    'Age: {{age}} years',
                                                                    {
                                                                        age: appointeeAge,
                                                                    }
                                                                )}
                                                            </p>
                                                        )}
                                                </div>

                                                {/* Appointee Contact Number */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                        {t(
                                                            'steps.beneficiary.appointeeContact',
                                                            'Appointee Contact'
                                                        )}
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        value={
                                                            beneficiary.appointeeContactNumber ||
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            handleBeneficiaryFieldChange(
                                                                beneficiary.id,
                                                                'appointeeContactNumber',
                                                                e.target.value
                                                            )
                                                        }
                                                        className="input-base"
                                                        placeholder={t(
                                                            'steps.beneficiary.appointeeContactPlaceholder',
                                                            'Enter contact number'
                                                        )}
                                                        disabled={readOnly}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* API-driven Beneficiary Fields */}
                                    {hasBeneficiaryFields && (
                                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                                            <DynamicSectionRenderer
                                                sections={BENEFICIARY_SECTION}
                                                values={values}
                                                onChange={handleFieldChange}
                                                columns={4}
                                                errorFields={errorFields}
                                                readOnly={readOnly}
                                            />
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </Section>

            {/* Minor Appointee Warning */}
            {hasMinorWithInvalidAppointee && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 dark:bg-red-900/20 dark:border-red-800">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5 dark:text-red-400" />
                        <div>
                            <span className="font-medium text-red-800 dark:text-red-300">
                                {t(
                                    'steps.beneficiary.appointeeRequiredWarning',
                                    'Appointee Required for Minor Nominees'
                                )}
                            </span>
                            <p className="text-sm text-red-700 dark:text-red-400 mt-0.5">
                                {t(
                                    'steps.beneficiary.appointeeRequiredWarningText',
                                    'One or more nominees are minors (under 18). Please provide complete appointee details for each minor nominee. The appointee must be 18 years or older.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Share Validation Warning */}
            {beneficiaries.length > 0 && (
                <div
                    className={`border rounded-xl p-4 ${
                        isShareValid
                            ? 'bg-emerald-50 border-emerald-200 dark:bg-slate-800 dark:border-emerald-800'
                            : 'bg-amber-50 border-amber-200 dark:bg-slate-800 dark:border-amber-800'
                    }`}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {isShareValid ? (
                                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
                                    <svg
                                        className="w-5 h-5 text-emerald-600 dark:text-emerald-400"
                                        fill="currentColor"
                                        viewBox="0 0 20 20"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                </div>
                            ) : (
                                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                            )}
                            <div>
                                <span
                                    className={`font-medium ${
                                        isShareValid
                                            ? 'text-emerald-800 dark:text-emerald-300'
                                            : 'text-amber-800 dark:text-amber-300'
                                    }`}
                                >
                                    {t(
                                        'steps.beneficiary.totalShare',
                                        'Total Nominee Share'
                                    )}
                                </span>
                                {!isShareValid && (
                                    <p className="text-sm text-amber-700 dark:text-amber-400 mt-0.5">
                                        {t(
                                            'steps.beneficiary.shareMustBe100',
                                            'Total share must equal 100%'
                                        )}
                                    </p>
                                )}
                            </div>
                        </div>
                        <span
                            className={`text-2xl font-bold ${
                                isShareValid
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-amber-700 dark:text-amber-300'
                            }`}
                        >
                            {totalShare.toFixed(2)}%
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

export default BeneficiaryStep
