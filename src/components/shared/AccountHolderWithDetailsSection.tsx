/**
 * AccountHolderWithDetailsSection - Combined account type selection with inline detail fields
 * Uses inline expansion pattern: selected type expands to show relevant fields
 *
 * For SaveCashDeposit: ACD (Agent), CCD (Customer), FCD (Financier)
 * Client apps can override via overridable() to customize autocomplete data sources.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import {
    User,
    CheckCircle2,
    Building2,
    Briefcase,
    Hash,
    Edit3,
    HelpCircle,
    FileText,
} from 'lucide-react'
import { TrackedFormSection, Select, Input } from '@/components/ui'
import { AutocompleteInput } from '@/components/ui/form-inputs/AutocompleteInput'
import { CustomerAutocomplete } from '@/components/ui/form-inputs/CustomerAutocomplete'

// Account type definition
export interface AccountTypeOption {
    value: string
    label: string
    description?: string
}

// Form data interface for account holder fields
export interface AccountHolderFormData {
    accounttype: string
    // Agent fields
    agentid?: string
    agentname?: string
    // Customer fields
    customertype?: string
    customerid?: string
    customername?: string
    // Financier fields
    financierid?: string
    financiername?: string
    // PAN (label depends on account type)
    pan?: string
}

export interface AccountHolderFormErrors {
    agentid?: string
    agentname?: string
    customerid?: string
    customername?: string
    financierid?: string
    financiername?: string
    pan?: string
}

// Icon mapping for account type values
const ACCOUNT_TYPE_ICONS: Record<string, React.ElementType> = {
    ACD: Briefcase,
    CCD: User,
    FCD: Building2,
}

// Subtle color mapping for icons
const ACCOUNT_TYPE_COLORS: Record<
    string,
    { icon: string; bg: string; border: string }
> = {
    ACD: {
        icon: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-200 dark:border-amber-800',
    },
    CCD: {
        icon: 'text-blue-600 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-900/20',
        border: 'border-blue-200 dark:border-blue-800',
    },
    FCD: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        border: 'border-emerald-200 dark:border-emerald-800',
    },
}

// Account type descriptions
const ACCOUNT_TYPE_DESCRIPTIONS: Record<string, string> = {
    ACD: 'Insurance agent/intermediary',
    CCD: 'Individual or Corporate customer',
    FCD: 'Bank or financial institution',
}

export interface AccountHolderWithDetailsSectionProps {
    formData: AccountHolderFormData
    onFieldChange: (field: keyof AccountHolderFormData, value: string) => void
    onAccountTypeChange: (accountType: string) => void
    accountTypes: AccountTypeOption[]
    /** Customer types for CCD accounts (Individual/Corporate) */
    customerTypes: { value: string; label: string }[]
    isLoading?: boolean
    errors: AccountHolderFormErrors
    isFieldEditable?: (field: string) => boolean
    /** Custom title for the section */
    title?: string
    /** Custom subtitle for the section */
    subtitle?: string
    /** Theme color for FormSection */
    theme?: 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'primary'
    /** Is in edit mode (account type not changeable) */
    isEditMode?: boolean
}

export const AccountHolderWithDetailsSectionBase: React.FC<
    AccountHolderWithDetailsSectionProps
> = ({
    formData,
    onFieldChange,
    onAccountTypeChange,
    accountTypes,
    customerTypes,
    isLoading,
    errors,
    isFieldEditable = () => true,
    title,
    subtitle,
    theme = 'blue',
    isEditMode = false,
}) => {
    const { t } = useTranslation()
    const selectedAccountType = formData.accounttype

    // Render detail fields based on account type
    const renderDetailFields = () => {
        if (!selectedAccountType) return null

        return (
            <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-700/60 animate-fade-in">
                <div className="flex items-center gap-1.5 mb-3">
                    <Edit3 className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {selectedAccountType === 'ACD' &&
                            t(
                                'cashDeposits.agentDetailsDesc',
                                'Enter agent information'
                            )}
                        {selectedAccountType === 'CCD' &&
                            t(
                                'cashDeposits.customerDetailsDesc',
                                'Enter customer information'
                            )}
                        {selectedAccountType === 'FCD' &&
                            t(
                                'cashDeposits.financierDetailsDesc',
                                'Enter financier information'
                            )}
                    </span>
                </div>

                {/* Agent fields (ACD) */}
                {selectedAccountType === 'ACD' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <AutocompleteInput
                            label={t('cashDeposits.agentId', 'Agent ID')}
                            value={formData.agentid || ''}
                            onChange={(value, item) => {
                                if (
                                    isFieldEditable(
                                        'accountholderdetails.agentid'
                                    )
                                ) {
                                    onFieldChange('agentid', value)
                                    // Auto-fill name if item selected (API returns firstname/lastname, not username)
                                    if (item) {
                                        const fullName =
                                            `${item.firstname || ''} ${item.lastname || ''}`.trim()
                                        onFieldChange(
                                            'agentname',
                                            fullName || item.username || ''
                                        )
                                    }
                                }
                            }}
                            searchField="userid"
                            valueField="userid"
                            roleCode="AGNT"
                            placeholder={t(
                                'cashDeposits.enterAgentId',
                                'Enter agent ID'
                            )}
                            icon={<Hash />}
                            error={errors.agentid}
                            required
                            disabled={isEditMode}
                            readOnly={isEditMode}
                            size="md"
                        />

                        <AutocompleteInput
                            label={t('cashDeposits.agentName', 'Agent Name')}
                            value={formData.agentname || ''}
                            onChange={(value, item) => {
                                if (
                                    isFieldEditable(
                                        'accountholderdetails.agentname'
                                    )
                                ) {
                                    onFieldChange('agentname', value)
                                    // Auto-fill ID if item selected
                                    if (item?.userid) {
                                        onFieldChange('agentid', item.userid)
                                    }
                                }
                            }}
                            searchField="username"
                            valueField="username"
                            roleCode="AGNT"
                            placeholder={t(
                                'cashDeposits.enterAgentName',
                                'Enter agent name'
                            )}
                            icon={<User />}
                            error={errors.agentname}
                            required
                            disabled={isEditMode}
                            readOnly={isEditMode}
                            size="md"
                        />

                        <Input
                            name="pan"
                            label={t('cashDeposits.agentPan', 'Agent PAN')}
                            value={formData.pan || ''}
                            onChange={(e) =>
                                isFieldEditable(
                                    'accountholderdetails.agentpan'
                                ) && onFieldChange('pan', e.target.value)
                            }
                            placeholder={t(
                                'cashDeposits.enterPan',
                                'Enter PAN'
                            )}
                            leftIcon={<FileText />}
                            locked={
                                !isFieldEditable(
                                    'accountholderdetails.agentpan'
                                )
                            }
                            error={errors.pan}
                            size="md"
                        />
                    </div>
                )}

                {/* Customer fields (CCD) */}
                {selectedAccountType === 'CCD' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <Select
                            name="customertype"
                            label={t(
                                'cashDeposits.customerType',
                                'Customer Type'
                            )}
                            required={!isEditMode}
                            value={formData.customertype || ''}
                            onChange={(value) =>
                                !isEditMode &&
                                onFieldChange('customertype', value as string)
                            }
                            options={customerTypes}
                            size="md"
                            locked={isEditMode}
                        />

                        <CustomerAutocomplete
                            label={t('cashDeposits.customerId', 'Customer ID')}
                            value={formData.customerid || ''}
                            onChange={(value, item) => {
                                if (
                                    isFieldEditable(
                                        'accountholderdetails.customerid'
                                    )
                                ) {
                                    onFieldChange('customerid', value)
                                    // Auto-fill name if item selected
                                    if (item?.basicdetails?.fullname) {
                                        onFieldChange(
                                            'customername',
                                            item.basicdetails.fullname
                                        )
                                    }
                                }
                            }}
                            searchField="customerid"
                            valueField="customerid"
                            placeholder={t(
                                'cashDeposits.enterCustomerId',
                                'Enter customer ID'
                            )}
                            icon={<Hash />}
                            error={errors.customerid}
                            required
                            disabled={isEditMode}
                            readOnly={isEditMode}
                            size="md"
                        />

                        <CustomerAutocomplete
                            label={t(
                                'cashDeposits.customerName',
                                'Customer Name'
                            )}
                            value={formData.customername || ''}
                            onChange={(value, item) => {
                                if (
                                    isFieldEditable(
                                        'accountholderdetails.customername'
                                    )
                                ) {
                                    onFieldChange('customername', value)
                                    // Auto-fill ID if item selected
                                    if (item?.customerid) {
                                        onFieldChange(
                                            'customerid',
                                            item.customerid
                                        )
                                    }
                                }
                            }}
                            searchField="fullname"
                            valueField="fullname"
                            placeholder={t(
                                'cashDeposits.enterCustomerName',
                                'Enter customer name'
                            )}
                            icon={<User />}
                            error={errors.customername}
                            required
                            disabled={isEditMode}
                            readOnly={isEditMode}
                            size="md"
                        />

                        <Input
                            name="pan"
                            label={t(
                                'cashDeposits.customerPan',
                                'Customer PAN'
                            )}
                            value={formData.pan || ''}
                            onChange={(e) =>
                                isFieldEditable(
                                    'accountholderdetails.customerpan'
                                ) && onFieldChange('pan', e.target.value)
                            }
                            placeholder={t(
                                'cashDeposits.enterPan',
                                'Enter PAN'
                            )}
                            leftIcon={<FileText />}
                            locked={
                                !isFieldEditable(
                                    'accountholderdetails.customerpan'
                                )
                            }
                            error={errors.pan}
                            size="md"
                        />
                    </div>
                )}

                {/* Financier fields (FCD) */}
                {selectedAccountType === 'FCD' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <AutocompleteInput
                            label={t(
                                'cashDeposits.financierId',
                                'Financier ID'
                            )}
                            value={formData.financierid || ''}
                            onChange={(value, item) => {
                                if (
                                    isFieldEditable(
                                        'accountholderdetails.financierid'
                                    )
                                ) {
                                    onFieldChange('financierid', value)
                                    // Auto-fill name if item selected (API returns firstname/lastname, not username)
                                    if (item) {
                                        const fullName =
                                            `${item.firstname || ''} ${item.lastname || ''}`.trim()
                                        onFieldChange(
                                            'financiername',
                                            fullName || item.username || ''
                                        )
                                    }
                                }
                            }}
                            searchField="userid"
                            valueField="userid"
                            roleCode="FNCO"
                            placeholder={t(
                                'cashDeposits.enterFinancierId',
                                'Enter financier ID'
                            )}
                            icon={<Hash />}
                            error={errors.financierid}
                            required
                            disabled={isEditMode}
                            readOnly={isEditMode}
                            size="md"
                        />

                        <AutocompleteInput
                            label={t(
                                'cashDeposits.financierName',
                                'Financier Name'
                            )}
                            value={formData.financiername || ''}
                            onChange={(value, item) => {
                                if (
                                    isFieldEditable(
                                        'accountholderdetails.financiername'
                                    )
                                ) {
                                    onFieldChange('financiername', value)
                                    // Auto-fill ID if item selected
                                    if (item?.userid) {
                                        onFieldChange(
                                            'financierid',
                                            item.userid
                                        )
                                    }
                                }
                            }}
                            searchField="username"
                            valueField="username"
                            roleCode="FNCO"
                            placeholder={t(
                                'cashDeposits.enterFinancierName',
                                'Enter financier name'
                            )}
                            icon={<Building2 />}
                            error={errors.financiername}
                            required
                            disabled={isEditMode}
                            readOnly={isEditMode}
                            size="md"
                        />

                        <Input
                            name="pan"
                            label={t(
                                'cashDeposits.financierPan',
                                'Financier PAN'
                            )}
                            value={formData.pan || ''}
                            onChange={(e) =>
                                isFieldEditable(
                                    'accountholderdetails.financierpan'
                                ) && onFieldChange('pan', e.target.value)
                            }
                            placeholder={t(
                                'cashDeposits.enterPan',
                                'Enter PAN'
                            )}
                            leftIcon={<FileText />}
                            locked={
                                !isFieldEditable(
                                    'accountholderdetails.financierpan'
                                )
                            }
                            error={errors.pan}
                            size="md"
                        />
                    </div>
                )}
            </div>
        )
    }

    // Get subtitle based on selected type
    const getSubtitle = () => {
        if (subtitle) return subtitle
        if (isEditMode)
            return t(
                'cashDeposits.accountTypeReadonly',
                'Account type cannot be changed'
            )
        return t(
            'cashDeposits.accountTypeDesc',
            'Select who will hold this cash deposit account'
        )
    }

    return (
        <TrackedFormSection
            sectionId="accountHolder"
            icon={<User />}
            title={
                title ||
                t('cashDeposits.accountHolderDetails', 'Account Holder Details')
            }
            subtitle={getSubtitle()}
            theme={theme}
        >
            {isLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-20 bg-slate-100 dark:bg-slate-700 rounded-lg"
                        />
                    ))}
                </div>
            ) : (
                <>
                    {/* Selected Account Type - Shown at top when selected */}
                    {selectedAccountType &&
                        (() => {
                            const selectedTypeData = accountTypes.find(
                                (t) => t.value === selectedAccountType
                            )
                            if (!selectedTypeData) return null
                            const Icon =
                                ACCOUNT_TYPE_ICONS[selectedAccountType] ||
                                HelpCircle
                            const colors =
                                ACCOUNT_TYPE_COLORS[selectedAccountType] ||
                                ACCOUNT_TYPE_COLORS.CCD
                            return (
                                <div
                                    className={`relative p-3 rounded-lg border-2 ${colors.bg} ${colors.border} mb-3 animate-fade-in`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-800 flex items-center justify-center shadow-xs">
                                            <Icon
                                                className={`w-5 h-5 ${colors.icon}`}
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                {selectedTypeData.label}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                {selectedTypeData.description ||
                                                    ACCOUNT_TYPE_DESCRIPTIONS[
                                                        selectedAccountType
                                                    ] ||
                                                    t(
                                                        'cashDeposits.selectedAccountType',
                                                        'Selected account type'
                                                    )}
                                            </div>
                                        </div>
                                        <CheckCircle2 className="w-5 h-5 text-primary-500" />
                                    </div>
                                    {isEditMode && (
                                        <div className="absolute inset-0 bg-slate-100/50 dark:bg-slate-800/50 rounded-lg cursor-not-allowed" />
                                    )}
                                </div>
                            )
                        })()}

                    {/* Account Type Options - Grid when nothing selected, Chips when selected */}
                    <div
                        data-field-name="accounttype"
                        data-required="true"
                        className={`flex flex-wrap gap-1.5 ${selectedAccountType ? '' : 'grid grid-cols-1 sm:grid-cols-3'}`}
                    >
                        {accountTypes.map((accountType) => {
                            const Icon =
                                ACCOUNT_TYPE_ICONS[accountType.value] ||
                                HelpCircle
                            const colors =
                                ACCOUNT_TYPE_COLORS[accountType.value] ||
                                ACCOUNT_TYPE_COLORS.CCD
                            const isSelected =
                                selectedAccountType === accountType.value

                            // When selected, show as hidden (already displayed above)
                            if (isSelected) return null

                            // When another option is selected, show as chip
                            if (selectedAccountType) {
                                return (
                                    <button
                                        key={accountType.value}
                                        type="button"
                                        onClick={() =>
                                            !isEditMode &&
                                            onAccountTypeChange(
                                                accountType.value
                                            )
                                        }
                                        disabled={isEditMode}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                                            !isEditMode
                                                ? 'hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 cursor-pointer'
                                                : 'opacity-60 cursor-not-allowed'
                                        } bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400`}
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                        {accountType.label}
                                    </button>
                                )
                            }

                            // When nothing selected, show as card
                            return (
                                <button
                                    key={accountType.value}
                                    type="button"
                                    onClick={() =>
                                        !isEditMode &&
                                        onAccountTypeChange(accountType.value)
                                    }
                                    disabled={isEditMode}
                                    className={`group relative p-3 rounded-lg border transition-all duration-200 text-left ${
                                        !isEditMode
                                            ? 'hover:border-primary-300 dark:hover:border-primary-600 hover:shadow-md cursor-pointer'
                                            : 'opacity-60 cursor-not-allowed'
                                    } bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700`}
                                >
                                    <div className="flex flex-col items-center gap-1.5">
                                        <div
                                            className={`w-10 h-10 rounded-lg ${colors.bg} ${colors.border} border flex items-center justify-center transition-transform group-hover:scale-105`}
                                        >
                                            <Icon
                                                className={`w-5 h-5 ${colors.icon}`}
                                            />
                                        </div>
                                        <div className="text-center">
                                            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                                {accountType.label}
                                            </div>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {accountType.description ||
                                                    ACCOUNT_TYPE_DESCRIPTIONS[
                                                        accountType.value
                                                    ] ||
                                                    ''}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            )
                        })}
                    </div>

                    {/* Detail Fields */}
                    {renderDetailFields()}
                </>
            )}
        </TrackedFormSection>
    )
}

export const AccountHolderWithDetailsSection = overridable(
    'AccountHolderWithDetailsSection',
    AccountHolderWithDetailsSectionBase
)
