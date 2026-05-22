/**
 * ContactModal - Modal for adding/editing broker contacts
 * Uses common UI form components for consistency
 */
import { Button, Modal, Select } from '@/components/ui'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { useLanguage } from '@/context/LanguageContext'
import type { BrokerContact } from '@/services/reinsurance/mockService'
import { Save, User, X } from 'lucide-react'
import type { ContactFormData } from './types'

interface ContactModalProps {
    isOpen: boolean
    brokerName: string
    editingContact: BrokerContact | null
    formData: ContactFormData
    formErrors: Record<string, string>
    isSaving: boolean
    existingContacts: BrokerContact[]
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof ContactFormData>(
        field: K,
        value: ContactFormData[K]
    ) => void
}

export const ContactModal = ({
    isOpen,
    brokerName,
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
            (!isEditing || contact.contactId !== editingContact?.contactId)
    )
    const canSetAsPrimary = !hasExistingPrimary || formData.isPrimary

    const contactTypeOptions = [
        {
            value: 'GENERAL',
            label: t(
                'reinsurance.pages.brokers.contactTypes.general',
                'General'
            ),
        },
        {
            value: 'ACCOUNTING',
            label: t(
                'reinsurance.pages.brokers.contactTypes.accounting',
                'Accounting'
            ),
        },
        {
            value: 'CLAIMS',
            label: t('reinsurance.pages.brokers.contactTypes.claims', 'Claims'),
        },
        {
            value: 'UNDERWRITING',
            label: t(
                'reinsurance.pages.brokers.contactTypes.underwriting',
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
                    ? t('reinsurance.pages.brokers.editContact', 'Edit Contact')
                    : t('reinsurance.pages.brokers.addContact', 'Add Contact')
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
                        'reinsurance.pages.brokers.contactFor',
                        'Contact for {{broker}}',
                        {
                            broker: brokerName,
                        }
                    )}
                </p>

                {/* Row 1: Contact Person & Contact Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.contactPerson',
                            'Contact Person'
                        )}
                        value={formData.contactPerson}
                        onChange={(e) =>
                            onUpdateField('contactPerson', e.target.value)
                        }
                        error={formErrors.contactPerson}
                        required
                        placeholder="Enter contact person name"
                    />
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.brokers.contactType',
                                'Contact Type'
                            )}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={formData.contactType}
                            onChange={(value) =>
                                onUpdateField(
                                    'contactType',
                                    value as ContactFormData['contactType']
                                )
                            }
                            options={contactTypeOptions}
                            error={formErrors.contactType}
                        />
                        {formErrors.contactType && (
                            <p className="mt-1 text-sm text-red-500">
                                {formErrors.contactType}
                            </p>
                        )}
                    </div>
                </div>

                {/* Row 2: Email */}
                <div className="grid grid-cols-1 gap-4">
                    <Input
                        label={t('reinsurance.pages.brokers.email', 'Email')}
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
                        label={t('reinsurance.pages.brokers.phone', 'Phone')}
                        type="tel"
                        value={formData.phone}
                        onChange={(e) =>
                            onUpdateField(
                                'phone',
                                handleNumericInput(e.target.value)
                            )
                        }
                        placeholder="e.g., 02212345678"
                        maxLength={15}
                    />
                    <Input
                        label={t('reinsurance.pages.brokers.mobile', 'Mobile')}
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
                        label={t('reinsurance.pages.brokers.fax', 'Fax')}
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

                {/* Row 4: Checkboxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <Checkbox
                        label={t(
                            'reinsurance.pages.brokers.markAsPrimary',
                            'Mark as Primary'
                        )}
                        description={
                            hasExistingPrimary && !formData.isPrimary
                                ? t(
                                      'reinsurance.pages.brokers.primaryContactExists',
                                      'A primary contact already exists. Uncheck the existing primary contact first.'
                                  )
                                : t(
                                      'reinsurance.pages.brokers.primaryContactDesc',
                                      'This contact will be used as the default contact for this broker'
                                  )
                        }
                        checked={formData.isPrimary}
                        onChange={(e) =>
                            onUpdateField('isPrimary', e.target.checked)
                        }
                        disabled={!canSetAsPrimary}
                    />
                    <Checkbox
                        label={t(
                            'reinsurance.pages.brokers.isActive',
                            'Active'
                        )}
                        description={t(
                            'reinsurance.pages.brokers.isActiveDesc',
                            'Set whether this contact is currently active'
                        )}
                        checked={formData.isActive}
                        onChange={(e) =>
                            onUpdateField('isActive', e.target.checked)
                        }
                    />
                </div>
            </div>
        </Modal>
    )
}

export type { ContactFormData }
