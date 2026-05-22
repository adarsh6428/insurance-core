/**
 * ContactsTable - Table component for displaying broker contacts
 */
import { useLanguage } from '@/context/LanguageContext'
import type { BrokerContact } from '@/services/reinsurance/mockService'
import { Check, Mail, Pencil, Phone, Plus, Trash2, User } from 'lucide-react'

interface ContactsTableProps {
    brokerName: string
    contacts: BrokerContact[]
    onAdd: () => void
    onEdit: (contact: BrokerContact) => void
    onDelete: (contact: BrokerContact) => void
}

export const ContactsTable = ({
    brokerName,
    contacts,
    onAdd,
    onEdit,
    onDelete,
}: ContactsTableProps) => {
    const { t } = useLanguage()

    return (
        <div className="p-3">
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-primary-500" />
                    {t(
                        'reinsurance.pages.brokers.contactsFor',
                        'Contacts for {{broker}}',
                        { broker: brokerName }
                    )}
                </h3>
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onAdd()
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t('reinsurance.pages.brokers.addContact', 'Add Contact')}
                </button>
            </div>

            {contacts.length === 0 ? (
                <div className="text-center py-4">
                    <User className="w-6 h-6 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t(
                            'reinsurance.pages.brokers.noContacts',
                            'No contacts found'
                        )}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {t(
                            'reinsurance.pages.brokers.clickAddContact',
                            'Click "Add Contact" to create one'
                        )}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="text-xs text-gray-500 dark:text-gray-400 uppercase border-b border-gray-200 dark:border-slate-700">
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.brokers.contactPerson',
                                        'Person'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.brokers.contactType',
                                        'Type'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.brokers.email',
                                        'Email'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.brokers.phone',
                                        'Phone'
                                    )}
                                </th>
                                <th className="text-center py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.brokers.primary',
                                        'Primary'
                                    )}
                                </th>
                                <th className="text-right py-1.5 px-2 font-medium">
                                    {t('reinsurance.common.actions', 'Actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700/50">
                            {contacts.map((contact) => (
                                <tr
                                    key={contact.contactId}
                                    className="hover:bg-gray-50 dark:hover:bg-slate-700/30"
                                >
                                    <td className="py-1.5 px-2">
                                        <p className="font-medium text-gray-900 dark:text-white">
                                            {contact.contactPerson}
                                        </p>
                                    </td>
                                    <td className="py-1.5 px-2">
                                        <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded capitalize">
                                            {contact.contactType}
                                        </span>
                                    </td>
                                    <td className="py-1.5 px-2">
                                        {contact.email ? (
                                            <span className="inline-flex items-center gap-1 text-gray-700 dark:text-gray-300">
                                                <Mail className="w-3 h-3 text-gray-400" />
                                                <span className="truncate max-w-[150px]">
                                                    {contact.email}
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 dark:text-gray-500">
                                                -
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-1.5 px-2">
                                        {contact.phone || contact.mobile ? (
                                            <span className="inline-flex items-center gap-1 text-gray-700 dark:text-gray-300">
                                                <Phone className="w-3 h-3 text-gray-400" />
                                                {contact.phone ||
                                                    contact.mobile}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 dark:text-gray-500">
                                                -
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-1.5 px-2 text-center">
                                        {contact.isPrimary ? (
                                            <span className="inline-flex items-center justify-center w-5 h-5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full">
                                                <Check className="w-3 h-3" />
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 dark:text-gray-500">
                                                -
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-1.5 px-2">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onEdit(contact)
                                                }}
                                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                                title={t('common.edit', 'Edit')}
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onDelete(contact)
                                                }}
                                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded transition-colors"
                                                title={t(
                                                    'common.delete',
                                                    'Delete'
                                                )}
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
        </div>
    )
}
