import { Loader2, Shield } from 'lucide-react'
import { FormProvider, useWatch } from 'react-hook-form'

import { Button, Modal } from '@/components/ui'
import {
    RHFTextInput,
    RHFSelect,
    RHFDropdown,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'
import { RadioButton } from '@/components/ui/RadioButton'
import { useTranslation } from '@/context/LanguageContext'

import type { IAddNewRulePopupProps } from '../../../types'

export function AddNewRulePopup({
    isOpen,
    onClose,
    form,
    onSubmit,
    isSaving,
    ruleSetupLabel,
    settingTypeOptions,
    keywordSelectOptions,
    comparerOptions,
    versionOptions,
    showSaveAsTemplate,
}: IAddNewRulePopupProps) {
    const { t } = useTranslation()

    const ruleSettingType = useWatch({
        control: form.control,
        name: 'ruleSettingType',
    })
    const isCustom = ruleSettingType === 'custom'

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                ruleSetupLabel ||
                t('config.validations.addNewRule.title', 'Add New Rule')
            }
            icon={<Shield className="w-4.5 h-4.5" />}
            size="md"
            showCloseButton
            footer={
                <div className="flex justify-center">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onSubmit}
                        disabled={isSaving}
                        icon={
                            isSaving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : undefined
                        }
                    >
                        {t(
                            'config.validations.addNewRule.initiateSetup',
                            'Initiate Setup'
                        )}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <RHFTextInput
                        name="ruleCode"
                        label={
                            isCustom
                                ? t(
                                      'config.validations.addNewRule.ruleName',
                                      'Rule Name'
                                  )
                                : t(
                                      'config.validations.addNewRule.ruleCode',
                                      'Rule Name'
                                  )
                        }
                        placeholder={
                            isCustom
                                ? t(
                                      'config.validations.addNewRule.ruleNamePlaceholder',
                                      'Enter Rule Name'
                                  )
                                : t(
                                      'config.validations.addNewRule.ruleCodePlaceholder',
                                      'Enter Rule Name'
                                  )
                        }
                        required
                        size="sm"
                    />

                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {t(
                                'config.validations.addNewRule.settingRuleOn',
                                'Setting this rule on?'
                            )}
                        </label>
                        <RadioButton
                            options={settingTypeOptions}
                            value={ruleSettingType}
                            onChange={(val) =>
                                form.setValue('ruleSettingType', val)
                            }
                            size="sm"
                        />
                    </div>

                    {!isCustom ? (
                        <>
                            {ruleSettingType === 'input' ||
                            ruleSettingType === 'output' ? (
                                <RHFSelect
                                    name="keyword"
                                    label={t(
                                        'config.validations.addNewRule.defineKeyword',
                                        'Define keyword'
                                    )}
                                    options={keywordSelectOptions}
                                    placeholder={t(
                                        'config.validations.addNewRule.selectKeyword',
                                        'Select Keyword'
                                    )}
                                    allowFreeText
                                    required
                                    size="sm"
                                />
                            ) : (
                                <RHFTextInput
                                    name="keyword"
                                    label={t(
                                        'config.validations.addNewRule.defineKeyword',
                                        'Define keyword'
                                    )}
                                    placeholder={t(
                                        'config.validations.addNewRule.enterKeyword',
                                        'Enter Keyword'
                                    )}
                                    required
                                    size="sm"
                                />
                            )}

                            <RHFTextInput
                                name="keywordCaption"
                                label={t(
                                    'config.validations.addNewRule.keywordCaption',
                                    'Validation Keyword Caption'
                                )}
                                placeholder={t(
                                    'config.validations.addNewRule.keywordCaptionPlaceholder',
                                    'Enter Caption'
                                )}
                                size="sm"
                            />

                            <RHFSelect
                                name="comparer"
                                label={t(
                                    'config.validations.addNewRule.boundaryCondition',
                                    'Type of Boundary Condition'
                                )}
                                options={comparerOptions}
                                placeholder={t(
                                    'config.validations.addNewRule.selectComparer',
                                    'Select Comparer'
                                )}
                                allowFreeText
                                required
                                size="sm"
                            />
                        </>
                    ) : null}

                    <div className="[&_label]:items-center [&_label>div:first-child]:mt-0 [&_label_span]:text-xs [&_label_span]:font-medium">
                        <RHFCheckbox
                            name="isEditableByUW"
                            label={t(
                                'config.validations.addNewRule.editableByUW',
                                'Editable By UW'
                            )}
                            size="sm"
                        />
                    </div>

                    {versionOptions && versionOptions.length > 0 ? (
                        <RHFDropdown
                            name="version"
                            label={t('config.stp.version', 'Version')}
                            options={versionOptions}
                            placeholder={t(
                                'config.stp.selectVersion',
                                'Select Version'
                            )}
                            size="sm"
                        />
                    ) : null}

                    {showSaveAsTemplate ? (
                        <div className="[&_label]:items-center [&_label>div:first-child]:mt-0 [&_label_span]:text-xs [&_label_span]:font-medium">
                            <RHFCheckbox
                                name="saveAsTemplate"
                                label={t(
                                    'config.validations.addNewRule.saveAsTemplate',
                                    'Save as template'
                                )}
                                size="sm"
                            />
                        </div>
                    ) : null}
                </div>
            </FormProvider>
        </Modal>
    )
}
