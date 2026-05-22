/**
 * Suggestion Set Editor Modal
 * Form for creating/editing suggestion sets
 */

import { useEffect, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Save,
    Package,
    Settings,
    Code,
    Filter,
    CheckCircle,
} from 'lucide-react'
import { GradientSection } from '@/components/ui/GradientSection'
import { useForm, FormProvider, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import {
    RHFTextInput,
    RHFTextarea,
    RHFNumberInput,
    RHFDropdown,
} from '@/components/ui/form-inputs/rhf'
import { ConditionBuilder } from './ConditionBuilder'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import { useValidateJson } from '../../hooks/useValidateJson'
import type {
    ISaveSuggestionSetRequest,
    ISuggestionSetEditorProps,
} from '../../types/suggestion.types'
import { STATUS_OPTIONS } from '../../constants/suggestion.constants'
import {
    suggestionSetSchema,
    type SuggestionSetFormData,
} from '../../schemas/suggestionSet.schema'
import { useKeywordList } from '../../hooks/useKeywords'
import { getSelectedConfig } from '@/utils/apiClient'

export function SuggestionSetEditor({
    set,
    setcode,
    onSave,
    onClose,
}: ISuggestionSetEditorProps) {
    const { t } = useTranslation()
    const { showError } = useFeedbackContext()
    const validateJson = useValidateJson()

    const form = useForm<SuggestionSetFormData>({
        resolver: zodResolver(suggestionSetSchema),
        defaultValues: {
            setcode: setcode,
            productid: 0,
            suggestcode: '',
            suggestname: '',
            sequenceno: 1,
            addlcondition: '',
            metadataJson: '',
            status: 'ACTV',
            regcode: '',
        },
        mode: 'onBlur',
    })

    const watchedProductId = useWatch({
        control: form.control,
        name: 'productid',
    })
    const watchedAddlCondition = useWatch({
        control: form.control,
        name: 'addlcondition',
    })

    // Fetch product keywords for the condition builder dropdown
    const { companycode } = getSelectedConfig()
    const keywordListParams = useMemo(
        () => ({
            productId: set?.productid ?? watchedProductId,
            otherData: {
                companycode: set?.companycode ?? companycode,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
            },
        }),
        [set?.productid, set?.companycode, watchedProductId, companycode]
    )

    const { data: productKeywords = [] } = useKeywordList(
        keywordListParams,
        !!(set?.productid || watchedProductId)
    )

    const conditionKeywordOptions = useMemo(
        () =>
            productKeywords.map((kw) => ({
                value: kw.keyword,
                label: kw.keywordcaption
                    ? `${kw.keyword} — ${kw.keywordcaption}`
                    : kw.keyword,
            })),
        [productKeywords]
    )

    useEffect(() => {
        if (set) {
            form.reset({
                setcode: setcode,
                productid: set.productid,
                suggestcode: set.suggestcode,
                suggestname: set.suggestname,
                sequenceno: set.sequenceno,
                addlcondition: set.addlcondition || '',
                metadataJson: set.metadata
                    ? JSON.stringify(set.metadata, null, 2)
                    : '',
                status: set.status as 'ACTV' | 'INACTV',
                regcode: set.regcode,
            })
        }
    }, [set, form])

    const handleValidateJson = () =>
        validateJson(form.getValues('metadataJson'))

    const onValid = (data: SuggestionSetFormData) => {
        let parsedMetadata: Record<string, unknown> | undefined
        if (data.metadataJson.trim()) {
            try {
                parsedMetadata = JSON.parse(data.metadataJson)
                if (
                    typeof parsedMetadata !== 'object' ||
                    Array.isArray(parsedMetadata)
                ) {
                    showError(
                        t(
                            'config.suitability.metadataMustBeObject',
                            'Metadata must be a JSON object'
                        )
                    )
                    return
                }
            } catch {
                showError(
                    t(
                        'config.suitability.invalidJson',
                        'Invalid JSON in metadata field'
                    )
                )
                return
            }
        }

        const payload: ISaveSuggestionSetRequest = {
            prodsuggestsetid: set?.prodsuggestsetid,
            setcode: data.setcode,
            productid: data.productid,
            suggestcode: data.suggestcode,
            suggestname: data.suggestname,
            sequenceno: data.sequenceno,
            addlcondition: data.addlcondition || undefined,
            metadata: parsedMetadata,
            status: data.status,
            regcode: data.regcode,
        }
        onSave(payload)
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
                {set ? t('common.update', 'Update') : t('common.save', 'Save')}
            </Button>
        </div>
    )

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={
                set
                    ? t('config.suitability.editSet', 'Edit Set')
                    : t('config.suitability.addSet', 'Add Set')
            }
            subtitle={t(
                'config.suitability.setEditorDesc',
                'Configure suggestion set with product mapping'
            )}
            icon={<Package className="w-4 h-4" />}
            headerVariant="gradient"
            size="lg"
            footer={footer}
            stickyFooter
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {/* Set Configuration */}
                    <GradientSection
                        icon={Settings}
                        title={t(
                            'config.suitability.setConfig',
                            'Set Configuration'
                        )}
                        color="primary"
                        contentClassName="space-y-4"
                    >
                        <div className="grid grid-cols-2 gap-4">
                            <RHFNumberInput<SuggestionSetFormData>
                                name="productid"
                                label={t(
                                    'config.suitability.productId',
                                    'Product ID'
                                )}
                                placeholder="e.g., 101"
                                required
                                min={1}
                                size="sm"
                                integer
                            />
                            <RHFNumberInput<SuggestionSetFormData>
                                name="sequenceno"
                                label={t(
                                    'config.suitability.sequenceNo',
                                    'Sequence No'
                                )}
                                placeholder="e.g., 1, 2, 3"
                                helperText={t(
                                    'config.suitability.sequenceHint',
                                    'Display order for suggestions'
                                )}
                                required
                                min={1}
                                size="sm"
                                integer
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <RHFTextInput<SuggestionSetFormData>
                                name="suggestcode"
                                label={t(
                                    'config.suitability.suggestCode',
                                    'Suggest Code'
                                )}
                                placeholder="e.g., BASIC, PREMIUM, COMPREHENSIVE"
                                required
                                size="sm"
                            />
                            <RHFTextInput<SuggestionSetFormData>
                                name="suggestname"
                                label={t(
                                    'config.suitability.suggestName',
                                    'Suggest Name'
                                )}
                                placeholder="e.g., Basic Coverage, Premium Package"
                                required
                                size="sm"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <RHFTextInput<SuggestionSetFormData>
                                name="regcode"
                                label={t(
                                    'config.suitability.regcode',
                                    'Region Code'
                                )}
                                placeholder="e.g., SA, UAE"
                                required
                                size="sm"
                            />
                            <RHFDropdown<SuggestionSetFormData>
                                name="status"
                                label={t('config.suitability.status', 'Status')}
                                options={STATUS_OPTIONS.map((opt) => ({
                                    value: opt.value,
                                    label: t(opt.labelKey, opt.fallback),
                                }))}
                                required
                                size="sm"
                            />
                        </div>
                    </GradientSection>

                    {/* Condition Section */}
                    <GradientSection
                        icon={Filter}
                        title={t(
                            'config.suitability.conditionSection',
                            'Additional Condition'
                        )}
                        color="emerald"
                    >
                        <ConditionBuilder
                            value={watchedAddlCondition || ''}
                            onChange={(val) =>
                                form.setValue('addlcondition', val, {
                                    shouldDirty: true,
                                })
                            }
                            keywordOptions={conditionKeywordOptions}
                        />
                    </GradientSection>

                    {/* Metadata Section */}
                    <GradientSection
                        icon={Code}
                        title={t(
                            'config.suitability.metadata',
                            'Metadata (JSON Object)'
                        )}
                        color="violet"
                        headerRight={
                            <Button
                                variant="outline"
                                size="xs"
                                type="button"
                                icon={<CheckCircle className="w-3 h-3" />}
                                onClick={handleValidateJson}
                            >
                                {t(
                                    'config.suitability.validateJson',
                                    'Validate JSON'
                                )}
                            </Button>
                        }
                    >
                        <RHFTextarea<SuggestionSetFormData>
                            name="metadataJson"
                            rows={4}
                            inputClassName="font-mono text-sm"
                            placeholder='{"coverageLevel": "comprehensive", "priority": 1}'
                        />
                    </GradientSection>
                </div>
            </FormProvider>
        </Modal>
    )
}
