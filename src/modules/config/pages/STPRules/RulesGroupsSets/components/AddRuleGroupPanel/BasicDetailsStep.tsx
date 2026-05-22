import { FileText, Settings } from 'lucide-react'
import { FormProvider } from 'react-hook-form'

import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf/RHFDropdown'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { RHFTextarea } from '@/components/ui/form-inputs/rhf/RHFTextarea'
import { useTranslation } from '@/context/LanguageContext'

import type { IBasicDetailsStepProps } from '../../../../../types/STPRules/stpRuleDetail.types'

export function BasicDetailsStep({ form, panel }: IBasicDetailsStepProps) {
    const { t } = useTranslation()

    return (
        <FormProvider {...form}>
            <div className="space-y-4">
                <FormSection
                    icon={<FileText />}
                    title={t(
                        'config.stp.addRuleGroup.basicInfo',
                        'Group Information'
                    )}
                    subtitle={t(
                        'config.stp.addRuleGroup.basicInfoDesc',
                        'Define the name and description for this rule group'
                    )}
                    theme="primary"
                >
                    <div className="grid grid-cols-1 gap-4">
                        <RHFTextInput
                            name="groupName"
                            label={t('config.stp.addRuleGroup.name', 'Name')}
                            placeholder={t(
                                'config.stp.addRuleGroup.namePlaceholder',
                                'Enter Group Name'
                            )}
                            required
                            size="sm"
                        />
                        <RHFTextarea
                            name="description"
                            label={t(
                                'config.stp.addRuleGroup.description',
                                'Description'
                            )}
                            placeholder={t(
                                'config.stp.addRuleGroup.descriptionPlaceholder',
                                'Enter Description'
                            )}
                            rows={3}
                            required
                            size="sm"
                        />
                    </div>
                </FormSection>

                <FormSection
                    icon={<Settings />}
                    title={t(
                        'config.stp.addRuleGroup.behavior',
                        'Behavior Configuration'
                    )}
                    subtitle={t(
                        'config.stp.addRuleGroup.behaviorDesc',
                        'Configure how the group handles failures'
                    )}
                    theme="amber"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <RHFDropdown
                            name="failType"
                            label={t(
                                'config.stp.addRuleGroup.failType',
                                'Fail Type'
                            )}
                            placeholder={t(
                                'config.stp.addRuleGroup.failTypePlaceholder',
                                'Select Fail Type'
                            )}
                            options={panel.failTypeOptions}
                            required
                            size="sm"
                        />
                        <RHFDropdown
                            name="onError"
                            label={t(
                                'config.stp.addRuleGroup.onError',
                                'On Error'
                            )}
                            placeholder={t(
                                'config.stp.addRuleGroup.onErrorPlaceholder',
                                'Select Value'
                            )}
                            options={panel.onErrorOptions}
                            required
                            size="sm"
                        />
                    </div>
                </FormSection>
            </div>
        </FormProvider>
    )
}
