/**
 * IntermediarySection - Intermediary details for CCD/FCD accounts
 * Client apps can override via overridable() to customize autocomplete data sources.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { Users, Hash, User } from 'lucide-react'
import { TrackedFormSection } from '@/components/ui'
import { AutocompleteInput } from '@/components/ui/form-inputs/AutocompleteInput'
import type { FormData, FormErrors } from './types'

export interface IntermediarySectionProps {
    formData: Pick<FormData, 'intermediaryid' | 'intermediaryname'>
    onFieldChange: (field: keyof FormData, value: string) => void
    errors: FormErrors
    isFieldEditable: (field: string) => boolean
}

export const IntermediarySectionBase: React.FC<IntermediarySectionProps> = ({
    formData,
    onFieldChange,
    errors,
    isFieldEditable,
}) => {
    const { t } = useTranslation()

    return (
        <TrackedFormSection
            sectionId="intermediary"
            icon={<Users />}
            title={t(
                'cashDeposits.intermediaryDetails',
                'Intermediary Details'
            )}
            subtitle={t(
                'cashDeposits.intermediaryDetailsDesc',
                'Agent or broker information'
            )}
            theme="emerald"
            className="animate-fade-in animate-delay-2 animate-slide-down"
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <AutocompleteInput
                    name="intermediaryid"
                    label={t('cashDeposits.intermediaryId', 'Intermediary ID')}
                    value={formData.intermediaryid || ''}
                    onChange={(value, item) => {
                        if (
                            isFieldEditable(
                                'intermediarydetails.intermediaryid'
                            )
                        ) {
                            onFieldChange('intermediaryid', value)
                            if (item) {
                                const fullName =
                                    `${item.firstname || ''} ${item.lastname || ''}`.trim()
                                onFieldChange(
                                    'intermediaryname',
                                    fullName || item.username || ''
                                )
                            }
                        }
                    }}
                    searchField="userid"
                    valueField="userid"
                    roleCode="AGNT"
                    placeholder={t(
                        'cashDeposits.enterIntermediaryId',
                        'Enter intermediary ID'
                    )}
                    icon={<Hash />}
                    error={errors.intermediaryid}
                    required={isFieldEditable(
                        'intermediarydetails.intermediaryid'
                    )}
                    disabled={
                        !isFieldEditable('intermediarydetails.intermediaryid')
                    }
                    readOnly={
                        !isFieldEditable('intermediarydetails.intermediaryid')
                    }
                    size="md"
                />
                <AutocompleteInput
                    name="intermediaryname"
                    label={t(
                        'cashDeposits.intermediaryName',
                        'Intermediary Name'
                    )}
                    value={formData.intermediaryname || ''}
                    onChange={(value, item) => {
                        if (
                            isFieldEditable(
                                'intermediarydetails.intermediaryname'
                            )
                        ) {
                            onFieldChange('intermediaryname', value)
                            if (item?.userid) {
                                onFieldChange('intermediaryid', item.userid)
                            }
                        }
                    }}
                    searchField="username"
                    valueField="username"
                    roleCode="AGNT"
                    placeholder={t(
                        'cashDeposits.enterIntermediaryName',
                        'Enter intermediary name'
                    )}
                    icon={<User />}
                    error={errors.intermediaryname}
                    required={isFieldEditable(
                        'intermediarydetails.intermediaryname'
                    )}
                    disabled={
                        !isFieldEditable('intermediarydetails.intermediaryname')
                    }
                    readOnly={
                        !isFieldEditable('intermediarydetails.intermediaryname')
                    }
                    size="md"
                />
            </div>
        </TrackedFormSection>
    )
}

export const IntermediarySection = overridable(
    'IntermediarySection',
    IntermediarySectionBase
)
