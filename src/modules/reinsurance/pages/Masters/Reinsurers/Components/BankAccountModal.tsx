/**
 * BankAccountModal - Modal for adding/editing reinsurer bank accounts
 * Uses common UI form components for consistency
 */
import { Button, Modal, Select } from '@/components/ui'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { useLanguage } from '@/context/LanguageContext'
import type { ReinsurerBankAccount } from '@/types/reinsurance'
import { Building2, Save, X } from 'lucide-react'
import type { ReinsurerBankAccountFormData } from './types'

interface BankAccountModalProps {
    isOpen: boolean
    reinsurerName: string
    editingAccount: ReinsurerBankAccount | null
    formData: ReinsurerBankAccountFormData
    formErrors: Record<string, string>
    isSaving: boolean
    existingAccounts: ReinsurerBankAccount[]
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof ReinsurerBankAccountFormData>(
        field: K,
        value: ReinsurerBankAccountFormData[K]
    ) => void
}

export const BankAccountModal = ({
    isOpen,
    reinsurerName,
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

    // Check if there's already a default account (excluding the current one being edited)
    const hasExistingDefault = existingAccounts.some(
        (acc) =>
            acc.isDefault &&
            (!isEditing || acc.accountNumber !== editingAccount?.accountNumber)
    )
    const canSetAsDefault = !hasExistingDefault || formData.isDefault

    const accountTypeOptions = [
        {
            value: 'SAVINGS',
            label: t(
                'reinsurance.pages.reinsurers.accountTypes.savings',
                'Savings'
            ),
        },
        {
            value: 'CURRENT',
            label: t(
                'reinsurance.pages.reinsurers.accountTypes.current',
                'Current'
            ),
        },
    ]

    const statusOptions = [
        { value: 'ACTIVE', label: t('reinsurance.common.active', 'Active') },
        {
            value: 'INACTIVE',
            label: t('reinsurance.common.inactive', 'Inactive'),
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
                          'reinsurance.pages.reinsurers.editBankAccount',
                          'Edit Bank Account'
                      )
                    : t(
                          'reinsurance.pages.reinsurers.addBankAccount',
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
                Add Bank Account
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'reinsurance.pages.reinsurers.bankAccountFor',
                        'Bank account for {{reinsurer}}',
                        {
                            reinsurer: reinsurerName,
                        }
                    )}
                </p>
                {/* Row 1: Account Type & Status */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.reinsurers.accountType',
                                'Account Type'
                            )}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={formData.accountType}
                            onChange={(value) =>
                                onUpdateField(
                                    'accountType',
                                    value as ReinsurerBankAccountFormData['accountType']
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
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.pages.reinsurers.status', 'Status')}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={formData.status}
                            onChange={(value) =>
                                onUpdateField(
                                    'status',
                                    value as ReinsurerBankAccountFormData['status']
                                )
                            }
                            options={statusOptions}
                            error={formErrors.status}
                        />
                        {formErrors.status && (
                            <p className="mt-1 text-sm text-red-500">
                                {formErrors.status}
                            </p>
                        )}
                    </div>
                </div>
                {/* Row 2: Bank Name & Branch */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.bankName',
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
                            'reinsurance.pages.reinsurers.branchName',
                            'Branch Name'
                        )}
                        value={formData.branchName}
                        onChange={(e) =>
                            onUpdateField('branchName', e.target.value)
                        }
                    />
                </div>
                {/* Row 3: Account Number & Account Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.accountNumber',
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
                            'reinsurance.pages.reinsurers.accountName',
                            'Account Name'
                        )}
                        value={formData.accountName}
                        onChange={(e) =>
                            onUpdateField('accountName', e.target.value)
                        }
                        error={formErrors.accountName}
                        required
                    />
                </div>
                {/* Row 4: SWIFT, IBAN, IFSC */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.swiftCode',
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
                        label={t('reinsurance.pages.reinsurers.iban', 'IBAN')}
                        value={formData.ibanNumber}
                        onChange={(e) =>
                            onUpdateField(
                                'ibanNumber',
                                e.target.value.toUpperCase()
                            )
                        }
                        className="font-mono"
                    />
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.ifscCode',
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
                        placeholder="e.g., SBIN0001234"
                        className="font-mono"
                    />
                </div>
                {/* Row 5: Checkbox */}
                <div className="pt-2">
                    <Checkbox
                        label={t(
                            'reinsurance.pages.reinsurers.markAsDefault',
                            'Mark as Default'
                        )}
                        description={
                            hasExistingDefault && !formData.isDefault
                                ? t(
                                      'reinsurance.pages.reinsurers.defaultAccountExists',
                                      'A default account already exists. Uncheck the existing default account first.'
                                  )
                                : t(
                                      'reinsurance.pages.reinsurers.defaultAccountDesc',
                                      'This account will be used as the default bank account for this reinsurer'
                                  )
                        }
                        checked={formData.isDefault}
                        onChange={(e) =>
                            onUpdateField('isDefault', e.target.checked)
                        }
                        disabled={!canSetAsDefault}
                    />
                </div>
            </div>
        </Modal>
    )
}
