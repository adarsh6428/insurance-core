/**
 * Keyword Editor Modal
 * Form for creating/editing product suggestion keywords
 */

import { useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Save, Settings, Key, Hash, ToggleLeft } from 'lucide-react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { GradientSection } from '@/components/ui/GradientSection'
import {
    RHFTextInput,
    RHFTextarea,
    RHFDropdown,
    RHFNumberInput,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'
import type {
    ISaveSuggestionDetailRequest,
    IKeywordEditorProps,
} from '../../types/suggestion.types'
import { getSelectedConfig } from '@/utils/apiClient'
import {
    suggestionKeywordSchema,
    type SuggestionKeywordFormData,
} from '../../schemas/suggestionKeyword.schema'

export function KeywordEditor({
    keyword,
    set,
    suggestmethodid,
    scope,
    onSave,
    onClose,
}: IKeywordEditorProps) {
    const { t } = useTranslation()
    const { regcode } = getSelectedConfig()

    const form = useForm<SuggestionKeywordFormData>({
        resolver: zodResolver(suggestionKeywordSchema),
        defaultValues: {
            setcodes: scope?.setcodes ?? set.setcode,
            suggestcodes: scope?.suggestcodes ?? set.suggestcode,
            prodtype: 'PRODUCT',
            productid: set.productid,
            suggestmethodid,
            keyword: '',
            keywordvalue: '',
            keywordtype: 'STRING',
            sequenceno: 1,
            usepackageconfigonly: false,
            isformula: false,
            addlcondition: '',
            regcode: regcode ?? '',
        },
        mode: 'onBlur',
    })

    useEffect(() => {
        if (keyword) {
            form.reset({
                setcodes: keyword.setcodes ?? '',
                suggestcodes: keyword.suggestcodes ?? '',
                prodtype: keyword.prodtype as 'PRODUCT' | 'RIDER',
                productid: keyword.productid,
                suggestmethodid: keyword.suggestmethodid || suggestmethodid,
                keyword: keyword.keyword,
                keywordvalue: keyword.keywordvalue,
                keywordtype: keyword.keywordtype,
                sequenceno: keyword.sequenceno,
                usepackageconfigonly: keyword.usepackageconfigonly,
                isformula: keyword.isformula,
                addlcondition: keyword.addlcondition || '',
                regcode: keyword.regcode,
            })
        }
    }, [keyword, suggestmethodid, form])

    const onValid = (data: SuggestionKeywordFormData) => {
        const payload: ISaveSuggestionDetailRequest = {
            prodsuggestdetailid: keyword?.prodsuggestdetailid,
            setcodes: data.setcodes,
            suggestcodes: data.suggestcodes,
            prodtype: data.prodtype,
            productid: data.productid,
            suggestmethodid: data.suggestmethodid,
            keyword: data.keyword,
            keywordvalue: data.keywordvalue,
            keywordtype: data.keywordtype,
            sequenceno: data.sequenceno,
            usepackageconfigonly: data.usepackageconfigonly,
            isformula: data.isformula,
            addlcondition: data.addlcondition || undefined,
            regcode: data.regcode,
        }
        onSave(payload)
    }

    const getScopeLabel = (): string => {
        if (!keyword)
            return (
                scope?.label ??
                t(
                    'config.suitability.scopeThisSetOnly',
                    `This set only (${set.suggestcode})`
                )
            )
        if (!keyword.setcodes && !keyword.suggestcodes)
            return t(
                'config.suitability.scopeGlobalLabel',
                'Global default (all grids & sets)'
            )
        if (!keyword.suggestcodes)
            return t(
                'config.suitability.scopeGridLabel',
                `Grid-wide (${keyword.setcodes})`
            )
        return t(
            'config.suitability.scopeSpecificLabel',
            `Specific (${keyword.suggestcodes} · ${keyword.setcodes})`
        )
    }

    const footer = (
        <div className="flex items-center justify-end gap-3">
            <Button variant="outline" size="sm" onClick={onClose}>
                {t('common.cancel', 'Cancel')}
            </Button>
            <Button
                variant="primary"
                size="sm"
                icon={<Save className="w-4 h-4" />}
                onClick={form.handleSubmit(onValid)}
            >
                {keyword
                    ? t('common.update', 'Update')
                    : t('common.save', 'Save')}
            </Button>
        </div>
    )

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={
                keyword
                    ? t('config.suitability.editKeyword', 'Edit Keyword')
                    : t('config.suitability.addKeyword', 'Add Keyword')
            }
            subtitle={`${set.suggestname} \u2022 ${set.suggestcode}`}
            icon={<Settings className="w-4 h-4" />}
            headerVariant="gradient"
            size="xl"
            footer={footer}
            stickyFooter
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {/* Scope Banner */}
                    <div className="flex items-center gap-2 px-3.5 py-2.5 bg-gradient-to-r from-slate-50 to-slate-50/50 dark:from-slate-700/50 dark:to-slate-700/20 rounded-xl border border-slate-200 dark:border-slate-600">
                        <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0">
                            {t('config.suitability.scope', 'Scope:')}
                        </span>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {getScopeLabel()}
                        </span>
                    </div>

                    {/* Keyword Configuration */}
                    <GradientSection
                        icon={Key}
                        title={t(
                            'config.suitability.keywordConfig',
                            'Keyword Configuration'
                        )}
                        color="primary"
                        contentClassName="space-y-4"
                    >
                        <RHFTextInput<SuggestionKeywordFormData>
                            name="keyword"
                            label={t('config.suitability.keyword', 'Keyword')}
                            placeholder="e.g., AGE, VEHICLE_VALUE"
                            required
                            size="sm"
                            inputClassName="font-mono"
                        />
                        <RHFTextarea<SuggestionKeywordFormData>
                            name="keywordvalue"
                            label={t(
                                'config.suitability.keywordValue',
                                'Keyword Value'
                            )}
                            rows={3}
                            inputClassName="font-mono"
                            placeholder="e.g., 30"
                            required
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <RHFDropdown<SuggestionKeywordFormData>
                                name="keywordtype"
                                label={t(
                                    'config.suitability.keywordType',
                                    'Keyword Type'
                                )}
                                options={[
                                    { value: 'STRING', label: 'STRING' },
                                    {
                                        value: 'REPEATER',
                                        label: 'REPEATER',
                                    },
                                ]}
                                size="sm"
                            />
                            <RHFNumberInput<SuggestionKeywordFormData>
                                name="sequenceno"
                                label={t(
                                    'config.suitability.sequence',
                                    'Sequence'
                                )}
                                min={1}
                                required
                                size="sm"
                                integer
                            />
                        </div>
                    </GradientSection>

                    {/* Product & Condition */}
                    <GradientSection
                        icon={Hash}
                        title={t(
                            'config.suitability.productCondition',
                            'Product & Condition'
                        )}
                        color="emerald"
                        contentClassName="space-y-4"
                    >
                        <div className="grid grid-cols-2 gap-4">
                            <RHFDropdown<SuggestionKeywordFormData>
                                name="prodtype"
                                label={t(
                                    'config.suitability.prodType',
                                    'Product Type'
                                )}
                                options={[
                                    { value: 'PRODUCT', label: 'PRODUCT' },
                                    { value: 'RIDER', label: 'RIDER' },
                                ]}
                                size="sm"
                            />
                            <RHFNumberInput<SuggestionKeywordFormData>
                                name="productid"
                                label={t(
                                    'config.suitability.productId',
                                    'Product ID'
                                )}
                                disabled
                                size="sm"
                                integer
                            />
                        </div>
                        <RHFTextInput<SuggestionKeywordFormData>
                            name="addlcondition"
                            label={t(
                                'config.suitability.addlCondition',
                                'Additional Condition'
                            )}
                            inputClassName="font-mono"
                            placeholder="e.g., AGE > 25"
                            helperText={t(
                                'config.suitability.addlConditionHint',
                                'If true, row is skipped'
                            )}
                            size="sm"
                        />
                    </GradientSection>

                    {/* Flags */}
                    <GradientSection
                        icon={ToggleLeft}
                        title={t('config.suitability.flags', 'Flags')}
                        color="violet"
                    >
                        <div className="flex flex-wrap gap-6">
                            <RHFCheckbox<SuggestionKeywordFormData>
                                name="isformula"
                                label={t(
                                    'config.suitability.isFormula',
                                    'Is Formula'
                                )}
                                size="sm"
                            />
                            <RHFCheckbox<SuggestionKeywordFormData>
                                name="usepackageconfigonly"
                                label={t(
                                    'config.suitability.usePackageConfigOnly',
                                    'Use Package Config Only'
                                )}
                                size="sm"
                            />
                        </div>
                    </GradientSection>
                </div>
            </FormProvider>
        </Modal>
    )
}
