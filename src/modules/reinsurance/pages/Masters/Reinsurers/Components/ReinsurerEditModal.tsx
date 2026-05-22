/**
 * ReinsurerEditModal - Modal for creating/editing reinsurer details
 * Aligned with Reinsurance_MS API structure
 * FRN and Rating sections are inline (no separate modals)
 */
import { useEffect, useState } from 'react'
import { clsx } from 'clsx'
import { Select, Tabs } from '@/components/ui'
import { CompactDatePicker } from '../../../shared'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { Input } from '@/components/ui/form-inputs/Input'
import { useLanguage } from '@/context/LanguageContext'
import type {
    LookupOption,
    PartnerMaster,
    ReinsurerBankAccount,
    ReinsurerContact,
} from '@/types/reinsurance'
import {
    Award,
    Building,
    Check,
    FileText,
    MapPin,
    Pencil,
    Plus,
    Save,
    Shield,
    Trash2,
    TrendingUp,
} from 'lucide-react'
import type {
    FRNMaster,
    PendingBankAccount,
    PendingContact,
    PendingFRN,
    PendingRating,
    ReinsurerFormData,
    ReinsurerRatingRecord,
} from './types'
import { getTodayApiFormat } from '@/constants/date'

interface ReinsurerEditModalProps {
    isOpen: boolean
    reinsurer: PartnerMaster | null
    formData: ReinsurerFormData
    formErrors: Record<string, string>
    isSaving: boolean
    onClose: () => void
    onSave: (
        pendingFrnList: PendingFRN[],
        pendingRatingList: PendingRating[],
        pendingBankList: PendingBankAccount[],
        pendingContactList: PendingContact[]
    ) => void
    onUpdateField: <K extends keyof ReinsurerFormData>(
        field: K,
        value: ReinsurerFormData[K]
    ) => void
    countryOptions: Array<{ value: string; label: string }>
    currencyOptions: Array<{ value: string; label: string }>
    // FRN props (for edit mode - existing records)
    frnList: FRNMaster[]
    isLoadingFrn: boolean
    onSaveFrn: (
        reinsurerCode: string,
        frnData: {
            frnmasterid?: string
            frnnumber: string
            validfrom: string
            validto: string
        }
    ) => Promise<boolean>
    onDeleteFrn: (frn: FRNMaster, reinsurerCode: string) => void
    // Rating props (for edit mode - existing records)
    ratingList: ReinsurerRatingRecord[]
    isLoadingRating: boolean
    ratingAgencies: LookupOption[]
    ratingCodes: LookupOption[]
    isLoadingRatingCodes: boolean
    onLoadRatingCodes: (agencyCode: string) => void
    onSaveRating: (
        reinsurerCode: string,
        ratingData: {
            reinsurercredithistoryid?: string
            agencyCode: string
            ratingCode: string
            effectiveFrom: string
            effectiveTo: string
            remarks: string
        }
    ) => Promise<boolean>
    onDeleteRating: (
        rating: ReinsurerRatingRecord,
        reinsurerCode: string
    ) => void
    // Bank account props (edit mode)
    bankAccounts: ReinsurerBankAccount[]
    isLoadingBankAccounts: boolean
    onSaveBankAccount: (
        reinsurerCode: string,
        bankData: {
            reinsurerBankAccountId?: number
            accountType: 'SAVINGS' | 'CURRENT'
            bankName: string
            branchName?: string
            accountNumber: string
            accountName: string
            ifscCode?: string
            swiftCode?: string
            ibanNumber?: string
            isDefault: boolean
        }
    ) => Promise<boolean>
    onDeleteBankAccount: (account: ReinsurerBankAccount) => void
    // Contact props (edit mode)
    contacts: ReinsurerContact[]
    isLoadingContacts: boolean
    onSaveContact: (
        reinsurerCode: string,
        contactData: {
            reinsurerContactId?: number
            addressType: 'GENERAL' | 'CLAIMS' | 'UNDERWRITING' | 'ACCOUNTING'
            contactPersonName: string
            designation?: string
            telephone?: string
            mobile?: string
            fax?: string
            email?: string
            isPrimary: boolean
        }
    ) => Promise<boolean>
    onDeleteContact: (contact: ReinsurerContact) => void
}

export const ReinsurerEditModal = ({
    isOpen,
    reinsurer,
    formData,
    formErrors,
    isSaving,
    onClose,
    onSave,
    onUpdateField,
    countryOptions,
    currencyOptions,
    // FRN props
    frnList,
    isLoadingFrn,
    onSaveFrn,
    onDeleteFrn,
    // Rating props
    ratingList,
    isLoadingRating,
    ratingAgencies,
    ratingCodes,
    isLoadingRatingCodes,
    onLoadRatingCodes,
    onSaveRating,
    onDeleteRating,
    // Bank account props
    bankAccounts,
    isLoadingBankAccounts,
    onSaveBankAccount,
    onDeleteBankAccount,
    // Contact props
    contacts,
    isLoadingContacts,
    onSaveContact,
    onDeleteContact,
}: ReinsurerEditModalProps) => {
    const { t } = useLanguage()
    const isEditMode = !!reinsurer

    const [activeTab, setActiveTab] = useState('basic')

    // Pending lists for Add mode (stored locally until reinsurer is saved)
    const [pendingFrnList, setPendingFrnList] = useState<PendingFRN[]>([])
    const [pendingRatingList, setPendingRatingList] = useState<PendingRating[]>(
        []
    )
    const [pendingBankList, setPendingBankList] = useState<
        PendingBankAccount[]
    >([])
    const [pendingContactList, setPendingContactList] = useState<
        PendingContact[]
    >([])

    // Reset pending lists when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            setActiveTab('basic')
            setPendingFrnList([])
            setPendingRatingList([])
            setPendingBankList([])
            setPendingContactList([])
        }
    }, [isOpen])

    // Set default Reinsurer Type to "Indian Reinsurer" in add mode
    useEffect(() => {
        if (isOpen && !isEditMode && !formData.reinsurerType) {
            onUpdateField('reinsurerType', 'IR')
            onUpdateField('partnerSubType', 'DOMESTIC')
        }
    }, [isOpen, isEditMode, formData.reinsurerType, onUpdateField])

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

    // Handle save with all pending lists
    const handleSave = () => {
        onSave(
            pendingFrnList,
            pendingRatingList,
            pendingBankList,
            pendingContactList
        )
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'reinsurance.pages.reinsurers.editReinsurer',
                          'Edit Reinsurer'
                      )
                    : t('reinsurance.pages.reinsurers.addNew', 'Add Reinsurer')
            }
            icon={<Building className="w-5 h-5" />}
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
                {/* Tab Bar */}
                <Tabs
                    tabs={[
                        { id: 'basic', label: 'Basic Details' },
                        { id: 'bank', label: 'Bank Details' },
                        { id: 'contacts', label: 'Contacts' },
                    ]}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="pills"
                    size="sm"
                    className="mb-4"
                />

                {/* Basic Details Tab */}
                {activeTab === 'basic' && (
                    <div className="space-y-4">
                        <BasicInfoSection
                            formData={formData}
                            formErrors={formErrors}
                            isEditMode={isEditMode}
                            onUpdateField={onUpdateField}
                            countryOptions={countryOptions}
                            currencyOptions={currencyOptions}
                        />
                        <AddressSection
                            formData={formData}
                            formErrors={formErrors}
                            onUpdateField={onUpdateField}
                            countryOptions={countryOptions}
                        />
                        <RegulatorySection
                            formData={formData}
                            formErrors={formErrors}
                            onUpdateField={onUpdateField}
                        />
                        <FRNSection
                            isEditMode={isEditMode}
                            reinsurerCode={formData.reinsurerCode}
                            frnList={frnList}
                            pendingFrnList={pendingFrnList}
                            isLoading={isLoadingFrn}
                            hasError={!!formErrors.frnList}
                            errorMessage={formErrors.frnList}
                            onAddPendingFrn={(frn) =>
                                setPendingFrnList([...pendingFrnList, frn])
                            }
                            onRemovePendingFrn={(tempId) =>
                                setPendingFrnList(
                                    pendingFrnList.filter(
                                        (f) => f.tempId !== tempId
                                    )
                                )
                            }
                            onUpdatePendingFrn={(tempId, updatedFrn) =>
                                setPendingFrnList(
                                    pendingFrnList.map((f) =>
                                        f.tempId === tempId ? updatedFrn : f
                                    )
                                )
                            }
                            onSaveFrn={onSaveFrn}
                            onDeleteFrn={onDeleteFrn}
                        />

                        {/* Reinsurer Rating Section - Always visible */}
                        <RatingSection
                            isEditMode={isEditMode}
                            reinsurerCode={formData.reinsurerCode}
                            ratingList={ratingList}
                            pendingRatingList={pendingRatingList}
                            isLoading={isLoadingRating}
                            hasError={!!formErrors.ratingList}
                            errorMessage={formErrors.ratingList}
                            ratingAgencies={ratingAgencies}
                            ratingCodes={ratingCodes}
                            isLoadingRatingCodes={isLoadingRatingCodes}
                            onLoadRatingCodes={onLoadRatingCodes}
                            onAddPendingRating={(rating) =>
                                setPendingRatingList([
                                    ...pendingRatingList,
                                    rating,
                                ])
                            }
                            onRemovePendingRating={(tempId) =>
                                setPendingRatingList(
                                    pendingRatingList.filter(
                                        (r) => r.tempId !== tempId
                                    )
                                )
                            }
                            onUpdatePendingRating={(tempId, updatedRating) =>
                                setPendingRatingList(
                                    pendingRatingList.map((r) =>
                                        r.tempId === tempId ? updatedRating : r
                                    )
                                )
                            }
                            onSaveRating={onSaveRating}
                            onDeleteRating={onDeleteRating}
                        />
                    </div>
                )}

                {/* Bank Details Tab */}
                {activeTab === 'bank' && (
                    <BankDetailsTab
                        isEditMode={isEditMode}
                        reinsurerCode={formData.reinsurerCode}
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

                {/* Contacts Tab */}
                {activeTab === 'contacts' && (
                    <ContactsTab
                        isEditMode={isEditMode}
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
                        reinsurerCode={formData.reinsurerCode}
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
    formData: ReinsurerFormData
    formErrors: Record<string, string>
    isEditMode: boolean
    onUpdateField: <K extends keyof ReinsurerFormData>(
        field: K,
        value: ReinsurerFormData[K]
    ) => void
    countryOptions: Array<{ value: string; label: string }>
    currencyOptions: Array<{ value: string; label: string }>
}

const BasicInfoSection = ({
    formData,
    formErrors,
    isEditMode,
    onUpdateField,
    countryOptions,
    currencyOptions,
}: BasicInfoSectionProps) => {
    const { t } = useLanguage()

    const reinsurerTypes = [
        {
            value: 'IR',
            label: t(
                'reinsurance.pages.reinsurers.types.indianReinsurer',
                'Indian Reinsurer'
            ),
        },
        {
            value: 'FRB',
            label: t(
                'reinsurance.pages.reinsurers.types.foreignReinsuranceBranch',
                'Foreign Reinsurance Branch'
            ),
        },
        {
            value: 'IIO',
            label: t(
                'reinsurance.pages.reinsurers.types.internationalInsuranceOrganisation',
                'International Insurance Organisation'
            ),
        },
        {
            value: 'CBR',
            label: t(
                'reinsurance.pages.reinsurers.types.crossBorderReinsurer',
                'Cross Border Reinsurer'
            ),
        },
        {
            value: 'LLO',
            label: t(
                'reinsurance.pages.reinsurers.types.lloydsOfLondon',
                "Lloyd's of London"
            ),
        },
        {
            value: 'NLO',
            label: t(
                'reinsurance.pages.reinsurers.types.nonLloydsReinsurer',
                "Non-Lloyd's Reinsurer"
            ),
        },
    ]

    return (
        <FormSection
            step={1}
            icon={<Building />}
            title={t(
                'reinsurance.pages.reinsurers.basicInfo',
                'Basic Information'
            )}
            subtitle={t(
                'reinsurance.pages.reinsurers.basicInfoSubtitle',
                'Reinsurer identification details'
            )}
            theme="blue"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Reinsurer Code */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.reinsurerCode',
                        'Reinsurer Code'
                    )}
                    value={formData.reinsurerCode}
                    onChange={(e) =>
                        onUpdateField(
                            'reinsurerCode',
                            e.target.value.toUpperCase()
                        )
                    }
                    error={formErrors.reinsurerCode}
                    disabled={isEditMode}
                    placeholder="e.g., MUNICHRE"
                    required
                    size="sm"
                />

                {/* Reinsurer Type */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.reinsurers.reinsurerType',
                            'Reinsurer Type'
                        )}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.reinsurerType || ''}
                        onChange={(value) => {
                            onUpdateField('reinsurerType', value as string)
                            const partnerSubType =
                                value === 'IR' ? 'DOMESTIC' : 'FOREIGN'
                            onUpdateField('partnerSubType', partnerSubType)
                        }}
                        error={formErrors.reinsurerType}
                        options={reinsurerTypes}
                        size="sm"
                    />
                </div>

                {/* Reinsurer Name */}
                <div className="lg:col-span-3 sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.reinsurerName',
                            'Reinsurer Name'
                        )}
                        value={formData.reinsurerName}
                        onChange={(e) =>
                            onUpdateField('reinsurerName', e.target.value)
                        }
                        error={formErrors.reinsurerName}
                        placeholder="e.g., Munich Reinsurance Company"
                        required
                        size="sm"
                    />
                </div>

                {/* Partner Category */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.reinsurers.partnerSubType',
                            'Partner Category'
                        )}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.partnerSubType || ''}
                        onChange={() => {}}
                        options={[
                            { value: 'DOMESTIC', label: 'Domestic' },
                            { value: 'FOREIGN', label: 'Foreign' },
                        ]}
                        size="sm"
                        disabled
                    />
                </div>

                {/* Country For Taxation */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.reinsurers.countryForTaxation',
                            'Country For Taxation'
                        )}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.countryCode || ''}
                        onChange={(value) =>
                            onUpdateField('countryCode', value as string)
                        }
                        options={countryOptions}
                        error={formErrors.countryCode}
                        size="sm"
                        searchable
                    />
                </div>

                {/* Currency */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('reinsurance.pages.reinsurers.currency', 'Currency')}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.currencyCode || ''}
                        onChange={(value) =>
                            onUpdateField('currencyCode', value as string)
                        }
                        options={currencyOptions}
                        error={formErrors.currencyCode}
                        size="sm"
                        searchable
                    />
                </div>

                {/* Website */}
                <Input
                    label={t('reinsurance.pages.reinsurers.website', 'Website')}
                    value={formData.website}
                    onChange={(e) => onUpdateField('website', e.target.value)}
                    placeholder="https://www.example.com"
                    error={formErrors.website}
                    size="sm"
                />

                {/* PAN Number */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.panNo',
                        'PAN Number'
                    )}
                    value={formData.panNo}
                    onChange={(e) =>
                        onUpdateField('panNo', e.target.value.toUpperCase())
                    }
                    placeholder="XXXXX1234X"
                    maxLength={10}
                    error={formErrors.panNo}
                    size="sm"
                />

                {/* GST Number */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.gstNo',
                        'GST Number'
                    )}
                    value={formData.gstNo}
                    onChange={(e) =>
                        onUpdateField('gstNo', e.target.value.toUpperCase())
                    }
                    placeholder="29XXXXX1234X1Z5"
                    maxLength={15}
                    error={formErrors.gstNo}
                    size="sm"
                />

                {/* TAN Number */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.tanNo',
                        'TAN Number'
                    )}
                    value={formData.tanNo}
                    onChange={(e) =>
                        onUpdateField('tanNo', e.target.value.toUpperCase())
                    }
                    placeholder="XXXXX12345"
                    maxLength={10}
                    error={formErrors.tanNo}
                    size="sm"
                />
            </div>
        </FormSection>
    )
}

interface RegulatorySectionProps {
    formData: ReinsurerFormData
    formErrors: Record<string, string>
    onUpdateField: <K extends keyof ReinsurerFormData>(
        field: K,
        value: ReinsurerFormData[K]
    ) => void
}

const RegulatorySection = ({
    formData,
    formErrors,
    onUpdateField,
}: RegulatorySectionProps) => {
    const { t } = useLanguage()

    return (
        <FormSection
            step={3}
            icon={<Shield />}
            title={t(
                'reinsurance.pages.reinsurers.regulatoryInfo',
                'Regulatory Information'
            )}
            subtitle={t(
                'reinsurance.pages.reinsurers.regulatoryInfoSubtitle',
                'IRDAI registration and filing details'
            )}
            theme="amber"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* IRDAI Registration No */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.irdaiRegNo',
                        'IRDAI Registration No'
                    )}
                    value={formData.irdaiRegistrationNo}
                    onChange={(e) =>
                        onUpdateField('irdaiRegistrationNo', e.target.value)
                    }
                    placeholder="e.g., IRDA/RI/123/2024"
                    required
                    error={formErrors.irdaiRegistrationNo}
                    size="sm"
                />

                {/* Registration Date */}
                <CompactDatePicker
                    label={t(
                        'reinsurance.pages.reinsurers.registrationDate',
                        'Registration Date'
                    )}
                    value={formData.registrationDate || ''}
                    onChange={(value) =>
                        onUpdateField('registrationDate', value)
                    }
                    required
                    error={formErrors.registrationDate}
                />
            </div>
        </FormSection>
    )
}

// ============================================================================
// ADDRESS SECTION (UserManagement)
// ============================================================================

interface AddressSectionProps {
    formData: ReinsurerFormData
    formErrors: Record<string, string>
    onUpdateField: <K extends keyof ReinsurerFormData>(
        field: K,
        value: ReinsurerFormData[K]
    ) => void
    countryOptions: Array<{ value: string; label: string }>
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
            step={2}
            icon={<MapPin />}
            title={t(
                'reinsurance.pages.reinsurers.registeredAddress',
                'Registered Address'
            )}
            subtitle={t(
                'reinsurance.pages.reinsurers.registeredAddressSubtitle',
                'Official business address'
            )}
            theme="violet"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Address Line 1 */}
                <div className="sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.addressLine1',
                            'Address Line 1'
                        )}
                        value={formData.addressLine1}
                        onChange={(e) =>
                            onUpdateField('addressLine1', e.target.value)
                        }
                        placeholder="Street address, building name"
                        required
                        error={formErrors.addressLine1}
                        size="sm"
                    />
                </div>

                {/* Address Line 2 */}
                <div className="sm:col-span-2">
                    <Input
                        label={t(
                            'reinsurance.pages.reinsurers.addressLine2',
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

                {/* City */}
                <Input
                    label={t('reinsurance.pages.reinsurers.cityName', 'City')}
                    value={formData.cityName}
                    onChange={(e) => onUpdateField('cityName', e.target.value)}
                    placeholder="e.g., Mumbai"
                    required
                    error={formErrors.cityName}
                    size="sm"
                />

                {/* State */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.stateName',
                        'State/Province'
                    )}
                    value={formData.stateName}
                    onChange={(e) => onUpdateField('stateName', e.target.value)}
                    placeholder="e.g., Maharashtra"
                    required
                    error={formErrors.stateName}
                    size="sm"
                />

                {/* PIN Code */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.pinCode',
                        'PIN/ZIP Code'
                    )}
                    value={formData.pinCode}
                    onChange={(e) => onUpdateField('pinCode', e.target.value)}
                    placeholder="e.g., 400001"
                    required
                    error={formErrors.pinCode}
                    size="sm"
                />

                {/* Country */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t(
                            'reinsurance.pages.reinsurers.countryName',
                            'Country'
                        )}{' '}
                        <span className="text-red-500">*</span>
                    </label>
                    <Select
                        value={formData.addressCountryCode || ''}
                        onChange={(value) =>
                            onUpdateField('addressCountryCode', value as string)
                        }
                        options={countryOptions}
                        error={formErrors.addressCountryCode}
                        size="sm"
                        searchable
                    />
                </div>
            </div>
        </FormSection>
    )
}

// ============================================================================
// CAPACITY SECTION
// ============================================================================

interface CapacitySectionProps {
    formData: ReinsurerFormData
    formErrors: Record<string, string>
    onUpdateField: <K extends keyof ReinsurerFormData>(
        field: K,
        value: ReinsurerFormData[K]
    ) => void
}

const CapacitySection = ({
    formData,
    formErrors,
    onUpdateField,
}: CapacitySectionProps) => {
    const { t } = useLanguage()

    return (
        <FormSection
            step={4}
            icon={<TrendingUp />}
            title={t(
                'reinsurance.pages.reinsurers.capacityInfo',
                'Capacity Information'
            )}
            subtitle={t(
                'reinsurance.pages.reinsurers.capacityInfoSubtitle',
                'Reinsurance capacity limits'
            )}
            theme="rose"
            compact
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Max Capacity */}
                <Input
                    label={t(
                        'reinsurance.pages.reinsurers.maxCapacity',
                        'Max Capacity'
                    )}
                    type="number"
                    value={formData.maxCapacity.toString()}
                    onChange={(e) =>
                        onUpdateField(
                            'maxCapacity',
                            parseFloat(e.target.value) || 0
                        )
                    }
                    placeholder="e.g., 500000000"
                    error={formErrors.maxCapacity}
                    size="sm"
                />
            </div>
        </FormSection>
    )
}

// ============================================================================
// FRN SECTION - Inline Form (No Separate Modal)
// ============================================================================

interface FRNSectionProps {
    isEditMode: boolean
    reinsurerCode: string
    frnList: FRNMaster[]
    pendingFrnList: PendingFRN[]
    isLoading: boolean
    hasError: boolean
    errorMessage?: string
    onAddPendingFrn: (frn: PendingFRN) => void
    onRemovePendingFrn: (tempId: string) => void
    onUpdatePendingFrn: (tempId: string, frn: PendingFRN) => void
    onSaveFrn: (
        reinsurerCode: string,
        frnData: {
            frnmasterid?: string
            frnnumber: string
            validfrom: string
            validto: string
        }
    ) => Promise<boolean>
    onDeleteFrn: (frn: FRNMaster, reinsurerCode: string) => void
}

const FRNSection = ({
    isEditMode,
    reinsurerCode,
    frnList,
    pendingFrnList,
    isLoading,
    hasError,
    errorMessage,
    onAddPendingFrn,
    onRemovePendingFrn,
    onUpdatePendingFrn,
    onSaveFrn,
    onDeleteFrn,
}: FRNSectionProps) => {
    const { t } = useLanguage()

    // Inline form state
    const [showAddForm, setShowAddForm] = useState(false)
    const [frnNumber, setFrnNumber] = useState('')
    const [validFrom, setValidFrom] = useState(getTodayApiFormat())
    const [validTo, setValidTo] = useState('')
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Editing state - tracks which FRN is being edited
    const [editingFrnId, setEditingFrnId] = useState<string | null>(null)
    const [editingPendingId, setEditingPendingId] = useState<string | null>(
        null
    )

    const resetForm = () => {
        setFrnNumber('')
        setValidFrom(getTodayApiFormat())
        setValidTo('')
        setFormErrors({})
        setShowAddForm(false)
        setEditingFrnId(null)
        setEditingPendingId(null)
    }

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {}
        if (!frnNumber.trim()) {
            errors.frnnumber = t(
                'validation.required',
                'This field is required'
            )
        }
        if (!validFrom) {
            errors.validfrom = t(
                'validation.required',
                'This field is required'
            )
        }
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    // Start editing an existing FRN (API record in edit mode)
    const handleEditFrn = (frn: FRNMaster) => {
        setEditingFrnId(frn.frnmasterid)
        setEditingPendingId(null)
        setFrnNumber(frn.frnnumber)
        setValidFrom(frn.validfrom?.split('T')[0] || '')
        setValidTo(frn.validto?.split('T')[0] || '')
        setFormErrors({})
        setShowAddForm(true)
    }

    // Start editing a pending FRN (local record in add mode)
    const handleEditPendingFrn = (frn: PendingFRN) => {
        setEditingPendingId(frn.tempId)
        setEditingFrnId(null)
        setFrnNumber(frn.frnnumber)
        setValidFrom(frn.validfrom)
        setValidTo(frn.validto)
        setFormErrors({})
        setShowAddForm(true)
    }

    const handleSave = async () => {
        if (!validateForm()) return

        if (isEditMode) {
            // In edit mode, save directly to API
            setIsSaving(true)
            const success = await onSaveFrn(reinsurerCode, {
                frnmasterid: editingFrnId || undefined,
                frnnumber: frnNumber,
                validfrom: validFrom,
                validto: validTo,
            })
            setIsSaving(false)
            if (success) {
                resetForm()
            }
        } else {
            // In add mode, handle pending list
            if (editingPendingId) {
                // Update existing pending FRN
                onUpdatePendingFrn(editingPendingId, {
                    tempId: editingPendingId,
                    frnnumber: frnNumber,
                    validfrom: validFrom,
                    validto: validTo,
                })
            } else {
                // Add new pending FRN
                const newFrn: PendingFRN = {
                    tempId: `temp-${Date.now()}`,
                    frnnumber: frnNumber,
                    validfrom: validFrom,
                    validto: validTo,
                }
                onAddPendingFrn(newFrn)
            }
            resetForm()
        }
    }

    const formatDate = (dateStr: string | null) => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleDateString()
    }

    // Combine existing FRN list (edit mode) with pending list (add mode)
    const displayList = isEditMode ? frnList : pendingFrnList
    const isEditing = editingFrnId !== null || editingPendingId !== null

    return (
        <FormSection
            step={4}
            icon={<FileText />}
            title={t(
                'reinsurance.pages.reinsurers.frnInfo',
                'Filing Reference Numbers *'
            )}
            subtitle={t(
                'reinsurance.pages.reinsurers.frnInfoSubtitle',
                'At least one FRN is required'
            )}
            theme="primary"
            compact
        >
            <div className="space-y-4">
                {/* Error Message */}
                {hasError && errorMessage && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-sm text-red-600 dark:text-red-400">
                            {errorMessage}
                        </p>
                    </div>
                )}

                {/* FRN List */}
                {isLoading ? (
                    <div className="text-center py-4 text-gray-500">
                        {t('common.loading', 'Loading...')}
                    </div>
                ) : displayList.length === 0 && !showAddForm ? (
                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                        {t(
                            'reinsurance.pages.reinsurers.noFrn',
                            'No filing reference numbers added yet'
                        )}
                    </div>
                ) : displayList.length > 0 ? (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-800">
                                <tr>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.frn.filingRefNo',
                                            'FRN Number'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.frn.validFrom',
                                            'Valid From'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.frn.validTo',
                                            'Valid To'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t('common.actions', 'Actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                {isEditMode
                                    ? // Edit mode - show existing FRN records
                                      frnList.map((frn) => (
                                          <tr key={frn.frnmasterid}>
                                              <td className="px-3 py-2 text-xs text-gray-900 dark:text-gray-100">
                                                  {frn.frnnumber}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {formatDate(frn.validfrom)}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {frn.validto ? (
                                                      formatDate(frn.validto)
                                                  ) : (
                                                      <span className="text-green-600 dark:text-green-400">
                                                          Active
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-right">
                                                  <div className="flex items-center justify-end gap-1">
                                                      <button
                                                          onClick={() =>
                                                              handleEditFrn(frn)
                                                          }
                                                          className="p-1 text-gray-500 hover:text-primary-600 dark:hover:text-primary-400"
                                                          title={t(
                                                              'common.edit',
                                                              'Edit'
                                                          )}
                                                      >
                                                          <Pencil className="w-4 h-4" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onDeleteFrn(
                                                                  frn,
                                                                  reinsurerCode
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                                                          title={t(
                                                              'common.delete',
                                                              'Delete'
                                                          )}
                                                      >
                                                          <Trash2 className="w-4 h-4" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))
                                    : // Add mode - show pending FRN records
                                      pendingFrnList.map((frn) => (
                                          <tr key={frn.tempId}>
                                              <td className="px-3 py-2 text-xs text-gray-900 dark:text-gray-100">
                                                  {frn.frnnumber}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {formatDate(frn.validfrom)}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {frn.validto ? (
                                                      formatDate(frn.validto)
                                                  ) : (
                                                      <span className="text-green-600 dark:text-green-400">
                                                          Active
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-right">
                                                  <div className="flex items-center justify-end gap-1">
                                                      <button
                                                          onClick={() =>
                                                              handleEditPendingFrn(
                                                                  frn
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-primary-600 dark:hover:text-primary-400"
                                                          title={t(
                                                              'common.edit',
                                                              'Edit'
                                                          )}
                                                      >
                                                          <Pencil className="w-4 h-4" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onRemovePendingFrn(
                                                                  frn.tempId
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                                                          title={t(
                                                              'common.delete',
                                                              'Delete'
                                                          )}
                                                      >
                                                          <Trash2 className="w-4 h-4" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))}
                            </tbody>
                        </table>
                    </div>
                ) : null}

                {/* Inline Add/Edit Form */}
                {showAddForm && (
                    <div className="border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 rounded-lg p-4 space-y-4">
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                {isEditing
                                    ? t(
                                          'reinsurance.pages.reinsurers.editFrn',
                                          'Edit Filing Reference Number'
                                      )
                                    : t(
                                          'reinsurance.pages.reinsurers.addFrn',
                                          'Add Filing Reference Number'
                                      )}
                            </h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.frn.filingRefNo',
                                        'FRN Number'
                                    )}{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={frnNumber}
                                    onChange={(e) =>
                                        setFrnNumber(e.target.value)
                                    }
                                    placeholder="e.g., FRN2025001"
                                    className={clsx(
                                        'w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-700 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden',
                                        formErrors.frnnumber
                                            ? 'border-red-500'
                                            : 'border-gray-200 dark:border-gray-600'
                                    )}
                                />
                                {formErrors.frnnumber && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {formErrors.frnnumber}
                                    </p>
                                )}
                            </div>
                            <CompactDatePicker
                                label={t(
                                    'reinsurance.pages.frn.validFrom',
                                    'Valid From'
                                )}
                                value={validFrom}
                                onChange={setValidFrom}
                                required
                                error={formErrors.validfrom}
                            />
                            <CompactDatePicker
                                label={t(
                                    'reinsurance.pages.frn.validTo',
                                    'Valid To'
                                )}
                                value={validTo}
                                onChange={setValidTo}
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={resetForm}
                                disabled={isSaving}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleSave}
                                loading={isSaving}
                            >
                                {isEditing
                                    ? t('common.update', 'Update')
                                    : t('common.add', 'Add')}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Add Button */}
                {!showAddForm && (
                    <div className="flex justify-end">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={() => setShowAddForm(true)}
                        >
                            {t(
                                'reinsurance.pages.reinsurers.addFrn',
                                'Add Filing'
                            )}
                        </Button>
                    </div>
                )}
            </div>
        </FormSection>
    )
}

// ============================================================================
// RATING SECTION - Inline Form (No Separate Modal)
// ============================================================================

interface RatingSectionProps {
    isEditMode: boolean
    reinsurerCode: string
    ratingList: ReinsurerRatingRecord[]
    pendingRatingList: PendingRating[]
    isLoading: boolean
    hasError: boolean
    errorMessage?: string
    ratingAgencies: LookupOption[]
    ratingCodes: LookupOption[]
    isLoadingRatingCodes: boolean
    onLoadRatingCodes: (agencyCode: string) => void
    onAddPendingRating: (rating: PendingRating) => void
    onRemovePendingRating: (tempId: string) => void
    onUpdatePendingRating: (tempId: string, rating: PendingRating) => void
    onSaveRating: (
        reinsurerCode: string,
        ratingData: {
            reinsurercredithistoryid?: string
            agencyCode: string
            ratingCode: string
            effectiveFrom: string
            effectiveTo: string
            remarks: string
        }
    ) => Promise<boolean>
    onDeleteRating: (
        rating: ReinsurerRatingRecord,
        reinsurerCode: string
    ) => void
}

const RatingSection = ({
    isEditMode,
    reinsurerCode,
    ratingList,
    pendingRatingList,
    isLoading,
    hasError,
    errorMessage,
    ratingAgencies,
    ratingCodes,
    isLoadingRatingCodes,
    onLoadRatingCodes,
    onAddPendingRating,
    onRemovePendingRating,
    onUpdatePendingRating,
    onSaveRating,
    onDeleteRating,
}: RatingSectionProps) => {
    const { t } = useLanguage()

    // Inline form state
    const [showAddForm, setShowAddForm] = useState(false)
    const [agencyCode, setAgencyCode] = useState('')
    const [ratingCode, setRatingCode] = useState('')
    const [effectiveFrom, setEffectiveFrom] = useState(getTodayApiFormat())
    const [effectiveTo, setEffectiveTo] = useState('')
    const [remarks, setRemarks] = useState('')
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Editing state - tracks which Rating is being edited
    const [editingRatingId, setEditingRatingId] = useState<string | null>(null)
    const [editingPendingId, setEditingPendingId] = useState<string | null>(
        null
    )

    // Load rating codes when agency changes
    useEffect(() => {
        if (agencyCode) {
            onLoadRatingCodes(agencyCode)
            // Only reset rating code if not editing (to preserve the value when editing)
            if (!editingRatingId && !editingPendingId) {
                setRatingCode('')
            }
        }
    }, [agencyCode, onLoadRatingCodes, editingRatingId, editingPendingId])

    const resetForm = () => {
        setAgencyCode('')
        setRatingCode('')
        setEffectiveFrom(getTodayApiFormat())
        setEffectiveTo('')
        setRemarks('')
        setFormErrors({})
        setShowAddForm(false)
        setEditingRatingId(null)
        setEditingPendingId(null)
    }

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {}
        if (!agencyCode) {
            errors.agencyCode = t(
                'validation.required',
                'This field is required'
            )
        }
        if (!ratingCode) {
            errors.ratingCode = t(
                'validation.required',
                'This field is required'
            )
        }
        if (!effectiveFrom) {
            errors.effectiveFrom = t(
                'validation.required',
                'This field is required'
            )
        }
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    // Start editing an existing Rating (API record in edit mode)
    const handleEditRating = (rating: ReinsurerRatingRecord) => {
        setEditingRatingId(rating.reinsurercredithistoryid)
        setEditingPendingId(null)
        setAgencyCode(rating.agencycode)
        // Load rating codes for the agency first, then set the rating code
        onLoadRatingCodes(rating.agencycode)
        setRatingCode(rating.ratingcode)
        setEffectiveFrom(rating.effectivefrom?.split('T')[0] || '')
        setEffectiveTo(rating.effectiveto?.split('T')[0] || '')
        setRemarks(rating.remarks || '')
        setFormErrors({})
        setShowAddForm(true)
    }

    // Start editing a pending Rating (local record in add mode)
    const handleEditPendingRating = (rating: PendingRating) => {
        setEditingPendingId(rating.tempId)
        setEditingRatingId(null)
        setAgencyCode(rating.agencyCode)
        // Load rating codes for the agency first, then set the rating code
        onLoadRatingCodes(rating.agencyCode)
        setRatingCode(rating.ratingCode)
        setEffectiveFrom(rating.effectiveFrom)
        setEffectiveTo(rating.effectiveTo)
        setRemarks(rating.remarks)
        setFormErrors({})
        setShowAddForm(true)
    }

    const handleSave = async () => {
        if (!validateForm()) return

        if (isEditMode) {
            // In edit mode, save directly to API
            setIsSaving(true)
            const success = await onSaveRating(reinsurerCode, {
                reinsurercredithistoryid: editingRatingId || undefined,
                agencyCode,
                ratingCode,
                effectiveFrom,
                effectiveTo,
                remarks,
            })
            setIsSaving(false)
            if (success) {
                resetForm()
            }
        } else {
            // In add mode, handle pending list
            const agencyName =
                ratingAgencies.find((a) => a.value === agencyCode)?.label ||
                agencyCode
            const ratingName =
                ratingCodes.find((r) => r.value === ratingCode)?.label ||
                ratingCode

            if (editingPendingId) {
                // Update existing pending Rating
                onUpdatePendingRating(editingPendingId, {
                    tempId: editingPendingId,
                    agencyCode,
                    agencyName,
                    ratingCode,
                    ratingName,
                    effectiveFrom,
                    effectiveTo,
                    remarks,
                })
            } else {
                // Add new pending Rating
                const newRating: PendingRating = {
                    tempId: `temp-${Date.now()}`,
                    agencyCode,
                    agencyName,
                    ratingCode,
                    ratingName,
                    effectiveFrom,
                    effectiveTo,
                    remarks,
                }
                onAddPendingRating(newRating)
            }
            resetForm()
        }
    }

    const formatDate = (dateStr: string | null) => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleDateString()
    }

    const getAgencyName = (code: string) => {
        const agency = ratingAgencies.find((a) => a.value === code)
        return agency?.label || code
    }

    // Combine existing rating list (edit mode) with pending list (add mode)
    const displayList = isEditMode ? ratingList : pendingRatingList
    const isEditing = editingRatingId !== null || editingPendingId !== null
    const activeRatingAgencies = ratingAgencies.filter((item) => item.active)
    return (
        <FormSection
            step={5}
            icon={<Award />}
            title={t(
                'reinsurance.pages.reinsurers.ratingInfo',
                'Credit Ratings *'
            )}
            subtitle={t(
                'reinsurance.pages.reinsurers.ratingInfoSubtitle',
                'At least one credit rating is required'
            )}
            theme="amber"
            compact
        >
            <div className="space-y-4">
                {/* Error Message */}
                {hasError && errorMessage && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-sm text-red-600 dark:text-red-400">
                            {errorMessage}
                        </p>
                    </div>
                )}

                {/* Rating List */}
                {isLoading ? (
                    <div className="text-center py-4 text-gray-500">
                        {t('common.loading', 'Loading...')}
                    </div>
                ) : displayList.length === 0 && !showAddForm ? (
                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                        {t(
                            'reinsurance.pages.reinsurers.noRatings',
                            'No credit ratings added yet'
                        )}
                    </div>
                ) : displayList.length > 0 ? (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-800">
                                <tr>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.agency',
                                            'Agency'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.rating',
                                            'Rating'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.effectiveFrom',
                                            'Effective From'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.effectiveTo',
                                            'Effective To'
                                        )}
                                    </th>
                                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                        {t('common.actions', 'Actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                {isEditMode
                                    ? // Edit mode - show existing rating records
                                      ratingList.map((rating) => (
                                          <tr
                                              key={
                                                  rating.reinsurercredithistoryid
                                              }
                                          >
                                              <td className="px-3 py-2 text-xs text-gray-900 dark:text-gray-100">
                                                  {getAgencyName(
                                                      rating.agencycode
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-xs font-medium text-gray-900 dark:text-gray-100">
                                                  {rating.ratingcode}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {formatDate(
                                                      rating.effectivefrom
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {rating.effectiveto ? (
                                                      formatDate(
                                                          rating.effectiveto
                                                      )
                                                  ) : (
                                                      <span className="text-green-600 dark:text-green-400">
                                                          Current
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-right">
                                                  <div className="flex items-center justify-end gap-1">
                                                      <button
                                                          onClick={() =>
                                                              handleEditRating(
                                                                  rating
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-primary-600 dark:hover:text-primary-400"
                                                          title={t(
                                                              'common.edit',
                                                              'Edit'
                                                          )}
                                                      >
                                                          <Pencil className="w-4 h-4" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onDeleteRating(
                                                                  rating,
                                                                  reinsurerCode
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                                                          title={t(
                                                              'common.delete',
                                                              'Delete'
                                                          )}
                                                      >
                                                          <Trash2 className="w-4 h-4" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))
                                    : // Add mode - show pending rating records
                                      pendingRatingList.map((rating) => (
                                          <tr key={rating.tempId}>
                                              <td className="px-3 py-2 text-xs text-gray-900 dark:text-gray-100">
                                                  {rating.agencyName}
                                              </td>
                                              <td className="px-3 py-2 text-xs font-medium text-gray-900 dark:text-gray-100">
                                                  {rating.ratingCode}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {formatDate(
                                                      rating.effectiveFrom
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                                  {rating.effectiveTo ? (
                                                      formatDate(
                                                          rating.effectiveTo
                                                      )
                                                  ) : (
                                                      <span className="text-green-600 dark:text-green-400">
                                                          Current
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="px-3 py-2 text-right">
                                                  <div className="flex items-center justify-end gap-1">
                                                      <button
                                                          onClick={() =>
                                                              handleEditPendingRating(
                                                                  rating
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-primary-600 dark:hover:text-primary-400"
                                                          title={t(
                                                              'common.edit',
                                                              'Edit'
                                                          )}
                                                      >
                                                          <Pencil className="w-4 h-4" />
                                                      </button>
                                                      <button
                                                          onClick={() =>
                                                              onRemovePendingRating(
                                                                  rating.tempId
                                                              )
                                                          }
                                                          className="p-1 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                                                          title={t(
                                                              'common.delete',
                                                              'Delete'
                                                          )}
                                                      >
                                                          <Trash2 className="w-4 h-4" />
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))}
                            </tbody>
                        </table>
                    </div>
                ) : null}

                {/* Inline Add/Edit Form */}
                {showAddForm && (
                    <div className="border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 space-y-4">
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                {isEditing
                                    ? t(
                                          'reinsurance.pages.reinsurers.editRating',
                                          'Edit Credit Rating'
                                      )
                                    : t(
                                          'reinsurance.pages.reinsurers.addRating',
                                          'Add Credit Rating'
                                      )}
                            </h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.reinsurerRatings.agency',
                                        'Rating Agency'
                                    )}{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    value={agencyCode}
                                    onChange={(value) =>
                                        setAgencyCode(value as string)
                                    }
                                    options={activeRatingAgencies}
                                    error={formErrors.agencyCode}
                                    size="sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.reinsurerRatings.rating',
                                        'Rating Code'
                                    )}{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    value={ratingCode}
                                    onChange={(value) =>
                                        setRatingCode(value as string)
                                    }
                                    options={ratingCodes}
                                    error={formErrors.ratingCode}
                                    disabled={
                                        !agencyCode || isLoadingRatingCodes
                                    }
                                    size="sm"
                                />
                            </div>
                            <CompactDatePicker
                                label={t(
                                    'reinsurance.pages.reinsurerRatings.effectiveFrom',
                                    'Effective From'
                                )}
                                value={effectiveFrom}
                                onChange={setEffectiveFrom}
                                required
                                error={formErrors.effectiveFrom}
                            />
                            <CompactDatePicker
                                label={t(
                                    'reinsurance.pages.reinsurerRatings.effectiveTo',
                                    'Effective To'
                                )}
                                value={effectiveTo}
                                onChange={setEffectiveTo}
                            />
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.reinsurerRatings.remarks',
                                        'Remarks'
                                    )}
                                </label>
                                <textarea
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder={t(
                                        'reinsurance.pages.reinsurerRatings.remarksPlaceholder',
                                        'e.g., Annual rating review, Rating upgrade, etc.'
                                    )}
                                    rows={2}
                                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-hidden resize-none"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={resetForm}
                                disabled={isSaving}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleSave}
                                loading={isSaving}
                            >
                                {isEditing
                                    ? t('common.update', 'Update')
                                    : t('common.add', 'Add')}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Add Button */}
                {!showAddForm && (
                    <div className="flex justify-end">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={() => setShowAddForm(true)}
                        >
                            {t(
                                'reinsurance.pages.reinsurers.addRating',
                                'Add Rating'
                            )}
                        </Button>
                    </div>
                )}
            </div>
        </FormSection>
    )
}

// ============================================================================
// BANK DETAILS TAB
// ============================================================================

interface BankDetailsTabProps {
    isEditMode: boolean
    reinsurerCode: string
    bankAccounts: ReinsurerBankAccount[]
    isLoading: boolean
    pendingBankList: PendingBankAccount[]
    onAddPending: (bank: PendingBankAccount) => void
    onRemovePending: (tempId: string) => void
    onUpdatePending: (tempId: string, bank: PendingBankAccount) => void
    onSave: (
        reinsurerCode: string,
        bankData: {
            reinsurerBankAccountId?: number
            accountType: 'SAVINGS' | 'CURRENT'
            bankName: string
            branchName?: string
            accountNumber: string
            accountName: string
            ifscCode?: string
            swiftCode?: string
            ibanNumber?: string
            isDefault: boolean
        }
    ) => Promise<boolean>
    onDelete: (account: ReinsurerBankAccount) => void
}

const BankDetailsTab = ({
    isEditMode,
    reinsurerCode,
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
        accountType: 'SAVINGS' as 'SAVINGS' | 'CURRENT',
        bankName: '',
        branchName: '',
        accountNumber: '',
        accountName: '',
        ifscCode: '',
        swiftCode: '',
        ibanNumber: '',
        isDefault: false,
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const emptyForm = {
        accountType: 'SAVINGS' as const,
        bankName: '',
        branchName: '',
        accountNumber: '',
        accountName: '',
        ifscCode: '',
        swiftCode: '',
        ibanNumber: '',
        isDefault: false,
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
        if (!form.accountName.trim()) e.accountName = 'This field is required'
        // IFSC code validation: 4 letters + 0 + 6 alphanumeric characters
        if (form.ifscCode.trim()) {
            const ifscPattern = /^[A-Z]{4}0[A-Z0-9]{6}$/
            if (!ifscPattern.test(form.ifscCode.trim().toUpperCase())) {
                e.ifscCode = 'Invalid IFSC code format (e.g., SBIN0001234)'
            }
        }
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSaveClick = async () => {
        if (!validate()) return
        if (isEditMode) {
            setIsSaving(true)
            const ok = await onSave(reinsurerCode, {
                ...(editingAccountId
                    ? { reinsurerBankAccountId: editingAccountId }
                    : {}),
                ...form,
            })
            setIsSaving(false)
            if (ok) resetForm()
        } else {
            if (editingTempId) {
                onUpdatePending(editingTempId, {
                    ...form,
                    bankCode: '',
                    branchCode: '',
                    tempId: editingTempId,
                })
            } else {
                onAddPending({
                    ...form,
                    bankCode: '',
                    branchCode: '',
                    tempId: crypto.randomUUID(),
                })
            }
            resetForm()
        }
    }

    // Edit existing API record inline
    const handleEditExisting = (bank: ReinsurerBankAccount) => {
        setForm({
            accountType:
                bank.accountType === 'SAVINGS' || bank.accountType === 'CURRENT'
                    ? bank.accountType
                    : 'SAVINGS',
            bankName: bank.bankName,
            branchName: bank.branchName || '',
            accountNumber: bank.accountNumber,
            accountName: bank.accountName,
            ifscCode: bank.ifscCode || '',
            swiftCode: bank.swiftCode || '',
            ibanNumber: bank.ibanNumber || '',
            isDefault: bank.isDefault,
        })
        setEditingAccountId(bank.reinsurerBankAccountId)
        setEditingTempId(null)
        setErrors({})
        setShowForm(true)
    }

    // Edit pending record inline
    const handleEditPending = (bank: PendingBankAccount) => {
        setForm({
            accountType: bank.accountType,
            bankName: bank.bankName,
            branchName: bank.branchName,
            accountNumber: bank.accountNumber,
            accountName: bank.accountName,
            ifscCode: bank.ifscCode,
            swiftCode: bank.swiftCode,
            ibanNumber: bank.ibanNumber,
            isDefault: bank.isDefault,
        })
        setEditingTempId(bank.tempId)
        setEditingAccountId(null)
        setErrors({})
        setShowForm(true)
    }

    const accountTypeOptions = [
        { value: 'SAVINGS', label: 'Savings' },
        { value: 'CURRENT', label: 'Current' },
    ]

    const rows = isEditMode ? bankAccounts : pendingBankList

    // Check if there's already a primary account (excluding the one being edited)
    const hasPrimaryAccount = isEditMode
        ? bankAccounts.some(
              (bank) =>
                  bank.isDefault &&
                  bank.reinsurerBankAccountId !== editingAccountId
          )
        : pendingBankList.some(
              (bank) => bank.isDefault && bank.tempId !== editingTempId
          )

    // Show checkbox only if: no primary exists OR we're editing the primary account
    const isEditingPrimaryAccount = isEditMode
        ? bankAccounts.find(
              (bank) => bank.reinsurerBankAccountId === editingAccountId
          )?.isDefault
        : pendingBankList.find((bank) => bank.tempId === editingTempId)
              ?.isDefault

    const canSetAsPrimary = !hasPrimaryAccount || isEditingPrimaryAccount

    return (
        <FormSection
            step={1}
            icon={<Building />}
            title="Bank Details"
            subtitle="Reinsurer bank account information"
            theme="emerald"
            compact
        >
            <div className="space-y-4">
                {/* Inline form */}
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
                                            v as 'SAVINGS' | 'CURRENT'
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
                                label="Account Name"
                                value={form.accountName}
                                onChange={(e) =>
                                    updateField('accountName', e.target.value)
                                }
                                required
                                error={errors.accountName}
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
                                        e.target.value.toUpperCase()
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
                                label="IBAN Number"
                                value={form.ibanNumber}
                                onChange={(e) =>
                                    updateField('ibanNumber', e.target.value)
                                }
                                size="sm"
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            {canSetAsPrimary ? (
                                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.isDefault}
                                        onChange={(e) =>
                                            updateField(
                                                'isDefault',
                                                e.target.checked
                                            )
                                        }
                                        className="w-3 h-3 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                                    />
                                    Set as default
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

                {/* List */}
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
                                        Account Number
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Type
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Account Name
                                    </th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {isEditMode
                                    ? (
                                          bankAccounts as ReinsurerBankAccount[]
                                      ).map((bank) => (
                                          <tr
                                              key={bank.reinsurerBankAccountId}
                                              className="bg-white dark:bg-slate-800/40"
                                          >
                                              <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                                  <span className="mr-2">
                                                      {bank.bankName}
                                                  </span>
                                                  {bank.isDefault && (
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
                                                  {bank.accountName}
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
                                    : (
                                          pendingBankList as PendingBankAccount[]
                                      ).map((bank) => (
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
                                                  {bank.accountType ===
                                                  'SAVINGS'
                                                      ? 'Savings'
                                                      : 'Current'}
                                              </td>
                                              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                  {bank.accountName}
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

                {/* Add button */}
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
    reinsurerCode: string
    contacts: ReinsurerContact[]
    isLoading: boolean
    pendingContactList: PendingContact[]
    onAddPending: (contact: PendingContact) => void
    onRemovePending: (tempId: string) => void
    onUpdatePending: (tempId: string, contact: PendingContact) => void
    onSave: (
        reinsurerCode: string,
        contactData: {
            reinsurerContactId?: number
            addressType: 'GENERAL' | 'CLAIMS' | 'UNDERWRITING' | 'ACCOUNTING'
            contactPersonName: string
            designation?: string
            telephone?: string
            mobile?: string
            fax?: string
            email?: string
            isPrimary: boolean
        }
    ) => Promise<boolean>
    onDelete: (contact: ReinsurerContact) => void
}

const ContactsTab = ({
    isEditMode,
    reinsurerCode,
    contacts,
    isLoading,
    pendingContactList,
    onAddPending,
    onRemovePending,
    onUpdatePending,
    onSave,
    onDelete,
}: ContactsTabProps) => {
    const { t: _t } = useLanguage()
    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editingContactId, setEditingContactId] = useState<number | null>(
        null
    )
    const [form, setForm] = useState<Omit<PendingContact, 'tempId'>>({
        addressType: 'GENERAL',
        contactPersonName: '',
        designation: '',
        telephone: '',
        mobile: '',
        fax: '',
        email: '',
        isPrimary: false,
    })
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    const resetForm = () => {
        setForm({
            addressType: 'GENERAL',
            contactPersonName: '',
            designation: '',
            telephone: '',
            mobile: '',
            fax: '',
            email: '',
            isPrimary: false,
        })
        setErrors({})
        setShowForm(false)
        setEditingId(null)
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
        if (!form.contactPersonName.trim())
            e.contactPersonName = 'This field is required'
        if (!form.mobile.trim()) {
            e.mobile = 'This field is required'
        } else if (!/^[0-9]{10}$/.test(form.mobile.trim())) {
            e.mobile = 'Enter a valid 10-digit mobile number'
        }
        if (
            form.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        ) {
            e.email = 'Enter a valid email address'
        }
        if (
            form.telephone.trim() &&
            !/^\+?[0-9]{7,15}$/.test(form.telephone.trim())
        ) {
            e.telephone = 'Enter a valid phone number (7–15 digits)'
        }
        // Fax validation (optional but must be valid if provided)
        if (form.fax.trim() && !/^\+?[0-9]{7,15}$/.test(form.fax.trim())) {
            e.fax = 'Enter a valid fax number (7–15 digits)'
        }
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSave = async () => {
        if (!validate()) return
        if (isEditMode) {
            setIsSaving(true)
            const ok = await onSave(reinsurerCode, {
                ...(editingContactId
                    ? { reinsurerContactId: editingContactId }
                    : {}),
                addressType: form.addressType,
                contactPersonName: form.contactPersonName,
                designation: form.designation || undefined,
                telephone: form.telephone || undefined,
                mobile: form.mobile || undefined,
                fax: form.fax || undefined,
                email: form.email || undefined,
                isPrimary: form.isPrimary,
            })
            setIsSaving(false)
            if (ok) resetForm()
        } else {
            if (editingId) {
                onUpdatePending(editingId, { ...form, tempId: editingId })
            } else {
                onAddPending({ ...form, tempId: crypto.randomUUID() })
            }
            resetForm()
        }
    }

    const handleEditPending = (contact: PendingContact) => {
        const { tempId, ...rest } = contact
        setForm(rest)
        setEditingId(tempId)
        setEditingContactId(null)
        setErrors({})
        setShowForm(true)
    }

    const handleEditExisting = (contact: ReinsurerContact) => {
        setForm({
            addressType: contact.addressType,
            contactPersonName: contact.contactPersonName,
            designation: contact.designation ?? '',
            telephone: contact.telephone ?? '',
            mobile: contact.mobile ?? '',
            fax: contact.fax ?? '',
            email: contact.email ?? '',
            isPrimary: contact.isPrimary,
        })
        setEditingId(null)
        setEditingContactId(contact.reinsurerContactId)
        setErrors({})
        setShowForm(true)
    }

    const addressTypeOptions = [
        { value: 'GENERAL', label: 'General' },
        { value: 'CLAIMS', label: 'Claims' },
        { value: 'UNDERWRITING', label: 'Underwriting' },
        { value: 'ACCOUNTING', label: 'Accounting' },
    ]

    // Check if there's already a primary contact (excluding the one being edited)
    const hasPrimaryContact = isEditMode
        ? contacts.some(
              (contact) =>
                  contact.isPrimary &&
                  contact.reinsurerContactId !== editingContactId
          )
        : pendingContactList.some(
              (contact) => contact.isPrimary && contact.tempId !== editingId
          )

    // Show checkbox only if: no primary exists OR we're editing the primary contact
    const isEditingPrimaryContact = isEditMode
        ? contacts.find(
              (contact) => contact.reinsurerContactId === editingContactId
          )?.isPrimary
        : pendingContactList.find((contact) => contact.tempId === editingId)
              ?.isPrimary

    const canSetAsPrimary = !hasPrimaryContact || isEditingPrimaryContact

    return (
        <FormSection
            step={1}
            icon={<FileText />}
            title="Contacts"
            subtitle="Reinsurer contact persons"
            theme="rose"
            compact
        >
            <div className="space-y-4">
                {showForm && (
                    <div className="border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20 rounded-lg p-3 space-y-3">
                        <div className="grid grid-cols-3 gap-3">
                            <Input
                                label="Contact Person Name"
                                value={form.contactPersonName}
                                onChange={(e) =>
                                    updateField(
                                        'contactPersonName',
                                        e.target.value
                                    )
                                }
                                required
                                error={errors.contactPersonName}
                                size="sm"
                            />
                            <Input
                                label="Designation"
                                value={form.designation}
                                onChange={(e) =>
                                    updateField('designation', e.target.value)
                                }
                                size="sm"
                            />
                            <div>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Contact Type{' '}
                                    <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    value={form.addressType}
                                    onChange={(v) =>
                                        updateField(
                                            'addressType',
                                            v as PendingContact['addressType']
                                        )
                                    }
                                    options={addressTypeOptions}
                                    size="sm"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <Input
                                label="Email"
                                value={form.email}
                                onChange={(e) =>
                                    updateField('email', e.target.value)
                                }
                                error={errors.email}
                                size="sm"
                            />
                            <Input
                                label="Mobile"
                                value={form.mobile}
                                onChange={(e) =>
                                    updateField(
                                        'mobile',
                                        e.target.value
                                            .replace(/\D/g, '')
                                            .slice(0, 10)
                                    )
                                }
                                required
                                error={errors.mobile}
                                size="sm"
                            />
                            <Input
                                label="Telephone"
                                value={form.telephone}
                                onChange={(e) =>
                                    updateField(
                                        'telephone',
                                        e.target.value
                                            .replace(/[^0-9+]/g, '')
                                            .slice(0, 15)
                                    )
                                }
                                error={errors.telephone}
                                placeholder="e.g., +911234567890"
                                size="sm"
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <Input
                                label="Fax"
                                value={form.fax}
                                onChange={(e) =>
                                    updateField(
                                        'fax',
                                        e.target.value
                                            .replace(/[^0-9+]/g, '')
                                            .slice(0, 15)
                                    )
                                }
                                error={errors.fax}
                                placeholder="e.g., +911234567890"
                                size="sm"
                            />
                            <div />
                            <div />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                            {canSetAsPrimary ? (
                                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.isPrimary}
                                        onChange={(e) =>
                                            updateField(
                                                'isPrimary',
                                                e.target.checked
                                            )
                                        }
                                        className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                                    />
                                    Primary contact
                                </label>
                            ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                                    Primary contact already exists
                                </span>
                            )}
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={resetForm}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    icon={<Plus />}
                                    onClick={handleSave}
                                    loading={isSaving}
                                >
                                    {editingId || editingContactId
                                        ? 'Update'
                                        : 'Add Contact'}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
                {/* Edit mode: show existing contacts from API */}
                {isEditMode &&
                    (isLoading ? (
                        <p className="text-xs text-slate-400 text-center py-3">
                            Loading...
                        </p>
                    ) : contacts.length > 0 ? (
                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <table className="w-full text-xs">
                                <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                    <tr>
                                        <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                            Name
                                        </th>
                                        <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                            Designation
                                        </th>
                                        <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                            Type
                                        </th>
                                        <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                            Mobile
                                        </th>
                                        <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                            Email
                                        </th>
                                        <th className="px-3 py-2" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                    {contacts.map((contact) => (
                                        <tr
                                            key={contact.reinsurerContactId}
                                            className="bg-white dark:bg-slate-800/40"
                                        >
                                            <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                                <span className="mr-2">
                                                    {contact.contactPersonName}
                                                </span>
                                                {contact.isPrimary && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                        <Check className="w-3 h-3" />
                                                        Primary
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                {contact.designation || '—'}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400 capitalize">
                                                {contact.addressType.toLowerCase()}
                                            </td>
                                            <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                                                {contact.mobile || '—'}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                                {contact.email || '—'}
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
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">
                            No contacts added yet
                        </p>
                    ))}

                {/* Add mode: show pending list */}
                {!isEditMode && pendingContactList.length > 0 && (
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                <tr>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Name
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Designation
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Type
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Mobile
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                                        Email
                                    </th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {pendingContactList.map((contact) => (
                                    <tr
                                        key={contact.tempId}
                                        className="bg-white dark:bg-slate-800/40"
                                    >
                                        <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                                            {contact.contactPersonName}
                                        </td>
                                        <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                            {contact.designation || '—'}
                                        </td>
                                        <td className="px-3 py-2 text-slate-600 dark:text-slate-400 capitalize">
                                            {contact.addressType.toLowerCase()}
                                        </td>
                                        <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">
                                            {contact.mobile}
                                        </td>
                                        <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                            {contact.email || '—'}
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
                )}
                {!isEditMode &&
                    pendingContactList.length === 0 &&
                    !showForm && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">
                            No contacts added yet
                        </p>
                    )}

                {/* Add button */}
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
