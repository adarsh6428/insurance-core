import { FileText, Settings } from 'lucide-react'
import { FormProvider } from 'react-hook-form'

import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { RHFSelect } from '@/components/ui/form-inputs/rhf/RHFSelect'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { RHFTextarea } from '@/components/ui/form-inputs/rhf/RHFTextarea'
import { useTranslation } from '@/context/LanguageContext'

import type { IRuleSetBasicDetailsStepProps } from '../../../../../types/STPRules/stpRuleDetail.types'

export function RuleSetBasicDetailsStep({
    form,
    panel,
}: IRuleSetBasicDetailsStepProps) {
    const { t } = useTranslation()

    return (
        <FormProvider {...form}>
            <div className="space-y-4">
                <FormSection
                    icon={<FileText />}
                    title={t(
                        'config.stp.addRuleSet.basicInfo',
                        'Set Information'
                    )}
                    subtitle={t(
                        'config.stp.addRuleSet.basicInfoDesc',
                        'Define the name and description for this rule set'
                    )}
                    theme="primary"
                >
                    <div className="grid grid-cols-1 gap-4">
                        <RHFTextInput
                            name="setName"
                            label={t('config.stp.addRuleSet.name', 'Name')}
                            placeholder={t(
                                'config.stp.addRuleSet.namePlaceholder',
                                'Enter Set Name'
                            )}
                            required
                            size="sm"
                        />
                        <RHFTextarea
                            name="description"
                            label={t(
                                'config.stp.addRuleSet.description',
                                'Description'
                            )}
                            placeholder={t(
                                'config.stp.addRuleSet.descriptionPlaceholder',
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
                        'config.stp.addRuleSet.configuration',
                        'Configuration'
                    )}
                    subtitle={t(
                        'config.stp.addRuleSet.configurationDesc',
                        'Configure sub LOB'
                    )}
                    theme="amber"
                >
                    <div className="grid grid-cols-1 gap-4">
                        <RHFSelect
                            name="subLob"
                            label={t('config.stp.addRuleSet.subLob', 'Sub LOB')}
                            placeholder={t(
                                'config.stp.addRuleSet.subLobPlaceholder',
                                'Select Value'
                            )}
                            options={panel.subLobOptions}
                            multiSelect
                            searchable
                            size="sm"
                        />
                    </div>
                </FormSection>
            </div>
        </FormProvider>
    )
}
