/**
 * CustomerDetailsSection - Customer details for agent-collected receipts
 * Shown only when payer type is Agent (AGNT)
 * Client apps can override via overridable() to customize autocomplete data sources.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { Users, User, Hash } from 'lucide-react'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { CustomerAutocomplete } from '@/components/ui/form-inputs/CustomerAutocomplete'
import type { FormData, FormErrors } from './types'

export interface CustomerDetailsSectionProps {
    formData: Pick<FormData, 'customerid' | 'customername'>
    onFieldChange: (field: keyof FormData, value: string) => void
    errors: FormErrors
    isFieldEditable?: (field: string) => boolean
}

export const CustomerDetailsSectionBase: React.FC<
    CustomerDetailsSectionProps
> = ({ formData, onFieldChange, errors, isFieldEditable = () => true }) => {
    const { t } = useTranslation()
    const canEditCustomer = isFieldEditable('customerdetails.customerid')

    return (
        <TrackedFormSection
            sectionId="customer-details"
            icon={<Users />}
            title={t('receipts.customerDetails', 'Customer Details')}
            subtitle={t(
                'receipts.customerDetailsDesc',
                'Customer associated with this receipt'
            )}
            theme="violet"
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomerAutocomplete
                    name="customerid"
                    label={t('receipts.customerId', 'Customer ID')}
                    value={formData.customerid || ''}
                    onChange={(value, item) => {
                        if (canEditCustomer) {
                            onFieldChange('customerid', value)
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
                        'receipts.customerIdPlaceholder',
                        'Search by customer ID'
                    )}
                    icon={<Hash />}
                    error={errors.customerid}
                    disabled={!canEditCustomer}
                    readOnly={!canEditCustomer}
                    size="md"
                />

                <CustomerAutocomplete
                    name="customername"
                    label={t('receipts.customerName', 'Customer Name')}
                    value={formData.customername || ''}
                    onChange={(value, item) => {
                        if (canEditCustomer) {
                            onFieldChange('customername', value)
                            if (item?.customerid) {
                                onFieldChange('customerid', item.customerid)
                            }
                        }
                    }}
                    searchField="fullname"
                    valueField="fullname"
                    placeholder={t(
                        'receipts.customerNamePlaceholder',
                        'Search by customer name'
                    )}
                    icon={<User />}
                    error={errors.customername}
                    disabled={!canEditCustomer}
                    readOnly={!canEditCustomer}
                    size="md"
                />
            </div>
        </TrackedFormSection>
    )
}

export const CustomerDetailsSection = overridable(
    'CustomerDetailsSection',
    CustomerDetailsSectionBase
)
