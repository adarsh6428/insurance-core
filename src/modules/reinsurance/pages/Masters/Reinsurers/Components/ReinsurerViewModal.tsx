/**
 * ReinsurerViewModal - Modal for viewing reinsurer details with tabbed content
 * Includes: Details (with FRN and Ratings), Bank Accounts, and Contacts tabs
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import type {
    PartnerMaster,
    ReinsurerBankAccount,
    ReinsurerContact,
} from '@/types/reinsurance'
import { clsx } from 'clsx'
import {
    Award,
    Building,
    Building2,
    Calendar,
    Check,
    FileText,
    Loader2,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Smartphone,
    Shield,
    Star,
    User,
} from 'lucide-react'
import { useState } from 'react'
import type { FRNMaster, ReinsurerRatingRecord } from './types'

type TabType = 'details' | 'bankAccounts' | 'contacts'

interface ReinsurerViewModalProps {
    isOpen: boolean
    reinsurer: PartnerMaster | null
    reinsurerName: string
    bankAccounts: ReinsurerBankAccount[]
    contacts: ReinsurerContact[]
    isLoadingBankAccounts: boolean
    isLoadingContacts: boolean
    onClose: () => void
    onEdit: () => void
    // FRN props
    frnList: FRNMaster[]
    isLoadingFrn: boolean
    // Rating props
    ratingList: ReinsurerRatingRecord[]
    isLoadingRating: boolean
    // Lookup data
    countryOptions?: Array<{ value: string; label: string }>
}

const formatDate = (date?: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export const ReinsurerViewModal = ({
    isOpen,
    reinsurer,
    reinsurerName,
    bankAccounts,
    contacts,
    isLoadingBankAccounts,
    isLoadingContacts,
    onClose,
    onEdit,
    // FRN props
    frnList,
    isLoadingFrn,
    // Rating props
    ratingList,
    isLoadingRating,
    // Lookup data
    countryOptions = [],
}: ReinsurerViewModalProps) => {
    const { t } = useLanguage()
    const [activeTab, setActiveTab] = useState<TabType>('details')

    if (!reinsurer) return null

    const tabs = [
        {
            id: 'details' as TabType,
            label: t('reinsurance.pages.reinsurers.details', 'Details'),
            icon: Building,
        },
        {
            id: 'bankAccounts' as TabType,
            label: t(
                'reinsurance.pages.reinsurers.bankAccounts',
                'Bank Accounts'
            ),
            icon: Building2,
            count: bankAccounts.length,
        },
        {
            id: 'contacts' as TabType,
            label: t('reinsurance.pages.reinsurers.contacts', 'Contacts'),
            icon: User,
            count: contacts.length,
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            closable={true}
            title={t(
                'reinsurance.pages.reinsurers.viewReinsurer',
                'Reinsurer Details'
            )}
            icon={<Building className="w-5 h-5" />}
            size="xl"
            className="h-[85vh]"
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
                <div className="flex items-start gap-3 p-2 bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 rounded-xl border border-primary-100 dark:border-primary-700/40">
                    <div className="p-2 bg-primary-100 dark:bg-primary-900/40 rounded-xl">
                        <Building className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-mono text-xs font-medium text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 px-2 py-0.5 rounded">
                                {reinsurer.partnercode}
                            </span>
                            <span
                                className={clsx(
                                    'px-2 py-0.5 text-xs font-medium rounded-full',
                                    reinsurer.isactive
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                )}
                            >
                                {reinsurer.isactive
                                    ? t('common.active', 'Active')
                                    : t('common.inactive', 'Inactive')}
                            </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {reinsurer.partnername}
                        </h3>
                        {reinsurer.metadata?.reinsurertype && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {(() => {
                                    const typeMap: Record<string, string> = {
                                        IR: 'Indian Reinsurer',
                                        FRB: 'Foreign Reinsurance Branch',
                                        IIO: 'International Insurance Organisation',
                                        CBR: 'Cross Border Reinsurer',
                                        LLO: "Lloyd's of London",
                                        NLO: "Non-Lloyd's Reinsurer",
                                    }
                                    return (
                                        typeMap[
                                            reinsurer.metadata.reinsurertype
                                        ] || reinsurer.metadata.reinsurertype
                                    )
                                })()}
                            </p>
                        )}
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
                    {activeTab === 'details' && (
                        <DetailsTab
                            reinsurer={reinsurer}
                            frnList={frnList}
                            isLoadingFrn={isLoadingFrn}
                            ratingList={ratingList}
                            isLoadingRating={isLoadingRating}
                            countryOptions={countryOptions}
                        />
                    )}
                    {activeTab === 'bankAccounts' && (
                        <BankAccountsTab
                            reinsurerName={reinsurerName}
                            accounts={bankAccounts}
                            isLoading={isLoadingBankAccounts}
                        />
                    )}
                    {activeTab === 'contacts' && (
                        <ContactsTab
                            reinsurerName={reinsurerName}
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
    reinsurer: PartnerMaster
    frnList: FRNMaster[]
    isLoadingFrn: boolean
    ratingList: ReinsurerRatingRecord[]
    isLoadingRating: boolean
    countryOptions: Array<{ value: string; label: string }>
}

const DetailsTab = ({
    reinsurer,
    frnList,
    isLoadingFrn,
    ratingList,
    isLoadingRating,
    countryOptions,
}: DetailsTabProps) => {
    const { t } = useLanguage()
    const metadata = reinsurer.metadata

    // Helper to get country name from country code
    const getCountryName = (
        countryCode?: string,
        countryName?: string
    ): string => {
        if (countryName) return countryName
        if (!countryCode) return '-'
        const country = countryOptions.find((opt) => opt.value === countryCode)
        return country?.label || countryCode
    }

    return (
        <div className="space-y-3">
            {/* Basic Information */}
            <Section
                title={t(
                    'reinsurance.pages.reinsurers.basicInfo',
                    'Basic Information'
                )}
                icon={<Building className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.reinsurerType',
                            'Reinsurer Type'
                        )}
                        value={(() => {
                            const typeCode = metadata?.reinsurertype
                            const typeMap: Record<string, string> = {
                                IR: 'Indian Reinsurer',
                                FRB: 'Foreign Reinsurance Branch',
                                IIO: 'International Insurance Organisation',
                                CBR: 'Cross Border Reinsurer',
                                LLO: "Lloyd's of London",
                                NLO: "Non-Lloyd's Reinsurer",
                            }
                            return typeCode
                                ? typeMap[typeCode] || typeCode
                                : '-'
                        })()}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.partnerSubType',
                            'Partner Category'
                        )}
                        value={metadata?.partnersubtype || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.countryForTaxation',
                            'Country For Taxation'
                        )}
                        value={getCountryName(
                            metadata?.countrycode,
                            metadata?.countryname
                        )}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.currency',
                            'Currency'
                        )}
                        value={metadata?.currencycode || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.website',
                            'Website'
                        )}
                        value={metadata?.website || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.panNo',
                            'PAN Number'
                        )}
                        value={metadata?.panno || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.gstNo',
                            'GST Number'
                        )}
                        value={metadata?.gstno || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.tanNo',
                            'TAN Number'
                        )}
                        value={metadata?.tanno || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.status',
                            'Status'
                        )}
                        value={
                            reinsurer.isactive
                                ? t('common.active', 'Active')
                                : t('common.inactive', 'Inactive')
                        }
                    />
                </div>
            </Section>

            {/* Registered Address */}
            <Section
                title={t(
                    'reinsurance.pages.reinsurers.registeredAddress',
                    'Registered Address'
                )}
                icon={<MapPin className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.addressLine1',
                            'Address Line 1'
                        )}
                        value={metadata?.addressline1 || '-'}
                        fullWidth
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.addressLine2',
                            'Address Line 2'
                        )}
                        value={metadata?.addressline2 || '-'}
                        fullWidth
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.cityName',
                            'City'
                        )}
                        value={metadata?.cityname || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.stateName',
                            'State'
                        )}
                        value={metadata?.statename || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.pinCode',
                            'PIN Code'
                        )}
                        value={metadata?.pincode || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.countryName',
                            'Country'
                        )}
                        value={getCountryName(
                            metadata?.addresscountrycode,
                            metadata?.countryname
                        )}
                    />
                </div>
            </Section>

            {/* Regulatory Information */}
            <Section
                title={t(
                    'reinsurance.pages.reinsurers.regulatoryInfo',
                    'Regulatory Information'
                )}
                icon={<Shield className="w-4 h-4" />}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.irdaiRegNo',
                            'IRDAI Registration No'
                        )}
                        value={metadata?.irdairegistrationno || '-'}
                    />
                    <InfoItem
                        label={t(
                            'reinsurance.pages.reinsurers.registrationDate',
                            'Registration Date'
                        )}
                        value={formatDate(metadata?.registrationdate)}
                    />
                </div>
            </Section>

            {/* Filing Reference Numbers (FRN) */}
            <Section
                title={t(
                    'reinsurance.pages.reinsurers.frnInfo',
                    'Filing Reference Numbers'
                )}
                icon={<FileText className="w-4 h-4" />}
            >
                {isLoadingFrn ? (
                    <div className="flex items-center gap-2 py-3">
                        <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                        <span className="text-sm text-gray-500">
                            {t('common.loading', 'Loading...')}
                        </span>
                    </div>
                ) : frnList.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
                        {t(
                            'reinsurance.pages.reinsurers.noFrnRecords',
                            'No FRN records found'
                        )}
                    </p>
                ) : (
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
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                {frnList.map((frn) => (
                                    <tr key={frn.frnmasterid}>
                                        <td className="px-3 py-1.5 text-xs font-medium text-gray-900 dark:text-gray-100">
                                            {frn.frnnumber}
                                        </td>
                                        <td className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400">
                                            {formatDate(frn.validfrom)}
                                        </td>
                                        <td className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400">
                                            {frn.validto ? (
                                                formatDate(frn.validto)
                                            ) : (
                                                <span className="text-green-600 dark:text-green-400 font-medium">
                                                    Active
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>

            {/* Credit Ratings */}
            <Section
                title={t(
                    'reinsurance.pages.reinsurers.ratingInfo',
                    'Credit Ratings'
                )}
                icon={<Award className="w-4 h-4" />}
            >
                {isLoadingRating ? (
                    <div className="flex items-center gap-2 py-3">
                        <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                        <span className="text-sm text-gray-500">
                            {t('common.loading', 'Loading...')}
                        </span>
                    </div>
                ) : ratingList.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
                        {t(
                            'reinsurance.pages.reinsurers.noRatingRecords',
                            'No rating records found'
                        )}
                    </p>
                ) : (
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
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                                {ratingList.map((rating) => (
                                    <tr key={rating.reinsurercredithistoryid}>
                                        <td className="px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100">
                                            {rating.agencycode}
                                        </td>
                                        <td className="px-3 py-1.5">
                                            <div className="flex items-center gap-1.5">
                                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                                                <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                                                    {rating.ratingcode}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400">
                                            {formatDate(rating.effectivefrom)}
                                        </td>
                                        <td className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400">
                                            {rating.effectiveto ? (
                                                formatDate(rating.effectiveto)
                                            ) : (
                                                <span className="text-green-600 dark:text-green-400 font-medium">
                                                    Current
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>
        </div>
    )
}

// ============================================================================
// BANK ACCOUNTS TAB
// ============================================================================

interface BankAccountsTabProps {
    reinsurerName: string
    accounts: ReinsurerBankAccount[]
    isLoading: boolean
}

const BankAccountsTab = ({
    reinsurerName,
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
                        'reinsurance.pages.reinsurers.loadingBankAccounts',
                        'Loading bank accounts...'
                    )}
                </span>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary-500" />
                {t(
                    'reinsurance.pages.reinsurers.bankAccountsFor',
                    'Bank Accounts for {{reinsurer}}',
                    { reinsurer: reinsurerName }
                )}
            </h3>

            {accounts.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 dark:bg-slate-700/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-600/50">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg inline-flex mb-2">
                        <Building2 className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.reinsurers.noBankAccounts',
                            'No bank accounts found'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {accounts.map((account) => (
                        <div
                            key={account.reinsurerBankAccountId}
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
                                            <span
                                                className={clsx(
                                                    'px-2 py-0.5 text-xs font-medium rounded-full',
                                                    account.status === 'ACTIVE'
                                                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                                )}
                                            >
                                                {account.status}
                                            </span>
                                            {account.isDefault && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                    <Check className="w-3 h-3" />
                                                    {t(
                                                        'reinsurance.pages.reinsurers.default',
                                                        'Default'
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
                                        Account Name
                                    </p>
                                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                                        {account.accountName}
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
                                {account.ibanNumber && (
                                    <div>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                            IBAN
                                        </p>
                                        <p className="text-xs font-mono font-medium text-slate-800 dark:text-slate-200">
                                            {account.ibanNumber}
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
    reinsurerName: string
    contacts: ReinsurerContact[]
    isLoading: boolean
}

const ContactsTab = ({
    reinsurerName,
    contacts,
    isLoading,
}: ContactsTabProps) => {
    const { t } = useLanguage()

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                <span className="ml-2 text-sm text-gray-500">
                    {t(
                        'reinsurance.pages.reinsurers.loadingContacts',
                        'Loading contacts...'
                    )}
                </span>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <User className="w-4 h-4 text-primary-500" />
                {t(
                    'reinsurance.pages.reinsurers.contactsFor',
                    'Contacts for {{reinsurer}}',
                    { reinsurer: reinsurerName }
                )}
            </h3>

            {contacts.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 dark:bg-slate-700/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-600/50">
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg inline-flex mb-2">
                        <User className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.reinsurers.noContacts',
                            'No contacts found'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {contacts.map((contact) => (
                        <div
                            key={contact.reinsurerContactId}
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
                                                {contact.contactPersonName}
                                            </h4>
                                            {contact.designation && (
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {contact.designation}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded capitalize">
                                                {contact.addressType.toLowerCase()}
                                            </span>
                                            {contact.isPrimary && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                                                    <Check className="w-3 h-3" />
                                                    {t(
                                                        'reinsurance.pages.reinsurers.primary',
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
                                {contact.telephone && (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                                        {contact.telephone}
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
