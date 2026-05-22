/**
 * PayerSection - Payer type selection and details
 * Uses InlineSelectionField for consistent selection UX
 * Client apps can override via overridable() to customize autocomplete data sources.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { User, Hash, type LucideIcon } from 'lucide-react'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { AutocompleteInput } from '@/components/ui/form-inputs/AutocompleteInput'
import { CustomerAutocomplete } from '@/components/ui/form-inputs/CustomerAutocomplete'
import { InlineSelectionField } from '@/modules/banking/components/shared'
import { getPayerTypeConfig, PAYER_TYPE_COLORS } from './constants'
import type { FormData, FormErrors } from './types'
import type { KeywordOption } from '@/services/masterKeywordService'

// Icon mapping for payer types - values come from PAYERTYPE master keyword
// Icons are mapped in code based on the value codes
const PAYER_TYPE_ICONS: Record<string, LucideIcon> = {
    CUST: getPayerTypeConfig('CUST').icon,
    AGNT: getPayerTypeConfig('AGNT').icon,
    REIN: getPayerTypeConfig('REIN').icon,
    OTHR: getPayerTypeConfig('OTHR').icon,
}

export interface PayerSectionProps {
    formData: Pick<FormData, 'payertype' | 'payerid' | 'payername'>
    onFieldChange: (field: keyof FormData, value: string) => void
    payerTypes: KeywordOption[]
    errors: FormErrors
    isFieldEditable?: (field: string) => boolean
}

export const PayerSectionBase: React.FC<PayerSectionProps> = ({
    formData,
    onFieldChange,
    payerTypes,
    errors,
    isFieldEditable = () => true,
}) => {
    const { t } = useTranslation()
    const canEditType = isFieldEditable('payerdetails.payertype')
    const canEditId = isFieldEditable('payerdetails.payerid')
    const canEditName = isFieldEditable('payerdetails.payername')
    // Get translated description for selected payer type
    const selectedDescription = formData.payertype
        ? t(`receipts.payerTypeDesc.${formData.payertype}`, '')
        : undefined

    return (
        <TrackedFormSection
            sectionId="payer-details"
            icon={<User />}
            title={t('receipts.payerDetails', 'Payer Details')}
            subtitle={t(
                'receipts.payerDetailsDesc',
                'Who is making this payment?'
            )}
            theme="blue"
        >
            <InlineSelectionField
                name="payertype"
                required
                value={formData.payertype}
                onChange={(value) =>
                    canEditType && onFieldChange('payertype', value)
                }
                options={payerTypes}
                icons={PAYER_TYPE_ICONS}
                colors={PAYER_TYPE_COLORS}
                error={errors.payertype}
                selectedDescription={selectedDescription}
                gridCols={4}
                disabled={!canEditType}
            >
                {/* Detail Fields - Only shown when payer type is selected */}
                <div className="flex items-center gap-2 mb-3">
                    <Hash className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t('receipts.enterPayerDetails', 'Enter Payer Details')}
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {formData.payertype === 'CUST' ? (
                        <>
                            <CustomerAutocomplete
                                name="payerid"
                                label={t('receipts.payerId', 'Payer ID')}
                                value={formData.payerid || ''}
                                onChange={(value, item) => {
                                    if (canEditId) {
                                        onFieldChange('payerid', value)
                                        if (item?.basicdetails?.fullname) {
                                            onFieldChange(
                                                'payername',
                                                item.basicdetails.fullname
                                            )
                                        }
                                    }
                                }}
                                searchField="customerid"
                                valueField="customerid"
                                placeholder={t(
                                    'receipts.payerIdPlaceholder',
                                    'Enter payer ID'
                                )}
                                icon={<Hash />}
                                error={errors.payerid}
                                required={canEditId}
                                disabled={!canEditId}
                                readOnly={!canEditId}
                                size="md"
                            />

                            <CustomerAutocomplete
                                name="payername"
                                label={t('receipts.payerName', 'Payer Name')}
                                value={formData.payername || ''}
                                onChange={(value, item) => {
                                    if (canEditName) {
                                        onFieldChange('payername', value)
                                        if (item?.customerid) {
                                            onFieldChange(
                                                'payerid',
                                                item.customerid
                                            )
                                        }
                                    }
                                }}
                                searchField="fullname"
                                valueField="fullname"
                                placeholder={t(
                                    'receipts.payerNamePlaceholder',
                                    'Enter payer name'
                                )}
                                icon={<User />}
                                error={errors.payername}
                                required={canEditName}
                                disabled={!canEditName}
                                readOnly={!canEditName}
                                size="md"
                            />
                        </>
                    ) : (
                        <>
                            <AutocompleteInput
                                name="payerid"
                                label={t('receipts.payerId', 'Payer ID')}
                                value={formData.payerid || ''}
                                onChange={(value, item) => {
                                    if (canEditId) {
                                        onFieldChange('payerid', value)
                                        if (item) {
                                            const fullName =
                                                `${item.firstname || ''} ${item.lastname || ''}`.trim()
                                            onFieldChange(
                                                'payername',
                                                fullName || item.username || ''
                                            )
                                        }
                                    }
                                }}
                                searchField="userid"
                                valueField="userid"
                                roleCode={formData.payertype || undefined}
                                placeholder={t(
                                    'receipts.payerIdPlaceholder',
                                    'Enter payer ID'
                                )}
                                icon={<Hash />}
                                error={errors.payerid}
                                required={canEditId}
                                disabled={!canEditId}
                                readOnly={!canEditId}
                                size="md"
                            />

                            <AutocompleteInput
                                name="payername"
                                label={t('receipts.payerName', 'Payer Name')}
                                value={formData.payername || ''}
                                onChange={(value, item) => {
                                    if (canEditName) {
                                        onFieldChange('payername', value)
                                        if (item?.userid) {
                                            onFieldChange(
                                                'payerid',
                                                item.userid
                                            )
                                        }
                                    }
                                }}
                                searchField="username"
                                valueField="username"
                                roleCode={formData.payertype || undefined}
                                placeholder={t(
                                    'receipts.payerNamePlaceholder',
                                    'Enter payer name'
                                )}
                                icon={<User />}
                                error={errors.payername}
                                required={canEditName}
                                disabled={!canEditName}
                                readOnly={!canEditName}
                                size="md"
                            />
                        </>
                    )}
                </div>
            </InlineSelectionField>
        </TrackedFormSection>
    )
}

export const PayerSection = overridable('PayerSection', PayerSectionBase)
