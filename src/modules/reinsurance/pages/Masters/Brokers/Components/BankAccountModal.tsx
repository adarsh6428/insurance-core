/**
 * BankAccountModal - Modal for adding/editing broker bank accounts
 * Uses common UI form components for consistency
 */
import { Button, Modal, Select } from '@/components/ui'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { useLanguage } from '@/context/LanguageContext'
import type { BrokerBankAccount } from '@/services/reinsurance/mockService'
import { Building2, Save, X } from 'lucide-react'
import type { BankAccountFormData } from './types'

export type { BankAccountFormData }

interface BankAccountModalProps {
    isOpen: boolean
    brokerName: string
    editingAccount: BrokerBankAccount | null
    formData: BankAccountFormData
    formErrors: Record<string, string>
    isSaving: boolean
    existingAccounts: BrokerBankAccount[]
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof BankAccountFormData>(
        field: K,
        value: BankAccountFormData[K]
    ) => void
}

export const BankAccountModal = ({
    isOpen,
    brokerName,
    editingAccount,
    formData,
    formErrors,
    isSaving,
    existingAccounts,
    onClose,
    onSave,
    onUpdateField,
}: BankAccountModalProps) => {
    const { t } = useLanguage()
    const isEditing = !!editingAccount

    // Check if there's already a primary account (excluding the current one being edited)
    const hasExistingPrimary = existingAccounts.some(
        (acc) =>
            acc.isPrimary &&
            (!isEditing || acc.accountNumber !== editingAccount?.accountNumber)
    )
    const canSetAsPrimary = !hasExistingPrimary || formData.isPrimary

    const accountTypeOptions = [
        {
            value: 'COMMISSION',
            label: t(
                'reinsurance.pages.brokers.accountTypes.commission',
                'Commission'
            ),
        },
        {
            value: 'SETTLEMENT',
            label: t(
                'reinsurance.pages.brokers.accountTypes.settlement',
                'Settlement'
            ),
        },
        {
            value: 'PRIMARY',
            label: t(
                'reinsurance.pages.brokers.accountTypes.primary',
                'Primary'
            ),
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            closable={true}
            icon={<Building2 className="w-5 h-5 text-primary-600" />}
            title={
                isEditing
                    ? t(
                          'reinsurance.pages.brokers.editBankAccount',
                          'Edit Bank Account'
                      )
                    : t(
                          'reinsurance.pages.brokers.addBankAccount',
                          'Add Bank Account'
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
                        'reinsurance.pages.brokers.bankAccountFor',
                        'Bank account for {{broker}}',
                        { broker: brokerName }
                    )}
                </p>

                {/* Row 1: Account Type & Currency */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.brokers.accountType',
                                'Account Type'
                            )}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={formData.accountType}
                            onChange={(value) =>
                                onUpdateField(
                                    'accountType',
                                    value as BrokerBankAccount['accountType']
                                )
                            }
                            options={accountTypeOptions}
                            error={formErrors.accountType}
                        />
                        {formErrors.accountType && (
                            <p className="mt-1 text-sm text-red-500">
                                {formErrors.accountType}
                            </p>
                        )}
                    </div>
                    Add Bank Account
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.currency',
                            'Currency'
                        )}
                        value={formData.currency}
                        onChange={(e) =>
                            onUpdateField(
                                'currency',
                                e.target.value.toUpperCase()
                            )
                        }
                        placeholder="USD, INR, EUR"
                        maxLength={3}
                        error={formErrors.currency}
                        required
                    />
                </div>

                {/* Row 2: Bank Name & Branch */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.bankName',
                            'Bank Name'
                        )}
                        value={formData.bankName}
                        onChange={(e) =>
                            onUpdateField('bankName', e.target.value)
                        }
                        error={formErrors.bankName}
                        required
                    />
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.branchName',
                            'Branch Name'
                        )}
                        value={formData.branchName}
                        onChange={(e) =>
                            onUpdateField('branchName', e.target.value)
                        }
                    />
                </div>

                {/* Row 3: Account Number & Holder Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.accountNumber',
                            'Account Number'
                        )}
                        value={formData.accountNumber}
                        onChange={(e) =>
                            onUpdateField('accountNumber', e.target.value)
                        }
                        error={formErrors.accountNumber}
                        required
                        className="font-mono"
                    />
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.accountHolder',
                            'Account Holder Name'
                        )}
                        value={formData.accountHolderName}
                        onChange={(e) =>
                            onUpdateField('accountHolderName', e.target.value)
                        }
                        error={formErrors.accountHolderName}
                        required
                    />
                </div>

                {/* Row 4: IFSC, SWIFT, IBAN */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.ifscCode',
                            'IFSC Code'
                        )}
                        value={formData.ifscCode}
                        onChange={(e) =>
                            onUpdateField(
                                'ifscCode',
                                e.target.value.toUpperCase()
                            )
                        }
                        maxLength={11}
                        className="font-mono"
                    />
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.swiftCode',
                            'SWIFT Code'
                        )}
                        value={formData.swiftCode}
                        onChange={(e) =>
                            onUpdateField(
                                'swiftCode',
                                e.target.value.toUpperCase()
                            )
                        }
                        maxLength={11}
                        className="font-mono"
                    />
                    <Input
                        label={t('reinsurance.pages.brokers.iban', 'IBAN')}
                        value={formData.iban}
                        onChange={(e) =>
                            onUpdateField('iban', e.target.value.toUpperCase())
                        }
                        className="font-mono"
                    />
                </div>

                {/* Row 5: Checkboxes */}
                <div className="space-y-3 pt-2">
                    <Checkbox
                        label={t(
                            'reinsurance.pages.brokers.markAsPrimary',
                            'Mark as Primary'
                        )}
                        description={
                            hasExistingPrimary && !formData.isPrimary
                                ? t(
                                      'reinsurance.pages.brokers.primaryAccountExists',
                                      'A primary account already exists. Uncheck the existing primary account first.'
                                  )
                                : t(
                                      'reinsurance.pages.brokers.primaryAccountDesc',
                                      'This account will be used as the primary bank account for this broker'
                                  )
                        }
                        checked={formData.isPrimary}
                        onChange={(e) =>
                            onUpdateField('isPrimary', e.target.checked)
                        }
                        disabled={!canSetAsPrimary}
                    />
                    <Checkbox
                        label={t('reinsurance.common.active', 'Active')}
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
