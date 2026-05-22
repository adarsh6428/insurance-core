/**
 * GTLClaimIntimate
 *
 * New death claim intimation form. Captures deceased member details,
 * cause of death, nominee info, and supporting documents.
 */
import { ArrowLeft, Save, AlertTriangle } from 'lucide-react'
import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IClaimFormData {
    employeeId: string
    memberName: string
    age: string
    gender: string
    designation: string
    department: string
    location: string
    occupationClass: string
    dateOfDeath: string
    causeOfDeath: string
    placeOfDeath: string
    sumAssured: string
    claimAmount: string
    salary: string
    nomineeName: string
    nomineeRelationship: string
    remarks: string
}

const INITIAL_FORM: IClaimFormData = {
    employeeId: '',
    memberName: '',
    age: '',
    gender: '',
    designation: '',
    department: '',
    location: '',
    occupationClass: '',
    dateOfDeath: '',
    causeOfDeath: '',
    placeOfDeath: '',
    sumAssured: '',
    claimAmount: '',
    salary: '',
    nomineeName: '',
    nomineeRelationship: '',
    remarks: '',
}

// ============================================================================
// Form field component
// ============================================================================

const FormField: React.FC<{
    label: string
    required?: boolean
    children: React.ReactNode
}> = ({ label, required, children }) => (
    <div>
        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {label}
            {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
        {children}
    </div>
)

const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'

const selectClass = inputClass

// ============================================================================
// Component
// ============================================================================

export const GTLClaimIntimate: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [formData, setFormData] = useState<IClaimFormData>(INITIAL_FORM)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const updateField = useCallback(
        (field: keyof IClaimFormData, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
        },
        []
    )

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault()
            setIsSubmitting(true)
            try {
                // Placeholder: API call will go here
                logger.info('GTLClaimIntimate', 'Submitting claim', formData)
                navigate('/product/gtl/claims/workspace')
            } catch (err) {
                logger.error('GTLClaimIntimate', 'Failed to submit claim', err)
            } finally {
                setIsSubmitting(false)
            }
        },
        [formData, navigate]
    )

    return (
        <ErrorBoundary label="GTL Claim Intimate">
            <div className="min-h-screen bg-gray-50 p-4 dark:bg-slate-900 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="mb-6 flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(-1)}
                        className="text-gray-500! hover:text-gray-700! dark:hover:text-gray-300!"
                    />
                    <div>
                        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                            {t(
                                'gtl.claims.intimate.title',
                                'Intimate Death Claim'
                            )}
                        </h1>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.claims.intimate.subtitle',
                                'Submit a new death benefit claim'
                            )}
                        </p>
                    </div>
                </div>

                {/* Notice */}
                <div className="mx-auto mb-6 flex max-w-3xl items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        {t(
                            'gtl.claims.intimate.notice',
                            'All death claims require supporting documentation including death certificate, nominee ID proof, and FIR (if applicable).'
                        )}
                    </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
                    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                        {/* Section: Deceased Member Details */}
                        <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'gtl.claims.intimate.memberDetails',
                                'Deceased Member Details'
                            )}
                        </h3>
                        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.employeeId',
                                    'Employee ID'
                                )}
                                required
                            >
                                <input
                                    type="text"
                                    value={formData.employeeId}
                                    onChange={(e) =>
                                        updateField(
                                            'employeeId',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                    placeholder="EMP-001"
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.memberName',
                                    'Member Name'
                                )}
                                required
                            >
                                <input
                                    type="text"
                                    value={formData.memberName}
                                    onChange={(e) =>
                                        updateField(
                                            'memberName',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                            <FormField
                                label={t('gtl.claims.intimate.age', 'Age')}
                            >
                                <input
                                    type="number"
                                    value={formData.age}
                                    onChange={(e) =>
                                        updateField('age', e.target.value)
                                    }
                                    className={inputClass}
                                    min="18"
                                    max="70"
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.gender',
                                    'Gender'
                                )}
                            >
                                <select
                                    value={formData.gender}
                                    onChange={(e) =>
                                        updateField('gender', e.target.value)
                                    }
                                    className={selectClass}
                                >
                                    <option value="">Select</option>
                                    <option value="MALE">Male</option>
                                    <option value="FEMALE">Female</option>
                                    <option value="THIRD_GENDER">Other</option>
                                </select>
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.department',
                                    'Department'
                                )}
                            >
                                <input
                                    type="text"
                                    value={formData.department}
                                    onChange={(e) =>
                                        updateField(
                                            'department',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.occupationClass',
                                    'Occupation Class'
                                )}
                            >
                                <select
                                    value={formData.occupationClass}
                                    onChange={(e) =>
                                        updateField(
                                            'occupationClass',
                                            e.target.value
                                        )
                                    }
                                    className={selectClass}
                                >
                                    <option value="">Select</option>
                                    <option value="CLASS1">Class I</option>
                                    <option value="CLASS2">Class II</option>
                                    <option value="CLASS3">Class III</option>
                                    <option value="CLASS4">Class IV</option>
                                </select>
                            </FormField>
                        </div>

                        {/* Section: Death Details */}
                        <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'gtl.claims.intimate.deathDetails',
                                'Death Details'
                            )}
                        </h3>
                        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.dateOfDeath',
                                    'Date of Death'
                                )}
                                required
                            >
                                <input
                                    type="date"
                                    value={formData.dateOfDeath}
                                    onChange={(e) =>
                                        updateField(
                                            'dateOfDeath',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.causeOfDeath',
                                    'Cause of Death'
                                )}
                                required
                            >
                                <select
                                    value={formData.causeOfDeath}
                                    onChange={(e) =>
                                        updateField(
                                            'causeOfDeath',
                                            e.target.value
                                        )
                                    }
                                    className={selectClass}
                                >
                                    <option value="">Select</option>
                                    <option value="NATURAL">Natural</option>
                                    <option value="ACCIDENTAL">
                                        Accidental
                                    </option>
                                    <option value="SUICIDE">Suicide</option>
                                    <option value="OTHER">Other</option>
                                </select>
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.placeOfDeath',
                                    'Place of Death'
                                )}
                            >
                                <input
                                    type="text"
                                    value={formData.placeOfDeath}
                                    onChange={(e) =>
                                        updateField(
                                            'placeOfDeath',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                        </div>

                        {/* Section: Financial */}
                        <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'gtl.claims.intimate.financial',
                                'Financial Details'
                            )}
                        </h3>
                        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.sumAssured',
                                    'Sum Assured'
                                )}
                            >
                                <input
                                    type="number"
                                    value={formData.sumAssured}
                                    onChange={(e) =>
                                        updateField(
                                            'sumAssured',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.claimAmount',
                                    'Claim Amount'
                                )}
                            >
                                <input
                                    type="number"
                                    value={formData.claimAmount}
                                    onChange={(e) =>
                                        updateField(
                                            'claimAmount',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.salary',
                                    'Salary'
                                )}
                            >
                                <input
                                    type="number"
                                    value={formData.salary}
                                    onChange={(e) =>
                                        updateField('salary', e.target.value)
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                        </div>

                        {/* Section: Nominee */}
                        <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'gtl.claims.intimate.nomineeDetails',
                                'Nominee / Claimant Details'
                            )}
                        </h3>
                        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.nomineeName',
                                    'Nominee Name'
                                )}
                            >
                                <input
                                    type="text"
                                    value={formData.nomineeName}
                                    onChange={(e) =>
                                        updateField(
                                            'nomineeName',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                            <FormField
                                label={t(
                                    'gtl.claims.intimate.nomineeRelationship',
                                    'Relationship'
                                )}
                            >
                                <select
                                    value={formData.nomineeRelationship}
                                    onChange={(e) =>
                                        updateField(
                                            'nomineeRelationship',
                                            e.target.value
                                        )
                                    }
                                    className={selectClass}
                                >
                                    <option value="">Select</option>
                                    <option value="SPOUSE">Spouse</option>
                                    <option value="CHILD">Child</option>
                                    <option value="PARENT">Parent</option>
                                    <option value="SIBLING">Sibling</option>
                                    <option value="OTHER">Other</option>
                                </select>
                            </FormField>
                        </div>

                        {/* Remarks */}
                        <FormField
                            label={t('gtl.claims.intimate.remarks', 'Remarks')}
                        >
                            <textarea
                                value={formData.remarks}
                                onChange={(e) =>
                                    updateField('remarks', e.target.value)
                                }
                                className={inputClass}
                                rows={3}
                            />
                        </FormField>
                    </div>

                    {/* Submit */}
                    <div className="mt-4 flex justify-end gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(-1)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Save />}
                            type="submit"
                            loading={isSubmitting}
                            loadingText={t(
                                'common.submitting',
                                'Submitting...'
                            )}
                        >
                            {t('gtl.claims.intimate.submit', 'Submit Claim')}
                        </Button>
                    </div>
                </form>
            </div>
        </ErrorBoundary>
    )
}
