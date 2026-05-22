import { useEffect, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'
import {
    useSaveStateMaster,
    useCountryOptions,
} from '../../../../services/LobSetup/stateMasterService'
import {
    stateMasterSchema,
    type StateMasterFormData,
} from '../schemas/stateMaster.schema'
import type { AddStateMasterModalProps } from '../types'

const DEFAULT_VALUES: StateMasterFormData = {
    statecode: '',
    statename: '',
    countrycode: '',
}

export function AddStateMasterModal({
    isOpen,
    onClose,
    editItem,
}: AddStateMasterModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!editItem

    const { data: countryOptions = [] } = useCountryOptions()

    const form = useForm<StateMasterFormData>({
        resolver: zodResolver(stateMasterSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const { mutate: saveState, isPending } = useSaveStateMaster({
        onSuccess: () => {
            onClose()
        },
    })

    const resetValues = useMemo<StateMasterFormData>(
        () =>
            editItem
                ? {
                      statecode: editItem.statecode ?? '',
                      statename: editItem.statename ?? '',
                      countrycode: editItem.countrycode ?? '',
                  }
                : DEFAULT_VALUES,
        [editItem]
    )

    useEffect(() => {
        if (isOpen) {
            form.reset(resetValues)
        }
    }, [isOpen, resetValues, form])

    const onValid = (data: StateMasterFormData) => {
        saveState({
            ...(isEditMode && { id: editItem.id }),
            ...data,
        })
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.masters.stateMaster.editTitle',
                          'Edit State Master'
                      )
                    : t(
                          'config.masters.stateMaster.addTitle',
                          'Add State Master'
                      )
            }
            size="sm"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isPending}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        loading={isPending}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <RHFTextInput
                        name="statecode"
                        label={t(
                            'config.masters.stateMaster.stateCode',
                            'State Code'
                        )}
                        required
                    />
                    <RHFTextInput
                        name="statename"
                        label={t(
                            'config.masters.stateMaster.stateName',
                            'State Name'
                        )}
                        required
                    />
                    <RHFDropdown
                        name="countrycode"
                        label={t(
                            'config.masters.stateMaster.countryCode',
                            'Country Code'
                        )}
                        options={countryOptions}
                        placeholder={t(
                            'config.masters.stateMaster.selectCountryCode',
                            'Select Country Code'
                        )}
                        required
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
