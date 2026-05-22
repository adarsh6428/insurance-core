/**
 * BrokerViewModal - Modal for viewing broker details with tabbed content
 * Includes: Details, Bank Accounts, and Contacts tabs
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import type {
    Broker,
    BrokerBankAccount,
    BrokerContact,
    BrokerType,
} from '@/types/reinsurance'
import { clsx } from 'clsx'
import {
    Building,
    Building2,
    Check,
    FileCheck,
    FileText,
    Loader2,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Shield,
    Smartphone,
    User,
    Users,
} from 'lucide-react'
import { useState } from 'react'

type TabType = 'details' | 'bankAccounts' | 'contacts'

interface BrokerViewModalProps {
    isOpen: boolean
    broker: Broker | null
    brokerName: string
    bankAccounts: BrokerBankAccount[]
    contacts: BrokerContact[]
    isLoadingBankAccounts: boolean
    isLoadingContacts: boolean
    onClose: () => void
    onEdit: () => void
}

const formatDate = (date?: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const getBrokerTypeLabel = (type: BrokerType) => {
    const labels: Record<BrokerType, string> = {
        DIRECT: 'Direct',
        COMPOSITE: 'Composite',
        SPECIALIST: 'Specialist',
    }
    return labels[type] || type
}

export const BrokerViewModal = ({
    isOpen,
    broker,
    brokerName,
    bankAccounts,
    contacts,
    isLoadingBankAccounts,
    isLoadingContacts,
    onClose,
    onEdit,
}: BrokerViewModalProps) => {
    const { t } = useLanguage()
    const [activeTab, setActiveTab] = useState<TabType>('details')

    if (!broker) return null

    const tabs = [
        {
            id: 'details' as TabType,
            label: t('reinsurance.pages.brokers.details', 'Details'),
            icon: Building,
        },
        {
            id: 'bankAccounts' as TabType,
            label: t('reinsurance.pages.brokers.bankAccounts', 'Bank Accounts'),
            icon: Building2,
            count: bankAccounts.length,
        },
        {
            id: 'contacts' as TabType,
            label: t('reinsurance.pages.brokers.contacts', 'Contacts'),
            icon: User,
            count: contacts.length,
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            closable={true}
            title={t('reinsurance.pages.brokers.viewBroker', 'Broker Details')}
            icon={<Users className="w-5 h-5" />}
            size="xl"
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onEdit}
                        icon={<Pencil />}
                    >
                        {t('common.edit', 'Edit')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3">
                {/* Header Card */}
                <div className="flex items-start gap-3 p-3 bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 rounded-xl border border-primary-100 dark:border-primary-700/40">
                    <div className="p-2.5 bg-primary-100 dark:bg-primary-900/40 rounded-xl">
                        <Users className="w-7 h-7 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-sm font-medium text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 px-2 py-0.5 rounded">
                                {broker.brokerCode}
                            </span>
                            <span
                                className={clsx(
                                    'px-2 py-0.5 text-xs font-medium rounded-full',
                                    broker.isActive
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                )}
                            >
                                {broker.isActive
                                    ? t('reinsurance.filters.active', 'Active')
                                    : t(
                                          'reinsurance.filters.inactive',
                                          'Inactive'
                                      )}
                            </span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                            {broker.brokerName}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {getBrokerTypeLabel(broker.brokerType)} Broker
                        </p>
                    </div>
                </div>

                {/* Tab Bar */}
                <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-700">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={clsx(
                                'flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors -mb-px',
                                activeTab === tab.id
                                    ? 'text-primary-600 dark:text-primary-400 border-primary-600 dark:border-primary-400'
                                    : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300'
                            )}
                        >
                            <tab.icon className="w-3.5 h-3.5" />
                            {tab.label}
                            {tab.count !== undefined && (
                                <span
                                    className={clsx(
                                        'text-[10px] px-1.5 py-0.5 rounded-full font-medium',
                                        activeTab === tab.id
                                            ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                            : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="min-h-[200px]">
                    {activeTab === 'details' && <DetailsTab broker={broker} />}
                    {activeTab === 'bankAccounts' && (
                        <BankAccountsTab
                            brokerName={brokerName}
                            accounts={bankAccounts}
                            isLoading={isLoadingBankAccounts}
                        />
                    )}
                    {activeTab === 'contacts' && (
                        <ContactsTab
                            brokerName={brokerName}
                            contacts={contacts}
                            isLoading={isLoadingContacts}
                        />
                    )}
                </div>
            </div>
        </Modal>
    )
}

// ============================================================================
// DETAILS TAB
// ============================================================================

interface DetailsTabProps {
    broker: Broker
}

const DetailsTab = ({ broker }: DetailsTabProps) => {
    const { t } = useLanguage()
    const metadata = broker.metadata as Record<string, unknown> | undefined

    // Helper to read from grouped metadata with flat fallback
    const readField = (
        groupKey: string,
        fieldKey: string,
        flatKey: string
    ): string => {
        if (!metadata) return '-'
        const group = metadata[groupKey] as Record<string, unknown> | undefined
        if (group && typeof group === 'object' && group[fieldKey]) {
            return (group[fieldKey] as string) || '-'
        }
        return (metadata[flatKey] as string) || '-'
    }

    return (
        <div className="space-y-4">
            {/* Basic Information */}
            <Section
                title={t(
                    'reinsurance.pages.brokers.basicInfo',
                    'Basic Information'
                )}
                icon={<Building className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t('reinsurance.common.code', 'Code')}
                        value={broker.brokerCode}
                    />
                    <InfoItem
                        label={t('reinsurance.common.type', 'Type')}
                        value={getBrokerTypeLabel(broker.brokerType)}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.brokerName',
                            'Broker Name'
                        )}
                        value={broker.brokerName}
                        fullWidth
                    />
                    <InfoItem
                        label={t('reinsurance.pages.brokers.status', 'Status')}
                        value={
                            broker.isActive
                                ? t('common.active', 'Active')
                                : t('common.inactive', 'Inactive')
                        }
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.countryCode',
                            'Country Code'
                        )}
                        value={
                            (metadata?.countrycode as string) ||
                            readField('address', 'countrycode', 'countrycode')
                        }
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.currency',
                            'Currency'
                        )}
                        value={(metadata?.currency as string) || '-'}
                    />
                </div>
            </Section>

            {/* Tax & Identification */}
            <Section
                title={t(
                    'reinsurance.pages.brokers.taxInfo',
                    'Tax & Identification'
                )}
                icon={<Shield className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.gstNo',
                            'GST Number'
                        )}
                        value={readField('tax', 'gst', 'gstno')}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.panNo',
                            'PAN Number'
                        )}
                        value={readField('tax', 'pan', 'panno')}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.tanNo',
                            'TAN Number'
                        )}
                        value={readField('tax', 'tan', 'tanno')}
                    />
                </div>
            </Section>

            {/* Address Information */}
            <Section
                title={t(
                    'reinsurance.pages.brokers.addressInfo',
                    'Registered Address'
                )}
                icon={<MapPin className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.addressLine1',
                            'Address Line 1'
                        )}
                        value={readField('address', 'line1', 'addressline1')}
                        fullWidth
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.addressLine2',
                            'Address Line 2'
                        )}
                        value={readField('address', 'line2', 'addressline2')}
                        fullWidth
                    />
                    <InfoItem
                        label={t('reinsurance.pages.brokers.cityName', 'City')}
                        value={readField('address', 'city', 'cityname')}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.stateName',
                            'State'
                        )}
                        value={readField('address', 'state', 'statename')}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.pinCode',
                            'PIN Code'
                        )}
                        value={readField('address', 'pincode', 'pincode')}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.countryName',
                            'Country'
                        )}
                        value={readField('address', 'country', 'countryname')}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.countryCode',
                            'Country Code'
                        )}
                        value={readField(
                            'address',
                            'countrycode',
                            'countrycode'
                        )}
                    />
                </div>
            </Section>

            {/* License Information */}
            <Section
                title={t(
                    'reinsurance.pages.brokers.licenseInfo',
                    'License Information'
                )}
                icon={<FileCheck className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t(
                            'reinsurance.tables.headers.license',
                            'License Number'
                        )}
                        value={broker.licenseNumber || '-'}
                        fullWidth
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.licenseValidFrom',
                            'Valid From'
                        )}
                        value={formatDate(broker.licenseValidFrom)}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.brokers.licenseValidTo',
                            'Valid To'
                        )}
                        value={formatDate(broker.licenseValidTo)}
                    />
                </div>
            </Section>

            {/* Remarks Section */}
            {broker.remarks && (
                <Section
                    title={t('reinsurance.common.remarks', 'Remarks')}
                    icon={<FileText className="w-4 h-4" />}
                >
                    <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-transparent dark:border-slate-600/30">
                        <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                            {broker.remarks}
                        </p>
                    </div>
                </Section>
            )}
        </div>
    )
}

// ============================================================================
// BANK ACCOUNTS TAB
// ============================================================================

interface BankAccountsTabProps {
    brokerName: string
    accounts: BrokerBankAccount[]
    isLoading: boolean
}

const BankAccountsTab = ({
    brokerName,
    accounts,
    isLoading,
}: BankAccountsTabProps) => {
    const { t } = useLanguage()

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                <span className="ml-2 text-sm text-gray-500">
                    {t(
                        'reinsurance.pages.brokers.loadingBankAccounts',
                        'Loading bank accounts...'
                    )}
                </span>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary-500" />
                    {t(
                        'reinsurance.pages.brokers.bankAccountsFor',
                        'Bank Accounts for {{broker}}',
                        {
                            broker: brokerName,
                        }
                    )}
                </h3>
            </div>

            {accounts.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 dark:bg-slate-700/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-600/50">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg inline-flex mb-2">
                        <Building2 className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.brokers.noBankAccounts',
                            'No bank accounts found'
                        )}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {t(
                            'reinsurance.pages.brokers.clickAddAccount',
                            'Click "Add Account" to create one'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {accounts.map((account) => (
                        <div
                            key={account.accountId}
                            className="p-2.5 bg-white dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600/40 rounded-lg hover:border-primary-200 dark:hover:border-primary-800/50 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                    <div className="p-1.5 bg-primary-50 dark:bg-primary-900/30 rounded-md shrink-0">
                                        <Building2 className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {account.bankName}
                                            </h4>
                                            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded capitalize">
                                                {account.accountType}
                                            </span>
                                            {account.isPrimary && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded-full">
                                                    <Check className="w-3 h-3" />
                                                    {t(
                                                        'reinsurance.pages.brokers.primary',
                                                        'Primary'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        {account.branchName && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {account.branchName}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 pl-[34px]">
                                <div>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        Account No.
                                    </p>
                                    <p className="text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                                        {account.accountNumber}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        Account Holder
                                    </p>
                                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                                        {account.accountHolderName}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        Type
                                    </p>
                                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 capitalize">
                                        {account.accountType}
                                    </p>
                                </div>
                                {account.ifscCode && (
                                    <div>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                            IFSC
                                        </p>
                                        <p className="text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                                            {account.ifscCode}
                                        </p>
                                    </div>
                                )}
                                {account.swiftCode && (
                                    <div>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                            SWIFT
                                        </p>
                                        <p className="text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                                            {account.swiftCode}
                                        </p>
                                    </div>
                                )}
                                {account.iban && (
                                    <div>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                            IBAN
                                        </p>
                                        <p className="text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                                            {account.iban}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

// ============================================================================
// CONTACTS TAB
// ============================================================================

interface ContactsTabProps {
    brokerName: string
    contacts: BrokerContact[]
    isLoading: boolean
}

const ContactsTab = ({ brokerName, contacts, isLoading }: ContactsTabProps) => {
    const { t } = useLanguage()

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                <span className="ml-2 text-sm text-gray-500">
                    {t(
                        'reinsurance.pages.brokers.loadingContacts',
                        'Loading contacts...'
                    )}
                </span>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <User className="w-4 h-4 text-primary-500" />
                    {t(
                        'reinsurance.pages.brokers.contactsFor',
                        'Contacts for {{broker}}',
                        {
                            broker: brokerName,
                        }
                    )}
                </h3>
            </div>

            {contacts.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 dark:bg-slate-700/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-600/50">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg inline-flex mb-2">
                        <User className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.brokers.noContacts',
                            'No contacts found'
                        )}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {t(
                            'reinsurance.pages.brokers.clickAddContact',
                            'Click "Add Contact" to create one'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {contacts.map((contact) => (
                        <div
                            key={contact.contactId}
                            className="p-2.5 bg-white dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600/40 rounded-lg hover:border-primary-200 dark:hover:border-primary-800/50 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                    <div className="p-1.5 bg-primary-50 dark:bg-primary-900/30 rounded-md shrink-0">
                                        <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {contact.contactPerson}
                                            </h4>
                                            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded capitalize">
                                                {contact.contactType.toLowerCase()}
                                            </span>
                                            {contact.isPrimary && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                    <Check className="w-3 h-3" />
                                                    {t(
                                                        'reinsurance.pages.brokers.primary',
                                                        'Primary'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-2 flex items-center gap-4 pl-[34px] flex-wrap">
                                {contact.email && (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                                        {contact.email}
                                    </span>
                                )}
                                {contact.mobile && (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                        <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                                        {contact.mobile}
                                    </span>
                                )}
                                {contact.phone && (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                                        {contact.phone}
                                    </span>
                                )}
                                {contact.fax && (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                        <span className="text-[10px] text-slate-400 font-medium">
                                            FAX
                                        </span>
                                        {contact.fax}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

interface SectionProps {
    title: string
    icon: React.ReactNode
    children: React.ReactNode
}

const Section = ({ title, icon, children }: SectionProps) => (
    <div className="space-y-2">
        <div className="flex items-center gap-1.5 pb-1.5 border-b border-slate-200 dark:border-slate-600/50">
            <div className="p-1 bg-primary-50 dark:bg-primary-900/40 rounded">
                <span className="text-primary-600 dark:text-primary-400">
                    {icon}
                </span>
            </div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                {title}
            </h4>
        </div>
        {children}
    </div>
)

interface InfoItemProps {
    label: string
    value: string
    fullWidth?: boolean
}

const InfoItem = ({ label, value, fullWidth }: InfoItemProps) => (
    <div
        className={clsx(
            'px-2 py-1.5 bg-slate-50 dark:bg-slate-700/50 rounded-md border border-transparent dark:border-slate-600/30',
            fullWidth && 'col-span-2 sm:col-span-3'
        )}
    >
        <dt className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5">
            {label}
        </dt>
        <dd className="text-xs font-medium text-slate-800 dark:text-slate-200">
            {value}
        </dd>
    </div>
)
