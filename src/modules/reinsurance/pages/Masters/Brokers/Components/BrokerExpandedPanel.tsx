/**
 * BrokerExpandedPanel - Tabbed panel showing bank accounts and contacts for a broker
 */
import { useLanguage } from '@/context/LanguageContext'
import type {
    BrokerBankAccount,
    BrokerContact,
} from '@/services/reinsurance/mockService'
import { Building2, Loader2, User } from 'lucide-react'
import { useState } from 'react'
import { BankAccountsTable } from './BankAccountsTable'
import { ContactsTable } from './ContactsTable'

type TabType = 'bankAccounts' | 'contacts'

interface BrokerExpandedPanelProps {
    brokerName: string
    bankAccounts: BrokerBankAccount[]
    contacts: BrokerContact[]
    isLoadingBankAccounts: boolean
    isLoadingContacts: boolean
    onAddBankAccount: () => void
    onEditBankAccount: (account: BrokerBankAccount) => void
    onDeleteBankAccount: (account: BrokerBankAccount) => void
    onAddContact: () => void
    onEditContact: (contact: BrokerContact) => void
    onDeleteContact: (contact: BrokerContact) => void
}

export const BrokerExpandedPanel = ({
    brokerName,
    bankAccounts,
    contacts,
    isLoadingBankAccounts,
    isLoadingContacts,
    onAddBankAccount,
    onEditBankAccount,
    onDeleteBankAccount,
    onAddContact,
    onEditContact,
    onDeleteContact,
}: BrokerExpandedPanelProps) => {
    const { t } = useLanguage()
    const [activeTab, setActiveTab] = useState<TabType>('bankAccounts')

    const tabs = [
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
        <div className="bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-slate-700 px-3 py-3">
            {/* Tabs */}
            <div className="flex items-center gap-2 mb-3 border-b border-gray-200 dark:border-slate-700 pb-2">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={(e) => {
                            e.stopPropagation()
                            setActiveTab(tab.id)
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-t-lg transition-colors ${
                            activeTab === tab.id
                                ? 'text-primary-600 dark:text-primary-400 bg-white dark:bg-slate-800 border border-b-0 border-gray-200 dark:border-slate-700 -mb-[3px]'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                        }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                        <span
                            className={`text-xs px-1.5 py-0.5 rounded-full ${
                                activeTab === tab.id
                                    ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                    : 'bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-400'
                            }`}
                        >
                            {tab.count}
                        </span>
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                {activeTab === 'bankAccounts' ? (
                    isLoadingBankAccounts ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                            <span className="ml-2 text-xs text-gray-500">
                                {t(
                                    'reinsurance.pages.brokers.loadingBankAccounts',
                                    'Loading bank accounts...'
                                )}
                            </span>
                        </div>
                    ) : (
                        <BankAccountsTable
                            brokerName={brokerName}
                            accounts={bankAccounts}
                            onAdd={onAddBankAccount}
                            onEdit={onEditBankAccount}
                            onDelete={onDeleteBankAccount}
                        />
                    )
                ) : isLoadingContacts ? (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                        <span className="ml-2 text-xs text-gray-500">
                            {t(
                                'reinsurance.pages.brokers.loadingContacts',
                                'Loading contacts...'
                            )}
                        </span>
                    </div>
                ) : (
                    <ContactsTable
                        brokerName={brokerName}
                        contacts={contacts}
                        onAdd={onAddContact}
                        onEdit={onEditContact}
                        onDelete={onDeleteContact}
                    />
                )}
            </div>
        </div>
    )
}
