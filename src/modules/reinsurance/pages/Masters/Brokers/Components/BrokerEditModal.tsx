/**
 * BrokerEditModal - Modal for creating/editing broker details
 * Aligned with Reinsurance_MS API structure
 * Bank Accounts and Contacts sections are inline (no separate modals)
 */
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui'
import {
    FormField,
    FormSection,
    Input,
    Select,
    Textarea,
} from '@/components/ui/form-inputs'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { useLanguage } from '@/context/LanguageContext'
import { useCountryOptions } from '@/hooks/queries/useCountryOptions'
import { useCurrencyOptions } from '@/hooks/queries/useCurrencyOptions'
import type { Broker } from '@/types/reinsurance'
import type {
    BrokerBankAccount,
    BrokerContact,
} from '@/services/reinsurance/mockService'
import {
    Building2,
    Check,
    MapPin,
    Pencil,
    Plus,
    Save,
    Shield,
    Trash2,
    User,
    Users,
} from 'lucide-react'
import { CompactDatePicker } from '../../../shared'
import type {
    BrokerFormData,
    PendingBankAccount,
    PendingContact,
} from './types'

interface BrokerEditModalProps {
    isOpen: boolean
    broker: Broker | null
    formData: BrokerFormData
    formErrors: Record<string, string>
    isSaving: boolean
    bankAccounts: BrokerBankAccount[]
    isLoadingBankAccounts: boolean
    contacts: BrokerContact[]
    isLoadingContacts: boolean
    onClose: () => void
    onSave: (
        pendingBankList: PendingBankAccount[],
        pendingContactList: PendingContact[]
    ) => void
    onUpdateField: <K extends keyof BrokerFormData>(
        field: K,
        value: BrokerFormData[K]
    ) => void
    onSaveBankAccount: (
        brokerCode: string,
        bankData: {
            accountId?: number
            accountType: string
            bankName: string
            branchName: string
            accountNumber: string
            accountHolderName: string
            ifscCode: string
            swiftCode: string
            iban: string
            isPrimary: boolean
        }
    ) => Promise<boolean>
    onDeleteBankAccount: (account: BrokerBankAccount) => void
    onSaveContact: (
        brokerCode: string,
        contactData: {
            contactId?: number
            contactType: string
            contactPerson: string
            email: string
            phone: string
            mobile: string
            fax: string
            isPrimary: boolean
        }
    ) => Promise<boolean>
    onDeleteContact: (contact: BrokerContact) => void
}

export const BrokerEditModal = ({
    isOpen,
    broker,
    formData,
    formErrors,
    isSaving,
    bankAccounts,
    isLoadingBankAccounts,
    contacts,
    isLoadingContacts,
    onClose,
    onSave,
    onUpdateField,
    onSaveBankAccount,
    onDeleteBankAccount,
    onSaveContact,
    onDeleteContact,
}: BrokerEditModalProps) => {
    const { t } = useLanguage()
    const isEditMode = !!broker
    const { dropdownOptions: currencyOptions } = useCurrencyOptions()
    const { dropdownOptions: countryOptions } = useCountryOptions()

    const [activeTab, setActiveTab] = useState('basic')
    const [pendingBankList, setPendingBankList] = useState<
        PendingBankAccount[]
    >([])
    const [pendingContactList, setPendingContactList] = useState<
        PendingContact[]
    >([])

    // Reset tabs and pending lists when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            setActiveTab('basic')
            setPendingBankList([])
            setPendingContactList([])
        }
    }, [isOpen])

    // Scroll to first error field when validation fails
    useEffect(() => {
        if (Object.keys(formErrors).length > 0) {
            setTimeout(() => {
                const errorElement = document.querySelector(
                    '.text-red-500, .text-red-600, [class*="border-red"]'
                )
                if (errorElement) {
                    errorElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                    })
                }
            }, 100)
        }
    }, [formErrors])

    const handleSave = () => {
        onSave(pendingBankList, pendingContactList)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('reinsurance.pages.brokers.editBroker', 'Edit Broker')
                    : t('reinsurance.pages.brokers.addNew', 'Add Broker')
            }
            icon={<Users className="w-5 h-5" />}
            size="xl"
            className="h-[85vh]"
            closeOnBackdropClick={false}
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={isSaving}
                        icon={<Save />}
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div>
                <Tabs
                    tabs={[
                        { id: 'basic', label: 'Basic Details' },
                        { id: 'bank', label: 'Bank Accounts' },
                        { id: 'contacts', label: 'Contacts' },
                    ]}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="pills"
                    size="sm"
                    className="mb-4"
                />

                {activeTab === 'basic' && (
                    <div className="space-y-4">
                        <BasicInfoSection
                            formData={formData}
                            formErrors={formErrors}
                            isEditMode={isEditMode}
                            onUpdateField={onUpdateField}
                            currencyOptions={currencyOptions}
                        />
                        <TaxIdentificationSection
                            formData={formData}
                            formErrors={formErrors}
                            onUpdateField={onUpdateField}
                            countryOptions={countryOptions}
                        />
                        <AddressSection
                            formData={formData}
                            formErrors={formErrors}
                            onUpdateField={onUpdateField}
                            countryOptions={countryOptions}
                        />
                        <LicenseSection
                            formData={formData}
                            onUpdateField={onUpdateField}
                        />
                    </div>
                )}

                {activeTab === 'bank' && (
                    <BankDetailsTab
                        isEditMode={isEditMode}
                        brokerCode={formData.brokerCode}
                        bankAccounts={bankAccounts}
                        isLoading={isLoadingBankAccounts}
                        pendingBankList={pendingBankList}
                        onAddPending={(bank) =>
                            setPendingBankList([...pendingBankList, bank])
                        }
                        onRemovePending={(tempId) =>
                            setPendingBankList(
                                pendingBankList.filter(
                                    (b) => b.tempId !== tempId
                                )
                            )
                        }
                        onUpdatePending={(tempId, updated) =>
                            setPendingBankList(
                                pendingBankList.map((b) =>
                                    b.tempId === tempId ? updated : b
                                )
                            )
                        }
                        onSave={onSaveBankAccount}
                        onDelete={onDeleteBankAccount}
                    />
                )}

                {activeTab === 'contacts' && (
                    <ContactsTab
                        isEditMode={isEditMode}
                        brokerCode={formData.brokerCode}
                        contacts={contacts}
                        isLoading={isLoadingContacts}
                        pendingContactList={pendingContactList}
                        onAddPending={(contact) =>
                            setPendingContactList([
                                ...pendingContactList,
                                contact,
                            ])
                        }
                        onRemovePending={(tempId) =>
                            setPendingContactList(
                                pendingContactList.filter(
                                    (c) => c.tempId !== tempId
                                )
                            )
                        }
                        onUpdatePending={(tempId, updated) =>
                            setPendingContactList(
                                pendingContactList.map((c) =>
                                    c.tempId === tempId ? updated : c
                                )
                            )
                        }
                        onSave={onSaveContact}
                        onDelete={onDeleteContact}
                    />
                )}
            </div>
        </Modal>
    )
}

// ============================================================================
// FORM SECTIONS
// ============================================================================

interface BasicInfoSectionProps {
    formData: BrokerFormData
    formErrors: Record<string, string>
    isEditMode: boolean
    onUpdateField: <K extends keyof BrokerFormData>(
        field: K,
        value: BrokerFormData[K]
    ) => void
    currencyOptions: { value: string; label: string }[]
}

const BasicInfoSection = ({
    formData,
    formErrors,
    isEditMode,
    onUpdateField,
    currencyOptions,
}: BasicInfoSectionProps) => {
    const { t } = useLanguage()

    return (
        <FormSection
            step={1}
            icon={<Users />}
            title={t(
                'reinsurance.pages.brokers.basicInfo',
                'Basic Information'
            )}
            subtitle="Broker identification details"
            theme="blue"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <Input
                    label={t('reinsurance.common.code', 'Code')}
                    value={formData.brokerCode}
                    onChange={(e) =>
                        onUpdateField(
                            'brokerCode',
                            e.target.value.toUpperCase()
                        )
                    }
                    error={formErrors.brokerCode}
                    disabled={isEditMode}
                    placeholder="e.g., GUYCAR"
                    required
                    size="sm"
                />
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('reinsurance.pages.brokers.currency', 'Currency')}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.currency}
                        onChange={(value: SelectValue | SelectValue[]) =>
                            onUpdateField('currency', value as string)
                        }
                        error={formErrors.currency}
                        options={currencyOptions}
                        size="sm"
                    />
                </div>
                <div className="lg:col-span-3 sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.brokerName',
                            'Broker Name'
                        )}
                        value={formData.brokerName}
                        onChange={(e) =>
                            onUpdateField('brokerName', e.target.value)
                        }
                        error={formErrors.brokerName}
                        placeholder="e.g., Guy Carpenter & Company"
                        required
                        size="sm"
                    />
                </div>
                <div className="lg:col-span-3 sm:col-span-2">
                    <Textarea
                        label={t('reinsurance.common.remarks', 'Remarks')}
                        value={formData.remarks}
                        onChange={(e) =>
                            onUpdateField('remarks', e.target.value)
                        }
                        placeholder="Additional notes about the broker..."
                        rows={2}
                    />
                </div>
            </div>
        </FormSection>
    )
}

interface TaxIdentificationSectionProps {
    formData: BrokerFormData
    formErrors: Record<string, string>
    onUpdateField: <K extends keyof BrokerFormData>(
        field: K,
        value: BrokerFormData[K]
    ) => void
    countryOptions: {
        value: string
        label: string
        description?: string
        descriptionClassName?: string
    }[]
}

const TaxIdentificationSection = ({
    formData,
    formErrors,
    onUpdateField,
    countryOptions,
}: TaxIdentificationSectionProps) => {
    const { t } = useLanguage()

    return (
        <FormSection
            step={2}
            icon={<Shield />}
            title={t(
                'reinsurance.pages.brokers.taxInfo',
                'Tax & Identification'
            )}
            subtitle="Tax registration details"
            theme="violet"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.brokers.countryForTaxation',
                            'Country For Taxation'
                        )}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.taxCountryCode}
                        onChange={(value: SelectValue | SelectValue[]) =>
                            onUpdateField('taxCountryCode', value as string)
                        }
                        error={formErrors.taxCountryCode}
                        options={countryOptions}
                        size="sm"
                        searchable
                    />
                </div>
                <Input
                    label={t('reinsurance.pages.brokers.gstNo', 'GST Number')}
                    value={formData.gstNo}
                    onChange={(e) =>
                        onUpdateField('gstNo', e.target.value.toUpperCase())
                    }
                    placeholder="29XXXXX1234X1Z5"
                    maxLength={15}
                    error={formErrors.gstNo}
                    required
                    size="sm"
                />
                <Input
                    label={t('reinsurance.pages.brokers.panNo', 'PAN Number')}
                    value={formData.panNo}
                    onChange={(e) =>
                        onUpdateField('panNo', e.target.value.toUpperCase())
                    }
                    placeholder="XXXXX1234X"
                    maxLength={10}
                    error={formErrors.panNo}
                    required
                    size="sm"
                />
                <Input
                    label={t('reinsurance.pages.brokers.tanNo', 'TAN Number')}
                    value={formData.tanNo}
                    onChange={(e) =>
                        onUpdateField('tanNo', e.target.value.toUpperCase())
                    }
                    placeholder="XXXXX12345"
                    maxLength={10}
                    error={formErrors.tanNo}
                    required
                    size="sm"
                />
            </div>
        </FormSection>
    )
}

interface AddressSectionProps {
    formData: BrokerFormData
    formErrors: Record<string, string>
    onUpdateField: <K extends keyof BrokerFormData>(
        field: K,
        value: BrokerFormData[K]
    ) => void
    countryOptions: {
        value: string
        label: string
        description?: string
        descriptionClassName?: string
    }[]
}

const AddressSection = ({
    formData,
    formErrors,
    onUpdateField,
    countryOptions,
}: AddressSectionProps) => {
    const { t } = useLanguage()

    return (
        <FormSection
            step={3}
            icon={<MapPin />}
            title={t(
                'reinsurance.pages.brokers.addressInfo',
                'Registered Address'
            )}
            subtitle="Registered office address"
            theme="amber"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.addressLine1',
                            'Address Line 1'
                        )}
                        value={formData.addressLine1}
                        onChange={(e) =>
                            onUpdateField('addressLine1', e.target.value)
                        }
                        placeholder="Street address, building name"
                        error={formErrors.addressLine1}
                        required
                        size="sm"
                    />
                </div>
                <div className="sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.pages.brokers.addressLine2',
                            'Address Line 2'
                        )}
                        value={formData.addressLine2}
                        onChange={(e) =>
                            onUpdateField('addressLine2', e.target.value)
                        }
                        placeholder="Area, landmark (optional)"
                        size="sm"
                    />
                </div>
                <Input
                    label={t('reinsurance.pages.brokers.cityName', 'City')}
                    value={formData.cityName}
                    onChange={(e) => onUpdateField('cityName', e.target.value)}
                    placeholder="e.g., Mumbai"
                    error={formErrors.cityName}
                    required
                    size="sm"
                />
                <Input
                    label={t(
                        'reinsurance.pages.brokers.stateName',
                        'State/Province'
                    )}
                    value={formData.stateName}
                    onChange={(e) => onUpdateField('stateName', e.target.value)}
                    placeholder="e.g., Maharashtra"
                    error={formErrors.stateName}
                    required
                    size="sm"
                />
                <Input
                    label={t(
                        'reinsurance.pages.brokers.pinCode',
                        'PIN/ZIP Code'
                    )}
                    value={formData.pinCode}
                    onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '')
                        if (value.length <= 6) onUpdateField('pinCode', value)
                    }}
                    placeholder="e.g., 400001"
                    maxLength={6}
                    error={formErrors.pinCode}
                    required
                    size="sm"
                />
                <FormField
                    label={t(
                        'reinsurance.pages.brokers.countryName',
                        'Country'
                    )}
                    required
                    error={formErrors.countryCode}
                >
                    <Select
                        value={formData.countryCode}
                        onChange={(value: SelectValue | SelectValue[]) => {
                            const code = value as string
                            onUpdateField('countryCode', code)
                            const selected = countryOptions.find(
                                (c) => c.value === code
                            )
                            if (selected)
                                onUpdateField('countryName', selected.label)
                        }}
                        error={formErrors.countryCode}
                        options={countryOptions}
                        size="sm"
                        searchable
                    />
                </FormField>
            </div>
        </FormSection>
    )
}

interface LicenseSectionProps {
    formData: BrokerFormData
    onUpdateField: <K extends keyof BrokerFormData>(
        field: K,
        value: BrokerFormData[K]
    ) => void
}

const LicenseSection = ({ formData, onUpdateField }: LicenseSectionProps) => {
    const { t } = useLanguage()

    return (
        <FormSection
            step={4}
            icon={<Shield />}
            title={t(
                'reinsurance.pages.brokers.licenseInfo',
                'License Information'
            )}
            subtitle="Regulatory license details"
            theme="emerald"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.tables.headers.license',
                            'License Number'
                        )}
                        value={formData.licenseNumber}
                        onChange={(e) =>
                            onUpdateField('licenseNumber', e.target.value)
                        }
                        placeholder="e.g., IRDAI/BROKER/2024/12345"
                        size="sm"
                    />
                </div>
                <CompactDatePicker
                    label={t(
                        'reinsurance.pages.brokers.licenseValidFrom',
                        'Valid From'
                    )}
                    value={formData.licenseValidFrom}
                    onChange={(value) =>
                        onUpdateField('licenseValidFrom', value)
                    }
                />
                <CompactDatePicker
                    label={t(
                        'reinsurance.pages.brokers.licenseValidTo',
                        'Valid To'
                    )}
                    value={formData.licenseValidTo}
                    onChange={(value) => onUpdateField('licenseValidTo', value)}
                />
            </div>
        </FormSection>
    )
}

// ============================================================================
// BANK DETAILS TAB
// ============================================================================

interface BankDetailsTabProps {
    isEditMode: boolean
    brokerCode: string
    bankAccounts: BrokerBankAccount[]
    isLoading: boolean
    pendingBankList: PendingBankAccount[]
    onAddPending: (bank: PendingBankAccount) => void
    onRemovePending: (tempId: string) => void
    onUpdatePending: (tempId: string, bank: PendingBankAccount) => void
    onSave: (
        brokerCode: string,
        bankData: {
            accountId?: number
            accountType: string
            bankName: string
            branchName: string
            accountNumber: string
            accountHolderName: string
            ifscCode: string
            swiftCode: string
            iban: string
            isPrimary: boolean
        }
    ) => Promise<boolean>
    onDelete: (account: BrokerBankAccount) => void
}

const BankDetailsTab = ({
    isEditMode,
    brokerCode,
    bankAccounts,
    isLoading,
    pendingBankList,
    onAddPending,
    onRemovePending,
    onUpdatePending,
    onSave,
    onDelete,
}: BankDetailsTabProps) => {
    const [showForm, setShowForm] = useState(false)
    const [editingTempId, setEditingTempId] = useState<string | null>(null)
    const [editingAccountId, setEditingAccountId] = useState<number | null>(
        null
    )
    const [isSaving, setIsSaving] = useState(false)
    const [form, setForm] = useState({
        accountType: 'PRIMARY' as BrokerBankAccount['accountType'],
        bankName: '',
        branchName: '',
        accountNumber: '',
        accountHolderName: '',
        ifscCode: '',
        swiftCode: '',
        iban: '',
        isPrimary: false,
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const emptyForm = {
        accountType: 'PRIMARY' as BrokerBankAccount['accountType'],
        bankName: '',
        branchName: '',
        accountNumber: '',
        accountHolderName: '',
        ifscCode: '',
        swiftCode: '',
        iban: '',
        isPrimary: false,
    }

    const resetForm = () => {
        setForm(emptyForm)
        setErrors({})
        setShowForm(false)
        setEditingTempId(null)
        setEditingAccountId(null)
    }

    const updateField = <K extends keyof typeof form>(
        key: K,
        value: (typeof form)[K]
    ) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => {
            const n = { ...prev }
            delete n[key]
            return n
        })
    }

    const validate = (): boolean => {
        const e: Record<string, string> = {}
        if (!form.bankName.trim()) e.bankName = 'This field is required'
        if (!form.accountNumber.trim())
            e.accountNumber = 'This field is required'
        if (!form.accountHolderName.trim())
            e.accountHolderName = 'This field is required'
        // IFSC validation: 4 letters + 0 + 6 alphanumeric (e.g., SBIN0001234)
        if (form.ifscCode.trim()) {
            const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/
            if (!ifscRegex.test(form.ifscCode.trim().toUpperCase())) {
                e.ifscCode = 'Invalid IFSC format (e.g., SBIN0001234)'
            }
        }
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSaveClick = async () => {
        if (!validate()) return
        if (isEditMode) {
            setIsSaving(true)
            const ok = await onSave(brokerCode, {
                ...(editingAccountId ? { accountId: editingAccountId } : {}),
                ...form,
            })
            setIsSaving(false)
            if (ok) resetForm()
        } else {
            if (editingTempId) {
                onUpdatePending(editingTempId, {
                    ...form,
                    tempId: editingTempId,
                })
            } else {
                onAddPending({ ...form, tempId: crypto.randomUUID() })
            }
            resetForm()
        }
    }

    const handleEditExisting = (bank: BrokerBankAccount) => {
        setForm({
            accountType: bank.accountType,
            bankName: bank.bankName,
            branchName: bank.branchName || '',
            accountNumber: bank.accountNumber,
            accountHolderName: bank.accountHolderName,
            ifscCode: bank.ifscCode || '',
            swiftCode: bank.swiftCode || '',
            iban: bank.iban || '',
            isPrimary: bank.isPrimary,
        })
        setEditingAccountId(bank.accountId)
        setEditingTempId(null)
        setErrors({})
        setShowForm(true)
    }

    const handleEditPending = (bank: PendingBankAccount) => {
        setForm({
            accountType: bank.accountType,
            bankName: bank.bankName,
            branchName: bank.branchName,
            accountNumber: bank.accountNumber,
            accountHolderName: bank.accountHolderName,
            ifscCode: bank.ifscCode,
            swiftCode: bank.swiftCode,
            iban: bank.iban,
            isPrimary: bank.isPrimary,
        })
        setEditingTempId(bank.tempId)
        setEditingAccountId(null)
        setErrors({})
        setShowForm(true)
    }

    const accountTypeOptions = [
        { value: 'PRIMARY', label: 'Primary' },
        { value: 'COMMISSION', label: 'Commission' },
        { value: 'SETTLEMENT', label: 'Settlement' },
    ]

    const rows = isEditMode ? bankAccounts : pendingBankList

    // Check if there's already a primary account (excluding the one being edited)
    const hasPrimaryAccount = isEditMode
        ? bankAccounts.some(
              (bank) => bank.isPrimary && bank.accountId !== editingAccountId
          )
        : pendingBankList.some(
              (bank) => bank.isPrimary && bank.tempId !== editingTempId
          )

    // Show primary checkbox only if no other primary exists, or if editing the current primary
    const showPrimaryCheckbox = !hasPrimaryAccount || form.isPrimary

    return (
        <FormSection
            step={1}
            icon={<Building2 />}
            title="Bank Accounts"
            subtitle="Broker bank account information"
            theme="emerald"
            compact
        >
            <div className="space-y-4">
                {showForm && (
                    <div className="border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-2.5 space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Account Type{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    value={form.accountType}
                                    onChange={(v) =>
                                        updateField(
                                            'accountType',
                                            v as BrokerBankAccount['accountType']
                                        )
                                    }
                                    options={accountTypeOptions}
                                    size="sm"
                                />
                            </div>
                            <Input
                                label="Bank Name"
                                value={form.bankName}
                                onChange={(e) =>
                                    updateField('bankName', e.target.value)
                                }
                                required
                                error={errors.bankName}
                                size="sm"
                            />
                            <Input
                                label="Branch Name"
                                value={form.branchName}
                                onChange={(e) =>
                                    updateField('branchName', e.target.value)
                                }
                                size="sm"
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <Input
                                label="Account Number"
                                value={form.accountNumber}
                                onChange={(e) =>
                                    updateField('accountNumber', e.target.value)
                                }
                                required
                                error={errors.accountNumber}
                                size="sm"
                            />
                            <Input
                                label="Account Holder"
                                value={form.accountHolderName}
                                onChange={(e) =>
                                    updateField(
                                        'accountHolderName',
                                        e.target.value
                                    )
                                }
                                required
                                error={errors.accountHolderName}
                                size="sm"
                            />
                            <div />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <Input
                                label="IFSC Code"
                                value={form.ifscCode}
                                onChange={(e) =>
                                    updateField(
                                        'ifscCode',
                                        e.target.value
                                            .toUpperCase()
                                            .slice(0, 11)
                                    )
                                }
                                error={errors.ifscCode}
                                placeholder="e.g., SBIN0001234"
                                maxLength={11}
                                size="sm"
                            />
                            <Input
                                label="SWIFT Code"
                                value={form.swiftCode}
                                onChange={(e) =>
                                    updateField('swiftCode', e.target.value)
                                }
                                size="sm"
                            />
                            <Input
                                label="IBAN"
                                value={form.iban}
                                onChange={(e) =>
                                    updateField('iban', e.target.value)
                                }
                                size="sm"
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            {showPrimaryCheckbox ? (
                                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.isPrimary}
                                        onChange={(e) =>
                                            updateField(
                                                'isPrimary',
                                                e.target.checked
                                            )
                                        }
                                        className="w-3 h-3 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                                    />
                                    Set as primary
                                </label>
                            ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                                    Primary account already exists
                                </span>
                            )}
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="h-7 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveClick}
                                    disabled={isSaving}
                                    className="h-7 px-2.5 text-xs rounded-lg bg-primary-500 hover:bg-primary-600 text-white flex items-center gap-1 transition-colors disabled:opacity-60"
                                >
                                    <Save className="w-3 h-3" />
                                    {isSaving
                                        ? 'Saving...'
                                        : editingAccountId || editingTempId
                                          ? 'Update'
                                          : 'Add'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {isLoading ? (
                    <p className="text-xs text-slate-400 text-center py-3">
                        Loading...
                    </p>
                ) : rows.length > 0 ? (
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                <tr>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Bank Name
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Account No.
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Type
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Holder
                                    </th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {isEditMode
                                    ? bankAccounts.map((bank) => (
                                          <tr
                                              key={bank.accountId}
                                              className="bg-white dark:bg-slate-800/40"
                                          >
                                              <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                                  {bank.bankName}
                                                  <span className="mr-2">
                                                      {bank.bankName}
                                                  </span>
                                                  {bank.isPrimary && (
                                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                          <Check className="w-3 h-3" />
                                                          Primary
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                                                  {bank.accountNumber}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {bank.accountType}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {bank.accountHolderName}
                                              </td>
                                              <td className="px-3 py-2">
                                                  <div className="flex gap-1.5 justify-end">
                                                      <button
                                                          onClick={() =>
                                                              handleEditExisting(
                                                                  bank
                                                              )
                                                          }
                                                          className="text-slate-400 hover:text-primary-500 transition-colors"
                                                      >
                                                          <Pencil className="w-3.5 h-3.5" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onDelete(bank)
                                                          }
                                                          className="text-slate-400 hover:text-red-500 transition-colors"
                                                      >
                                                          <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))
                                    : pendingBankList.map((bank) => (
                                          <tr
                                              key={bank.tempId}
                                              className="bg-white dark:bg-slate-800/40"
                                          >
                                              <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                                  {bank.bankName}
                                              </td>
                                              <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                                                  {bank.accountNumber}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {bank.accountType}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {bank.accountHolderName}
                                              </td>
                                              <td className="px-3 py-2">
                                                  <div className="flex gap-1.5 justify-end">
                                                      <button
                                                          onClick={() =>
                                                              handleEditPending(
                                                                  bank
                                                              )
                                                          }
                                                          className="text-slate-400 hover:text-primary-500 transition-colors"
                                                      >
                                                          <Pencil className="w-3.5 h-3.5" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onRemovePending(
                                                                  bank.tempId
                                                              )
                                                          }
                                                          className="text-slate-400 hover:text-red-500 transition-colors"
                                                      >
                                                          <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))}
                            </tbody>
                        </table>
                    </div>
                ) : !showForm ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">
                        No bank accounts added yet
                    </p>
                ) : null}

                {!showForm && (
                    <div className="flex justify-end">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Plus />}
                            onClick={() => setShowForm(true)}
                        >
                            Add Bank Account
                        </Button>
                    </div>
                )}
            </div>
        </FormSection>
    )
}

// ============================================================================
// CONTACTS TAB
// ============================================================================

interface ContactsTabProps {
    isEditMode: boolean
    brokerCode: string
    contacts: BrokerContact[]
    isLoading: boolean
    pendingContactList: PendingContact[]
    onAddPending: (contact: PendingContact) => void
    onRemovePending: (tempId: string) => void
    onUpdatePending: (tempId: string, contact: PendingContact) => void
    onSave: (
        brokerCode: string,
        contactData: {
            contactId?: number
            contactType: string
            contactPerson: string
            email: string
            phone: string
            mobile: string
            fax: string
            isPrimary: boolean
        }
    ) => Promise<boolean>
    onDelete: (contact: BrokerContact) => void
}

const ContactsTab = ({
    isEditMode,
    brokerCode,
    contacts,
    isLoading,
    pendingContactList,
    onAddPending,
    onRemovePending,
    onUpdatePending,
    onSave,
    onDelete,
}: ContactsTabProps) => {
    const [showForm, setShowForm] = useState(false)
    const [editingTempId, setEditingTempId] = useState<string | null>(null)
    const [editingContactId, setEditingContactId] = useState<number | null>(
        null
    )
    const [isSaving, setIsSaving] = useState(false)
    const [form, setForm] = useState<Omit<PendingContact, 'tempId'>>({
        contactType: 'GENERAL',
        contactPerson: '',
        email: '',
        phone: '',
        mobile: '',
        fax: '',
        isPrimary: false,
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const resetForm = () => {
        setForm({
            contactType: 'GENERAL',
            contactPerson: '',
            email: '',
            phone: '',
            mobile: '',
            fax: '',
            isPrimary: false,
        })
        setErrors({})
        setShowForm(false)
        setEditingTempId(null)
        setEditingContactId(null)
    }

    const updateField = <K extends keyof typeof form>(
        key: K,
        value: (typeof form)[K]
    ) => {
        setForm((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => {
            const n = { ...prev }
            delete n[key]
            return n
        })
    }

    const validate = (): boolean => {
        const e: Record<string, string> = {}
        if (!form.contactPerson.trim())
            e.contactPerson = 'This field is required'
        // Mobile validation: must be exactly 10 digits if provided
        if (form.mobile.trim() && !/^\d{10}$/.test(form.mobile.trim()))
            e.mobile = 'Mobile must be exactly 10 digits'
        // Phone validation: must be 6-15 digits if provided (landline format)
        if (form.phone.trim() && !/^\d{6,15}$/.test(form.phone.trim()))
            e.phone = 'Phone must be 6-15 digits'
        // Email validation: must be valid format if provided
        if (
            form.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        )
            e.email = 'Invalid email format'
        // Fax validation: must be 7-15 digits if provided
        if (form.fax.trim() && !/^\+?[0-9]{7,15}$/.test(form.fax.trim()))
            e.fax = 'Enter a valid fax number (7-15 digits)'
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSaveClick = async () => {
        if (!validate()) return
        if (isEditMode) {
            setIsSaving(true)
            const ok = await onSave(brokerCode, {
                ...(editingContactId ? { contactId: editingContactId } : {}),
                ...form,
            })
            setIsSaving(false)
            if (ok) resetForm()
        } else {
            if (editingTempId) {
                onUpdatePending(editingTempId, {
                    ...form,
                    tempId: editingTempId,
                })
            } else {
                onAddPending({ ...form, tempId: crypto.randomUUID() })
            }
            resetForm()
        }
    }

    const handleEditExisting = (contact: BrokerContact) => {
        setForm({
            contactType: contact.contactType,
            contactPerson: contact.contactPerson,
            email: contact.email ?? '',
            phone: contact.phone ?? '',
            mobile: contact.mobile ?? '',
            fax: contact.fax ?? '',
            isPrimary: contact.isPrimary,
        })
        setEditingContactId(contact.contactId)
        setEditingTempId(null)
        setErrors({})
        setShowForm(true)
    }

    const handleEditPending = (contact: PendingContact) => {
        const { tempId, ...rest } = contact
        setForm(rest)
        setEditingTempId(tempId)
        setEditingContactId(null)
        setErrors({})
        setShowForm(true)
    }

    const contactTypeOptions = [
        { value: 'GENERAL', label: 'General' },
        { value: 'ACCOUNTING', label: 'Accounting' },
        { value: 'CLAIMS', label: 'Claims' },
        { value: 'UNDERWRITING', label: 'Underwriting' },
    ]

    const rows = isEditMode ? contacts : pendingContactList

    // Check if there's already a primary contact (excluding the one being edited)
    const hasPrimaryContact = isEditMode
        ? contacts.some(
              (contact) =>
                  contact.isPrimary && contact.contactId !== editingContactId
          )
        : pendingContactList.some(
              (contact) => contact.isPrimary && contact.tempId !== editingTempId
          )

    // Show primary checkbox only if no other primary exists, or if editing the current primary
    const showPrimaryCheckbox = !hasPrimaryContact || form.isPrimary

    return (
        <FormSection
            step={1}
            icon={<User />}
            title="Contacts"
            subtitle="Broker contact persons"
            theme="blue"
            compact
        >
            <div className="space-y-4">
                {showForm && (
                    <div className="border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2.5 space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Contact Type{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    value={form.contactType}
                                    onChange={(v) =>
                                        updateField(
                                            'contactType',
                                            v as BrokerContact['contactType']
                                        )
                                    }
                                    options={contactTypeOptions}
                                    size="sm"
                                />
                            </div>
                            <Input
                                label="Contact Person"
                                value={form.contactPerson}
                                onChange={(e) =>
                                    updateField('contactPerson', e.target.value)
                                }
                                required
                                error={errors.contactPerson}
                                size="sm"
                            />
                            <Input
                                label="Email"
                                value={form.email}
                                onChange={(e) =>
                                    updateField('email', e.target.value)
                                }
                                error={errors.email}
                                size="sm"
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <Input
                                label="Mobile"
                                value={form.mobile}
                                onChange={(e) => {
                                    // Only allow digits, max 10
                                    const value = e.target.value
                                        .replace(/\D/g, '')
                                        .slice(0, 10)
                                    updateField('mobile', value)
                                }}
                                error={errors.mobile}
                                placeholder="10 digit mobile number"
                                maxLength={10}
                                size="sm"
                            />
                            <Input
                                label="Phone"
                                value={form.phone}
                                onChange={(e) => {
                                    // Only allow digits, max 15
                                    const value = e.target.value
                                        .replace(/\D/g, '')
                                        .slice(0, 15)
                                    updateField('phone', value)
                                }}
                                error={errors.phone}
                                placeholder="Landline number"
                                maxLength={15}
                                size="sm"
                            />
                            <Input
                                label="Fax"
                                value={form.fax}
                                onChange={(e) => {
                                    // Only allow digits and +, max 15
                                    const value = e.target.value
                                        .replace(/[^0-9+]/g, '')
                                        .slice(0, 15)
                                    updateField('fax', value)
                                }}
                                error={errors.fax}
                                placeholder="Fax number"
                                maxLength={15}
                                size="sm"
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            {showPrimaryCheckbox ? (
                                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.isPrimary}
                                        onChange={(e) =>
                                            updateField(
                                                'isPrimary',
                                                e.target.checked
                                            )
                                        }
                                        className="w-3 h-3 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                                    />
                                    Set as primary
                                </label>
                            ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                                    Primary contact already exists
                                </span>
                            )}
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="h-7 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveClick}
                                    disabled={isSaving}
                                    className="h-7 px-2.5 text-xs rounded-lg bg-primary-500 hover:bg-primary-600 text-white flex items-center gap-1 transition-colors disabled:opacity-60"
                                >
                                    <Save className="w-3 h-3" />
                                    {isSaving
                                        ? 'Saving...'
                                        : editingContactId || editingTempId
                                          ? 'Update'
                                          : 'Add'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {isLoading ? (
                    <p className="text-xs text-slate-400 text-center py-3">
                        Loading...
                    </p>
                ) : rows.length > 0 ? (
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                <tr>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Person
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Type
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Email
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Mobile
                                    </th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {isEditMode
                                    ? contacts.map((contact) => (
                                          <tr
                                              key={contact.contactId}
                                              className="bg-white dark:bg-slate-800/40"
                                          >
                                              <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                                  {contact.contactPerson}
                                                  <span className="mr-2">
                                                      {contact.contactPerson}
                                                  </span>
                                                  {contact.isPrimary && (
                                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                          <Check className="w-3 h-3" />
                                                          Primary
                                                      </span>
                                                  )}
                                              </td>

                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {contact.contactType}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {contact.email || '-'}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {contact.mobile || '-'}
                                              </td>
                                              <td className="px-3 py-2">
                                                  <div className="flex gap-1.5 justify-end">
                                                      <button
                                                          onClick={() =>
                                                              handleEditExisting(
                                                                  contact
                                                              )
                                                          }
                                                          className="text-slate-400 hover:text-primary-500 transition-colors"
                                                      >
                                                          <Pencil className="w-3.5 h-3.5" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onDelete(contact)
                                                          }
                                                          className="text-slate-400 hover:text-red-500 transition-colors"
                                                      >
                                                          <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))
                                    : pendingContactList.map((contact) => (
                                          <tr
                                              key={contact.tempId}
                                              className="bg-white dark:bg-slate-800/40"
                                          >
                                              <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                                  {contact.contactPerson}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {contact.contactType}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {contact.email || '-'}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {contact.mobile || '-'}
                                              </td>
                                              <td className="px-3 py-2">
                                                  <div className="flex gap-1.5 justify-end">
                                                      <button
                                                          onClick={() =>
                                                              handleEditPending(
                                                                  contact
                                                              )
                                                          }
                                                          className="text-slate-400 hover:text-primary-500 transition-colors"
                                                      >
                                                          <Pencil className="w-3.5 h-3.5" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onRemovePending(
                                                                  contact.tempId
                                                              )
                                                          }
                                                          className="text-slate-400 hover:text-red-500 transition-colors"
                                                      >
                                                          <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))}
                            </tbody>
                        </table>
                    </div>
                ) : !showForm ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">
                        No contacts added yet
                    </p>
                ) : null}

                {!showForm && (
                    <div className="flex justify-end">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Plus />}
                            onClick={() => setShowForm(true)}
                        >
                            Add Contact
                        </Button>
                    </div>
                )}
            </div>
        </FormSection>
    )
}
