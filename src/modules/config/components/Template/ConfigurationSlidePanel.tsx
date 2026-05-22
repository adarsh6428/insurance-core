import React, { useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { Button } from '@/components/ui/Button'
import { toast } from '@/utils/toast'
import {
    RHFDropdown,
    RHFToggle,
    RHFNumberInput,
} from '@/components/ui/form-inputs/rhf'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import type { ITemplateProductAccessRow } from '../../types/Template/template.types'

// ─── Schema ───────────────────────────────────────────────────────────────────
const configurationSchema = z.object({
    posversionallowed: z.boolean(),
    issisoallowed: z.boolean(),
    sisominpremiumamt: z.coerce.number().min(0),
    ispartnerdiscountallowed: z.boolean(),
    wmmallowed: z.boolean(),
    isisnpallowed: z.boolean(),
    isshortjourneyallowed: z.boolean(),
    isstaffrateallowed: z.boolean(),
    isonepagerallowed: z.boolean(),
    isrecommended: z.boolean(),
    isnginjourney: z.boolean(),
    pivcforir: z.string(),
    pivcfornri: z.string(),
})

export type IConfigurationFormData = z.infer<typeof configurationSchema>

const DEFAULT_VALUES: IConfigurationFormData = {
    posversionallowed: false,
    issisoallowed: false,
    sisominpremiumamt: 0,
    ispartnerdiscountallowed: false,
    wmmallowed: false,
    isisnpallowed: false,
    isshortjourneyallowed: false,
    isstaffrateallowed: false,
    isonepagerallowed: false,
    isrecommended: false,
    isnginjourney: false,
    pivcforir: 'DISABLED',
    pivcfornri: 'DISABLED',
}

const PIVC_OPTIONS = [
    { value: 'DISABLED', label: 'DISABLED' },
    { value: 'DPIVC', label: 'Digital PIVC' },
]

// ─── Props ────────────────────────────────────────────────────────────────────
interface IConfigurationSlidePanelProps {
    isOpen: boolean
    onClose: () => void
    product: ITemplateProductAccessRow | null
    onSave: (productUid: string, config: IConfigurationFormData) => void
    isSaving: boolean
}

// ─── Component ────────────────────────────────────────────────────────────────
export const ConfigurationSlidePanel: React.FC<IConfigurationSlidePanelProps> =
    React.memo(({ isOpen, onClose, product, onSave, isSaving }) => {
        const { t } = useTranslation()

        const form = useForm<IConfigurationFormData>({
            resolver: zodResolver(configurationSchema),
            defaultValues: DEFAULT_VALUES,
        })

        const isSisoAllowed = form.watch('issisoallowed')

        // Reset form when panel opens with a product
        useEffect(() => {
            if (isOpen && product) {
                try {
                    const metadata = product.metadata
                        ? JSON.parse(product.metadata)
                        : {}
                    form.reset({
                        posversionallowed: metadata.posversionallowed ?? false,
                        issisoallowed: metadata.issisoallowed ?? false,
                        sisominpremiumamt: metadata.sisominpremiumamt ?? 0,
                        ispartnerdiscountallowed:
                            metadata.ispartnerdiscountallowed ?? false,
                        wmmallowed: metadata.wmmallowed ?? false,
                        isisnpallowed: metadata.isisnpallowed ?? false,
                        isshortjourneyallowed:
                            metadata.isshortjourneyallowed ?? false,
                        isstaffrateallowed:
                            metadata.isstaffrateallowed ?? false,
                        isonepagerallowed: metadata.isonepagerallowed ?? false,
                        isrecommended: metadata.isrecommended ?? false,
                        isnginjourney: metadata.isnginjourney ?? false,
                        pivcforir: metadata.pivcforir ?? 'DISABLED',
                        pivcfornri: metadata.pivcfornri ?? 'DISABLED',
                    })
                } catch {
                    form.reset(DEFAULT_VALUES)
                    toast.error(
                        t(
                            'config.template.config.parseError',
                            'Failed to parse configuration data'
                        )
                    )
                }
            }
        }, [isOpen, product, form])

        const onValid = (data: IConfigurationFormData) => {
            if (!product) return
            onSave(product.templateproductaccessuid, data)
        }

        const handleClose = () => {
            form.reset(DEFAULT_VALUES)
            onClose()
        }

        return (
            <SlidePanel
                isOpen={isOpen}
                onClose={handleClose}
                title={t('config.template.config.title', 'Configuration')}
                subtitle={product?.productname ?? ''}
                size="md"
                footer={
                    <div className="flex justify-end w-full px-2">
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={form.handleSubmit(onValid)}
                            loading={isSaving}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                }
            >
                <FormProvider {...form}>
                    <div className="flex flex-col gap-5 p-5">
                        <RHFToggle
                            name="posversionallowed"
                            label={t(
                                'config.template.config.posVersion',
                                'POS Version Allowed'
                            )}
                        />

                        <RHFToggle
                            name="issisoallowed"
                            label={t(
                                'config.template.config.siso',
                                'Is SISO Allowed'
                            )}
                        />

                        {/* Show premium amount input when SISO is allowed */}
                        {isSisoAllowed && (
                            <RHFNumberInput
                                name="sisominpremiumamt"
                                label={t(
                                    'config.template.config.sisoMinPremium',
                                    'SISO Min Premium Amount'
                                )}
                            />
                        )}

                        <RHFToggle
                            name="ispartnerdiscountallowed"
                            label={t(
                                'config.template.config.partnerDiscount',
                                'Partner Discount'
                            )}
                        />
                        <RHFToggle
                            name="wmmallowed"
                            label={t(
                                'config.template.config.wmm',
                                'WMM Allowed'
                            )}
                        />
                        <RHFToggle
                            name="isisnpallowed"
                            label={t(
                                'config.template.config.isnpFlow',
                                'Is ISNP flow required on BI Page? (Sell at online rates toggle)'
                            )}
                        />
                        <RHFToggle
                            name="isshortjourneyallowed"
                            label={t(
                                'config.template.config.shortJourney',
                                'Is Short Journey Allowed?'
                            )}
                        />
                        <RHFToggle
                            name="isstaffrateallowed"
                            label={t(
                                'config.template.config.staffRate',
                                'Is Staff Rate Allowed'
                            )}
                        />

                        {/* Divider */}
                        <div className="border-t border-slate-200 dark:border-slate-700" />

                        {/* PIVC Dropdowns */}
                        <RHFDropdown
                            name="pivcforir"
                            label={t(
                                'config.template.config.pivcResident',
                                'PIVC For Resident Indian'
                            )}
                            options={PIVC_OPTIONS}
                        />
                        <RHFDropdown
                            name="pivcfornri"
                            label={t(
                                'config.template.config.pivcNri',
                                'PIVC For NRI'
                            )}
                            options={PIVC_OPTIONS}
                        />
                    </div>
                </FormProvider>
            </SlidePanel>
        )
    })

ConfigurationSlidePanel.displayName = 'ConfigurationSlidePanel'
