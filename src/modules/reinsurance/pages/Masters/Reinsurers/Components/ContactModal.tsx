/**
 * ContactModal - Modal for adding/editing reinsurer contacts
 * Uses common UI form components for consistency
 */
import { Button, Modal, Select } from '@/components/ui'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { useLanguage } from '@/context/LanguageContext'
import type { ReinsurerContact } from '@/types/reinsurance'
import { Save, User, X } from 'lucide-react'
import type { ReinsurerContactFormData } from './types'

interface ContactModalProps {
    isOpen: boolean
    reinsurerName: string
    editingContact: ReinsurerContact | null
    formData: ReinsurerContactFormData
    formErrors: Record<string, string>
    isSaving: boolean
    existingContacts: ReinsurerContact[]
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof ReinsurerContactFormData>(
        field: K,
        value: ReinsurerContactFormData[K]
    ) => void
}

export const ContactModal = ({
    isOpen,
    reinsurerName,
    editingContact,
    formData,
    formErrors,
    isSaving,
    existingContacts,
    onClose,
    onSave,
    onUpdateField,
}: ContactModalProps) => {
    const { t } = useLanguage()
    const isEditing = !!editingContact

    // Helper to filter non-numeric characters
    const handleNumericInput = (value: string, maxLength?: number): string => {
        const numericValue = value.replace(/\D/g, '')
        return maxLength ? numericValue.slice(0, maxLength) : numericValue
    }

    // Check if there's already a primary contact (excluding the current one being edited)
    const hasExistingPrimary = existingContacts.some(
        (contact) =>
            contact.isPrimary &&
            (!isEditing || contact.email !== editingContact?.email)
    )
    const canSetAsPrimary = !hasExistingPrimary || formData.isPrimary

    const addressTypeOptions = [
        {
            value: 'GENERAL',
            label: t(
                'reinsurance.pages.reinsurers.contactTypes.general',
                'General'
            ),
        },
        {
            value: 'ACCOUNTING',
            label: t(
                'reinsurance.pages.reinsurers.contactTypes.accounting',
                'Accounting'
            ),
        },
        {
            value: 'CLAIMS',
            label: t(
                'reinsurance.pages.reinsurers.contactTypes.claims',
                'Claims'
            ),
        },
        {
            value: 'UNDERWRITING',
            label: t(
                'reinsurance.pages.reinsurers.contactTypes.underwriting',
                'Underwriting'
            ),
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            closable={true}
            icon={<User className="w-5 h-5 text-primary-600" />}
            title={
                isEditing
                    ? t(
                          'reinsurance.pages.reinsurers.editContact',
                          'Edit Contact'
                      )
                    : t(
                          'reinsurance.pages.reinsurers.addContact',
                          'Add Contact'
                      )
            }
            size="lg"
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                        icon={<X />}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onSave}
                        loading={isSaving}
                        icon={<Save />}
                    >
                        {isEditing
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-5">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'reinsurance.pages.reinsurers.contactFor',
                        'Contact for {{reinsurer}}',
                        {
                            reinsurer: reinsurerName,
                        }
                    )}
                </p>

                {/* Row 1: Contact Person & Contact Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.contactPerson',
                            'Contact Person'
                        )}
                        value={formData.contactPersonName}
                        onChange={(e) =>
                            onUpdateField('contactPersonName', e.target.value)
                        }
                        error={formErrors.contactPersonName}
                        required
                        placeholder="Enter contact person name"
                    />
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.reinsurers.addressType',
                                'Contact Type'
                            )}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={formData.addressType}
                            onChange={(value) =>
                                onUpdateField(
                                    'addressType',
                                    value as ReinsurerContactFormData['addressType']
                                )
                            }
                            options={addressTypeOptions}
                            error={formErrors.addressType}
                        />
                        {formErrors.addressType && (
                            <p className="mt-1 text-sm text-red-500">
                                {formErrors.addressType}
                            </p>
                        )}
                    </div>
                </div>

                {/* Row 2: Designation & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.designation',
                            'Designation'
                        )}
                        value={formData.designation}
                        onChange={(e) =>
                            onUpdateField('designation', e.target.value)
                        }
                        placeholder="e.g., Manager, Director"
                    />
                    <Input
                        label={t('reinsurance.pages.reinsurers.email', 'Email')}
                        type="email"
                        value={formData.email}
                        onChange={(e) => onUpdateField('email', e.target.value)}
                        error={formErrors.email}
                        required
                        placeholder="email@example.com"
                    />
                </div>

                {/* Row 3: Phone Numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.telephone',
                            'Telephone'
                        )}
                        type="tel"
                        value={formData.telephone}
                        onChange={(e) =>
                            onUpdateField(
                                'telephone',
                                handleNumericInput(e.target.value)
                            )
                        }
                        placeholder="e.g., 02212345678"
                        maxLength={15}
                    />
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.mobile',
                            'Mobile'
                        )}
                        type="tel"
                        value={formData.mobile}
                        onChange={(e) =>
                            onUpdateField(
                                'mobile',
                                handleNumericInput(e.target.value, 10)
                            )
                        }
                        required
                        error={formErrors.mobile}
                        placeholder="e.g., 9876543210"
                        maxLength={10}
                    />
                    <Input
                        label={t('reinsurance.pages.reinsurers.fax', 'Fax')}
                        type="tel"
                        value={formData.fax}
                        onChange={(e) =>
                            onUpdateField(
                                'fax',
                                handleNumericInput(e.target.value)
                            )
                        }
                        placeholder="e.g., 02212345679"
                        maxLength={15}
                    />
                </div>

                {/* Row 4: Checkbox */}
                <div className="pt-2">
                    <Checkbox
                        label={t(
                            'reinsurance.pages.reinsurers.markAsPrimary',
                            'Mark as Primary'
                        )}
                        description={
                            hasExistingPrimary && !formData.isPrimary
                                ? t(
                                      'reinsurance.pages.reinsurers.primaryContactExists',
                                      'A primary contact already exists. Uncheck the existing primary contact first.'
                                  )
                                : t(
                                      'reinsurance.pages.reinsurers.primaryContactDesc',
                                      'This contact will be used as the default contact for this reinsurer'
                                  )
                        }
                        checked={formData.isPrimary}
                        onChange={(e) =>
                            onUpdateField('isPrimary', e.target.checked)
                        }
                        disabled={!canSetAsPrimary}
                    />
                </div>
            </div>
        </Modal>
    )
}
