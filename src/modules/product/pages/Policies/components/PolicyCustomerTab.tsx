/**
 * PolicyCustomerTab — Customer tab content showing basic details,
 * communication, addresses, and bank details.
 */
import React from 'react'
import {
    User,
    UserCircle,
    Phone,
    Mail,
    MapPin,
    Landmark,
    Shield,
} from 'lucide-react'
import { InfoItem } from '@/components/ui/InfoItem'
import { DataEmptyState } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type {
    CustomerDetails,
    CustomerAddress,
    CustomerBankDetail,
} from '@/types/customer.types'
import { Section } from './PolicySection'

type TFn = ReturnType<typeof useTranslation>['t']

// ============ CUSTOMER CONTENT ============

export const CustomerContent: React.FC<{
    customer: CustomerDetails | undefined
    customerId: string | undefined
    t: TFn
}> = ({ customer, customerId, t }) => {
    const basic = customer?.basicdetails
    const comm = customer?.communicationdetails
    const addresses = customer?.addressdetails?.addresses || []
    const banks = customer?.bankdetails || []

    if (!customer && !customerId) {
        return (
            <DataEmptyState
                icon={User}
                title={t('policies.noCustomerTitle', 'No Customer Details')}
                message={t(
                    'policies.noCustomerData',
                    'Customer information is not available for this policy'
                )}
            />
        )
    }

    return (
        <div className="space-y-5">
            {/* Basic Details */}
            <Section
                icon={UserCircle}
                iconColor="text-primary-600 dark:text-primary-400"
                iconBg="bg-primary-50 dark:bg-slate-700"
                title={t('policies.customerBasic', 'Basic Details')}
                subtitle={t(
                    'policies.customerBasicDesc',
                    'Customer identity information'
                )}
            >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-5">
                    <InfoItem
                        label={t('policies.customerName', 'Customer Name')}
                        value={
                            <span className="font-semibold tracking-tight">
                                {basic?.fullname ||
                                    [
                                        basic?.title,
                                        basic?.firstname,
                                        basic?.middlename,
                                        basic?.lastname,
                                    ]
                                        .filter(Boolean)
                                        .join(' ') ||
                                    undefined}
                            </span>
                        }
                    />
                    <InfoItem
                        label={t('policies.customerId', 'Customer ID')}
                        value={
                            <span className="font-mono text-sm">
                                {customer?.customerid || customerId}
                            </span>
                        }
                    />
                    {basic?.customertype && (
                        <InfoItem
                            label={t('policies.customerType', 'Customer Type')}
                            value={
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300">
                                    {basic.customertype}
                                </span>
                            }
                        />
                    )}
                    {basic?.holdingtype && (
                        <InfoItem
                            label={t('policies.holdingType', 'Holding Type')}
                            value={basic.holdingtype}
                        />
                    )}
                </div>
            </Section>

            {/* Communication */}
            {comm && (comm.mobileno || comm.emailid) && (
                <Section
                    icon={Phone}
                    iconColor="text-blue-600 dark:text-blue-400"
                    iconBg="bg-blue-50 dark:bg-slate-700"
                    title={t('policies.communicationDetails', 'Communication')}
                    subtitle={t(
                        'policies.communicationDesc',
                        'Contact information'
                    )}
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-5">
                        {comm.mobileno && (
                            <InfoItem
                                icon={<Phone className="w-3.5 h-3.5" />}
                                label={t('common.mobile', 'Mobile')}
                                value={
                                    comm.countrycode
                                        ? `${comm.countrycode} ${comm.mobileno}`
                                        : comm.mobileno
                                }
                            />
                        )}
                        {comm.emailid && (
                            <InfoItem
                                icon={<Mail className="w-3.5 h-3.5" />}
                                label={t('common.email', 'Email')}
                                value={comm.emailid}
                            />
                        )}
                        {comm.altmobile && (
                            <InfoItem
                                icon={<Phone className="w-3.5 h-3.5" />}
                                label={t('common.altMobile', 'Alt. Mobile')}
                                value={comm.altmobile}
                            />
                        )}
                        {comm.altemail && (
                            <InfoItem
                                icon={<Mail className="w-3.5 h-3.5" />}
                                label={t('common.altEmail', 'Alt. Email')}
                                value={comm.altemail}
                            />
                        )}
                    </div>
                </Section>
            )}

            {/* Addresses */}
            {addresses.length > 0 && (
                <Section
                    icon={MapPin}
                    iconColor="text-emerald-600 dark:text-emerald-400"
                    iconBg="bg-emerald-50 dark:bg-slate-700"
                    title={t('policies.addressDetails', 'Addresses')}
                    subtitle={t('policies.addressDesc', 'Registered addresses')}
                    count={addresses.length}
                >
                    <div className="space-y-3">
                        {addresses.map((addr) => (
                            <AddressCard
                                key={addr.customeraddressid}
                                address={addr}
                                t={t}
                            />
                        ))}
                    </div>
                </Section>
            )}

            {/* Bank Details */}
            {banks.length > 0 && (
                <Section
                    icon={Landmark}
                    iconColor="text-amber-600 dark:text-amber-400"
                    iconBg="bg-amber-50 dark:bg-slate-700"
                    title={t('policies.bankDetails', 'Bank Details')}
                    subtitle={t(
                        'policies.bankDetailsDesc',
                        'Linked bank accounts'
                    )}
                    count={banks.length}
                >
                    <div className="space-y-3">
                        {banks.map((bank) => (
                            <BankCard
                                key={bank.customerbankdetailsid}
                                bank={bank}
                                t={t}
                            />
                        ))}
                    </div>
                </Section>
            )}
        </div>
    )
}

// ============ ADDRESS CARD ============

const AddressCard: React.FC<{
    address: CustomerAddress
    t: TFn
}> = ({ address, t }) => {
    const lines = [
        address.addressline1,
        address.addressline2,
        address.addressline3,
    ]
        .filter(Boolean)
        .join(', ')

    const location = [address.cityname, address.statename, address.pincode]
        .filter(Boolean)
        .join(', ')

    return (
        <div className="p-4 rounded-lg border border-slate-200/60 dark:border-slate-700/60 bg-slate-50/30 dark:bg-slate-800/30 hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
            <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {address.addresstype}
                </span>
                {address.status && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        <Shield className="w-3 h-3" />
                        {t('common.active', 'Active')}
                    </span>
                )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3">
                {lines && (
                    <div className="sm:col-span-2 md:col-span-3">
                        <InfoItem
                            label={t('common.address', 'Address')}
                            value={lines}
                        />
                    </div>
                )}
                {location && (
                    <InfoItem
                        label={t('common.location', 'City / State / PIN')}
                        value={location}
                    />
                )}
                {address.countryname && (
                    <InfoItem
                        label={t('common.country', 'Country')}
                        value={address.countryname}
                    />
                )}
            </div>
        </div>
    )
}

// ============ BANK CARD ============

const BankCard: React.FC<{
    bank: CustomerBankDetail
    t: TFn
}> = ({ bank, t }) => (
    <div
        className={`p-4 rounded-lg border transition-colors ${
            bank.isprimary
                ? 'border-primary-200/80 dark:border-primary-700/50 bg-primary-50/10 dark:bg-primary-900/5'
                : 'border-slate-200/60 dark:border-slate-700/60 bg-slate-50/30 dark:bg-slate-800/30'
        } hover:border-slate-300 dark:hover:border-slate-600`}
    >
        <div className="flex items-center gap-2 mb-3">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {bank.bankname || t('common.bankAccount', 'Bank Account')}
            </span>
            {bank.isprimary && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
                    {t('common.primary', 'Primary')}
                </span>
            )}
            {bank.status && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    {bank.status}
                </span>
            )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
            {bank.bankaccountno && (
                <InfoItem
                    label={t('common.accountNo', 'Account No.')}
                    value={
                        <span className="font-mono text-sm tracking-wide">
                            {bank.bankaccountno}
                        </span>
                    }
                />
            )}
            {bank.accountholdername && (
                <InfoItem
                    label={t('common.accountHolder', 'Account Holder')}
                    value={bank.accountholdername}
                />
            )}
            {bank.acctype && (
                <InfoItem
                    label={t('common.accountType', 'Account Type')}
                    value={bank.acctype}
                />
            )}
            {bank.ifsccode && (
                <InfoItem
                    label={t('common.ifsc', 'IFSC Code')}
                    value={
                        <span className="font-mono text-sm tracking-wide">
                            {bank.ifsccode}
                        </span>
                    }
                />
            )}
            {bank.micrcode && (
                <InfoItem
                    label={t('common.micr', 'MICR Code')}
                    value={
                        <span className="font-mono text-sm tracking-wide">
                            {bank.micrcode}
                        </span>
                    }
                />
            )}
            {bank.branchdetails?.branchcode && (
                <InfoItem
                    label={t('common.branch', 'Branch')}
                    value={bank.branchdetails.branchcode}
                />
            )}
        </div>
    </div>
)
