/**
 * NominationEditForm Component (GTL)
 *
 * Add/edit nominee form with fields for name, DOB, relationship,
 * share %, contact details, and appointee info for minors.
 */
import { Save, X } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IGTLNomineeFormData } from '../hooks/useNominationManagement'

// ============================================================================
// Types
// ============================================================================

interface INominationEditFormProps {
    formData: IGTLNomineeFormData
    errors: Record<string, string | undefined>
    isSaving: boolean
    isNew: boolean
    onUpdateField: (field: keyof IGTLNomineeFormData, value: string) => void
    onSave: () => void
    onCancel: () => void
}

// ============================================================================
// Constants
// ============================================================================

const INPUT_CLASS =
    'w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-1 dark:bg-slate-800 dark:text-slate-100'

const RELATIONSHIP_OPTIONS = [
    'Spouse',
    'Son',
    'Daughter',
    'Father',
    'Mother',
    'Brother',
    'Sister',
    'Other',
]

// ============================================================================
// Component
// ============================================================================

export const NominationEditForm: React.FC<INominationEditFormProps> = ({
    formData,
    errors,
    isSaving,
    isNew,
    onUpdateField,
    onSave,
    onCancel,
}) => {
    const { t } = useTranslation()

    const fieldClass = (fieldName: string) =>
        INPUT_CLASS +
        ' ' +
        (errors[fieldName]
            ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500 dark:border-rose-600'
            : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500 dark:border-slate-600')

    return (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 dark:border-blue-900/50 dark:bg-blue-900/10">
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isNew
                    ? t('gtl.nomination.addNominee', 'Add Nominee')
                    : t('gtl.nomination.editNominee', 'Edit Nominee')}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Name */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t('gtl.nomination.name', 'Full Name')} *
                    </label>
                    <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => onUpdateField('name', e.target.value)}
                        placeholder={t(
                            'gtl.nomination.namePlaceholder',
                            'Enter nominee name'
                        )}
                        className={fieldClass('name')}
                    />
                    {errors.name && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.name}
                        </p>
                    )}
                </div>

                {/* Date of Birth */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t('gtl.nomination.dob', 'Date of Birth')} *
                    </label>
                    <input
                        type="date"
                        value={formData.dob}
                        onChange={(e) => onUpdateField('dob', e.target.value)}
                        className={fieldClass('dob')}
                    />
                    {errors.dob && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.dob}
                        </p>
                    )}
                </div>

                {/* Relationship */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t('gtl.nomination.relationship', 'Relationship')} *
                    </label>
                    <select
                        value={formData.relationship}
                        onChange={(e) =>
                            onUpdateField('relationship', e.target.value)
                        }
                        className={fieldClass('relationship')}
                    >
                        <option value="">
                            {t(
                                'gtl.nomination.selectRelationship',
                                'Select relationship'
                            )}
                        </option>
                        {RELATIONSHIP_OPTIONS.map((rel) => (
                            <option key={rel} value={rel}>
                                {rel}
                            </option>
                        ))}
                    </select>
                    {errors.relationship && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.relationship}
                        </p>
                    )}
                </div>

                {/* Share Percent */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t('gtl.nomination.sharePercent', 'Share %')} *
                    </label>
                    <input
                        type="number"
                        min="1"
                        max="100"
                        value={formData.sharePercent}
                        onChange={(e) =>
                            onUpdateField('sharePercent', e.target.value)
                        }
                        placeholder="0"
                        className={fieldClass('sharePercent')}
                    />
                    {errors.sharePercent && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.sharePercent}
                        </p>
                    )}
                </div>

                {/* Contact Number */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t('gtl.nomination.contactNumber', 'Contact Number')}
                    </label>
                    <input
                        type="tel"
                        value={formData.contactNumber}
                        onChange={(e) =>
                            onUpdateField('contactNumber', e.target.value)
                        }
                        placeholder="+91 XXXXX XXXXX"
                        className={fieldClass('contactNumber')}
                    />
                </div>

                {/* Email */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t('gtl.nomination.email', 'Email')}
                    </label>
                    <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => onUpdateField('email', e.target.value)}
                        placeholder="name@email.com"
                        className={fieldClass('email')}
                    />
                </div>

                {/* Appointee (for minors) */}
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.nomination.appointeeName',
                            'Appointee Name (if minor)'
                        )}
                    </label>
                    <input
                        type="text"
                        value={formData.appointeeName}
                        onChange={(e) =>
                            onUpdateField('appointeeName', e.target.value)
                        }
                        placeholder={t(
                            'gtl.nomination.appointeeNamePlaceholder',
                            'Required for minor nominees'
                        )}
                        className={fieldClass('appointeeName')}
                    />
                    {errors.appointeeName && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {errors.appointeeName}
                        </p>
                    )}
                </div>

                <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.nomination.appointeeRelationship',
                            'Appointee Relationship'
                        )}
                    </label>
                    <input
                        type="text"
                        value={formData.appointeeRelationship}
                        onChange={(e) =>
                            onUpdateField(
                                'appointeeRelationship',
                                e.target.value
                            )
                        }
                        placeholder={t(
                            'gtl.nomination.appointeeRelPlaceholder',
                            'e.g. Mother, Father'
                        )}
                        className={fieldClass('appointeeRelationship')}
                    />
                </div>
            </div>

            {/* Actions */}
            <div className="mt-4 flex justify-end gap-3">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onCancel}
                    disabled={isSaving}
                    icon={<X className="h-4 w-4" />}
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    size="sm"
                    onClick={onSave}
                    disabled={isSaving}
                    loading={isSaving}
                    icon={<Save className="h-4 w-4" />}
                    className="bg-blue-600! hover:bg-blue-700! dark:bg-blue-500! dark:hover:bg-blue-600!"
                >
                    {t('common.save', 'Save')}
                </Button>
            </div>
        </div>
    )
}
