import { useEffect, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { useSaveCountryMaster } from '../../../../services/LobSetup/countryMasterService'
import {
    countryMasterSchema,
    type CountryMasterFormData,
} from '../schemas/countryMaster.schema'
import type { AddCountryMasterModalProps } from '../types'

const DEFAULT_VALUES: CountryMasterFormData = {
    countrycode: '',
    countryname: '',
}

export function AddCountryMasterModal({
    isOpen,
    onClose,
    editItem,
}: AddCountryMasterModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!editItem

    const form = useForm<CountryMasterFormData>({
        resolver: zodResolver(countryMasterSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const { mutate: saveCountry, isPending } = useSaveCountryMaster({
        onSuccess: () => {
            onClose()
        },
    })

    const resetValues = useMemo<CountryMasterFormData>(
        () =>
            editItem
                ? {
                      countrycode: editItem.countrycode ?? '',
                      countryname: editItem.countryname ?? '',
                  }
                : DEFAULT_VALUES,
        [editItem]
    )

    useEffect(() => {
        if (isOpen) {
            form.reset(resetValues)
        }
    }, [isOpen, resetValues, form])

    const onValid = (data: CountryMasterFormData) => {
        saveCountry({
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
                          'config.masters.countryMaster.editTitle',
                          'Edit Country Master'
                      )
                    : t(
                          'config.masters.countryMaster.addTitle',
                          'Add Country Master'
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
                        name="countrycode"
                        label={t(
                            'config.masters.countryMaster.countryCode',
                            'Country Code'
                        )}
                        required
                    />
                    <RHFTextInput
                        name="countryname"
                        label={t(
                            'config.masters.countryMaster.countryName',
                            'Country Name'
                        )}
                        required
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
