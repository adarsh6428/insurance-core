import React, { useCallback, useMemo } from 'react'
import { UserPlus, Upload, X, Loader2 } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import type {
    IDependentFormData,
    IDependentFormErrors,
} from '../hooks/useDependentManagement'
import { RELATIONSHIP_LABELS } from '../constants'

import { DependentFormFields } from './DependentFormFields'

// ============================================================================
// Types
// ============================================================================

interface IDependentAddFormProps {
    formData: IDependentFormData
    errors: IDependentFormErrors
    isSubmitting: boolean
    onUpdateField: (
        field: keyof IDependentFormData,
        value: string | File | null
    ) => void
    onSubmit: () => Promise<void>
    onCancel: () => void
}

// ============================================================================
// Constants
// ============================================================================

const RELATIONSHIP_OPTION_ENTRIES = Object.entries(RELATIONSHIP_LABELS)

const GENDER_OPTION_KEYS = [
    { value: 'MALE', labelKey: 'ghi.common.male', labelFallback: 'Male' },
    { value: 'FEMALE', labelKey: 'ghi.common.female', labelFallback: 'Female' },
]

// ============================================================================
// Component
// ============================================================================

export const DependentAddForm: React.FC<IDependentAddFormProps> = ({
    formData,
    errors,
    isSubmitting,
    onUpdateField,
    onSubmit,
    onCancel,
}) => {
    const { t } = useTranslation()

    const relationshipOptions = useMemo(
        () => [
            {
                value: '',
                label: t(
                    'ghi.employeePortal.selectRelationship',
                    'Select relationship'
                ),
            },
            ...RELATIONSHIP_OPTION_ENTRIES.map(([value, label]) => ({
                value,
                label,
            })),
        ],
        [t]
    )

    const genderOptions = useMemo(
        () => [
            {
                value: '',
                label: t('ghi.employeePortal.selectGender', 'Select gender'),
            },
            ...GENDER_OPTION_KEYS.map((opt) => ({
                value: opt.value,
                label: t(opt.labelKey, opt.labelFallback),
            })),
        ],
        [t]
    )

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0] || null
            onUpdateField('documentFile', file)
        },
        [onUpdateField]
    )

    return (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 dark:border-blue-900/50 dark:bg-blue-900/10">
            {/* Header */}
            <div className="mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('ghi.employeePortal.addDependent', 'Add Dependent')}
                </h3>
            </div>

            {/* Form fields */}
            <DependentFormFields
                formData={formData}
                errors={errors}
                isSubmitting={isSubmitting}
                relationshipOptions={relationshipOptions}
                genderOptions={genderOptions}
                onUpdateField={onUpdateField}
            />

            {/* Document Upload */}
            <div className="mt-4">
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t(
                        'ghi.employeePortal.supportingDocument',
                        'Supporting Document'
                    )}
                    <span className="ml-1 text-slate-400">
                        (
                        {t(
                            'ghi.employeePortal.supportingDocHint',
                            'Birth certificate, marriage certificate, etc.'
                        )}
                        )
                    </span>
                </label>
                <div
                    className={
                        'flex items-center gap-3 rounded-lg border border-dashed px-4 py-3 ' +
                        'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                    }
                >
                    <Upload className="h-5 w-5 text-slate-400" />
                    <div className="flex-1">
                        {formData.documentFile ? (
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                    {formData.documentFile.name}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateField('documentFile', null)
                                    }
                                    className="text-slate-400 hover:text-rose-500"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ) : (
                            <label className="cursor-pointer text-sm text-blue-600 hover:underline dark:text-blue-400">
                                {t(
                                    'ghi.employeePortal.chooseFile',
                                    'Choose file'
                                )}
                                <input
                                    type="file"
                                    className="hidden"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={handleFileChange}
                                    disabled={isSubmitting}
                                />
                            </label>
                        )}
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="mt-5 flex justify-end gap-3">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className={
                        'rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 ' +
                        'transition-colors hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                    }
                >
                    {t('common.cancel', 'Cancel')}
                </button>
                <button
                    type="button"
                    onClick={onSubmit}
                    disabled={isSubmitting}
                    className={
                        'flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium ' +
                        'text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 ' +
                        'dark:bg-blue-500 dark:hover:bg-blue-600'
                    }
                >
                    {isSubmitting && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {t('ghi.employeePortal.submitRequest', 'Submit Request')}
                </button>
            </div>
        </div>
    )
}
