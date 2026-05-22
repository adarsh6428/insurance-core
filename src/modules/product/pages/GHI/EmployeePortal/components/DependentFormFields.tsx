import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type {
    IDependentFormData,
    IDependentFormErrors,
} from '../hooks/useDependentManagement'

// ============================================================================
// Types
// ============================================================================

interface ISelectOption {
    value: string
    label: string
}

interface IDependentFormFieldsProps {
    formData: IDependentFormData
    errors: IDependentFormErrors
    isSubmitting: boolean
    relationshipOptions: ISelectOption[]
    genderOptions: ISelectOption[]
    onUpdateField: (
        field: keyof IDependentFormData,
        value: string | File | null
    ) => void
}

// ============================================================================
// Constants
// ============================================================================

const getInputClassName = (hasError: boolean) =>
    'w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-blue-500 ' +
    'dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 ' +
    (hasError
        ? 'border-rose-300 dark:border-rose-600'
        : 'border-slate-200 dark:border-slate-600')

// ============================================================================
// Component
// ============================================================================

export const DependentFormFields: React.FC<IDependentFormFieldsProps> = ({
    formData,
    errors,
    isSubmitting,
    relationshipOptions,
    genderOptions,
    onUpdateField,
}) => {
    const { t } = useTranslation()

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Name */}
            <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.dependentName', 'Full Name')} *
                </label>
                <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => onUpdateField('name', e.target.value)}
                    placeholder={t(
                        'ghi.employeePortal.enterDependentName',
                        'Enter dependent name'
                    )}
                    className={getInputClassName(Boolean(errors.name))}
                    disabled={isSubmitting}
                />
                {errors.name && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {errors.name}
                    </p>
                )}
            </div>

            {/* Relationship */}
            <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.relationship', 'Relationship')} *
                </label>
                <select
                    value={formData.relationship}
                    onChange={(e) =>
                        onUpdateField('relationship', e.target.value)
                    }
                    className={getInputClassName(Boolean(errors.relationship))}
                    disabled={isSubmitting}
                >
                    {relationshipOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
                {errors.relationship && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {errors.relationship}
                    </p>
                )}
            </div>

            {/* Date of Birth */}
            <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.dateOfBirth', 'Date of Birth')} *
                </label>
                <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) =>
                        onUpdateField('dateOfBirth', e.target.value)
                    }
                    className={getInputClassName(Boolean(errors.dateOfBirth))}
                    disabled={isSubmitting}
                />
                {errors.dateOfBirth && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {errors.dateOfBirth}
                    </p>
                )}
            </div>

            {/* Gender */}
            <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.gender', 'Gender')} *
                </label>
                <select
                    value={formData.gender}
                    onChange={(e) => onUpdateField('gender', e.target.value)}
                    className={getInputClassName(Boolean(errors.gender))}
                    disabled={isSubmitting}
                >
                    {genderOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
                {errors.gender && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {errors.gender}
                    </p>
                )}
            </div>
        </div>
    )
}
