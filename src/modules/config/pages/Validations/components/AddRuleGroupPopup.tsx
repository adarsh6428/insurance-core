import { Layers, Loader2 } from 'lucide-react'
import { FormProvider } from 'react-hook-form'
import { Button, Modal } from '@/components/ui'
import { RHFCheckbox } from '@/components/ui/form-inputs/rhf/RHFCheckbox'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { RHFTextarea } from '@/components/ui/form-inputs/rhf/RHFTextarea'
import { useTranslation } from '@/context/LanguageContext'

import { useAddRuleGroupForm } from '../../../hooks/Validation/useAddRuleGroupForm'
import type { IAddRuleGroupPopupProps } from '../../../types'

export function AddRuleGroupPopup({
    isOpen,
    onClose,
}: IAddRuleGroupPopupProps) {
    const { t } = useTranslation()

    const { form, handleClose, handleSubmit, isSaving } = useAddRuleGroupForm(
        isOpen,
        onClose
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t(
                'config.validations.addRuleGroup.title',
                'Add New Rule Type'
            )}
            icon={<Layers className="w-4.5 h-4.5" />}
            size="md"
            showCloseButton
            footer={
                <div className="flex justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSubmit}
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : null}
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <RHFTextInput
                        name="ruleTypeName"
                        label={t(
                            'config.validations.addRuleGroup.ruleType',
                            'Rule Type'
                        )}
                        placeholder={t(
                            'config.validations.addRuleGroup.ruleTypePlaceholder',
                            'e.g. Premium Validation, Age Limit'
                        )}
                        required
                    />
                    <RHFTextarea
                        name="description"
                        label={t(
                            'config.validations.addRuleGroup.description',
                            'Description'
                        )}
                        placeholder={t(
                            'config.validations.addRuleGroup.descriptionPlaceholder',
                            'Briefly describe the purpose of this rule type...'
                        )}
                        rows={3}
                        required
                    />
                    <RHFCheckbox
                        name="checkforruleset"
                        label={t(
                            'config.validations.addRuleGroup.checkForRuleset',
                            'Check for Ruleset'
                        )}
                        className="items-center! gap-2! [&>span:first-child]:bg-transparent!"
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
