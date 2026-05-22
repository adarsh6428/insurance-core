/**
 * AddNewEnvironmentPanel — RHF form to add a new service environment
 */

import { useEffect, useMemo } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { RHFTextInput, RHFSelect } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore, getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'
import { saveServiceMaster } from '../../../services/APIconfig/ApiConfigService'
import {
    useApiConfigMasters,
    MASTER_TYPES,
} from '../../../hooks/APIconfig/useApiConfig'
import type {
    ApiConfigMasterValidOption,
    AddNewEnvironmentPanelProps,
} from '../../../types/apiConfig/apiConfig.types'

// ============================================================================
// Schema
// ============================================================================

const addEnvironmentSchema = z.object({
    serviceCode: z.string().trim().min(1, 'Service Code is required'),
    name: z.string().trim().min(1, 'Name is required'),
    environment: z.array(z.string()),
    url: z.string(),
    apiKey: z.string(),
})

type AddEnvironmentFormData = z.infer<typeof addEnvironmentSchema>

const DEFAULT_VALUES: AddEnvironmentFormData = {
    serviceCode: '',
    name: '',
    environment: [],
    url: '',
    apiKey: '',
}

export function AddNewEnvironmentPanel({
    isOpen,
    onClose,
}: AddNewEnvironmentPanelProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const companyCode = selectedConfig?.companycode

    const form = useForm<AddEnvironmentFormData>({
        resolver: zodResolver(addEnvironmentSchema),
        defaultValues: DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isOpen) {
            form.reset(DEFAULT_VALUES)
        }
    }, [isOpen, form])

    // Environment dropdown options
    const { data: environmentData } = useApiConfigMasters(
        MASTER_TYPES.ENVIRONMENT
    )
    const environmentOptions = useMemo(() => {
        const allOption = { value: 'All', label: 'All' }
        if (!environmentData || environmentData.length === 0) return [allOption]
        const validOptions = environmentData[0]?.validoptions || []
        const apiOptions = validOptions.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(option.keywordvalue || option.code || ''),
                label: String(option.keyworddisplay || option.display || ''),
            })
        )
        return [allOption, ...apiOptions]
    }, [environmentData])

    // All / specific mutual exclusion
    const handleEnvironmentChange = (val: string[]) => {
        const prev = form.getValues('environment')
        const hadAll = prev.includes('All')
        const hasAll = val.includes('All')

        if (hasAll && !hadAll) {
            form.setValue('environment', ['All'])
        } else if (hadAll && val.length > 1) {
            form.setValue(
                'environment',
                val.filter((v) => v !== 'All')
            )
        } else {
            form.setValue('environment', val)
        }
    }

    const saveMutation = useMutation({
        mutationFn: (row: Parameters<typeof saveServiceMaster>[0]) =>
            saveServiceMaster(row),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['apiServiceMaster', companyCode],
            })
            toast.success(
                t(
                    'config.apiConfig.environmentAdded',
                    'Environment added successfully'
                )
            )
            onClose()
        },
        onError: () => {
            toast.error(
                t(
                    'config.apiConfig.environmentAddFailed',
                    'Failed to add environment'
                )
            )
        },
    })

    const onValid = (data: AddEnvironmentFormData) => {
        const user = getUser()
        saveMutation.mutate({
            id: null,
            servicecode: data.serviceCode,
            servicename: data.name,
            apienvironment: data.environment.join(',') || '',
            serviceurldomain: data.url || '',
            serviceapikey: data.apiKey || '',
            addedby: user?.email || 'System',
            companycode: companyCode || '',
        })
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.apiConfig.addNewEnvironment',
                'Add New Environment'
            )}
            className="w-screen md:w-125"
            footer={
                <div className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={saveMutation.isPending}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={form.handleSubmit(onValid)}
                        loading={saveMutation.isPending}
                        disabled={saveMutation.isPending}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4 p-4">
                    <FormLayout columns={1} gap="md">
                        <RHFTextInput
                            name="serviceCode"
                            label={t(
                                'config.apiConfig.serviceCode',
                                'Service Code'
                            )}
                            placeholder={t(
                                'config.apiConfig.enterServiceCode',
                                'Enter Service Code'
                            )}
                            size="sm"
                            required
                        />
                        <RHFTextInput
                            name="name"
                            label={t('config.apiConfig.envName', 'Name')}
                            placeholder={t(
                                'config.apiConfig.enterName',
                                'Enter Name'
                            )}
                            size="sm"
                            required
                        />
                        <RHFSelect
                            name="environment"
                            label={t(
                                'config.apiConfig.environment',
                                'Environment'
                            )}
                            options={environmentOptions}
                            placeholder={t(
                                'config.apiConfig.selectEnvironment',
                                'Choose Environment'
                            )}
                            size="sm"
                            multiSelect
                            onAfterChange={(val) =>
                                handleEnvironmentChange(val as string[])
                            }
                        />
                        <RHFTextInput
                            name="url"
                            label={t('config.apiConfig.envUrl', 'URL')}
                            placeholder={t(
                                'config.apiConfig.enterUrl',
                                'Enter URL'
                            )}
                            size="sm"
                        />
                        <RHFTextInput
                            name="apiKey"
                            label={t('config.apiConfig.apiKey', 'API Key')}
                            placeholder={t(
                                'config.apiConfig.enterApiKey',
                                'Enter API Key'
                            )}
                            size="sm"
                        />
                    </FormLayout>
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
