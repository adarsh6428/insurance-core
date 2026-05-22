/**
 * Suggestion Method Editor Modal
 * Form for creating/editing suggestion methods
 */

import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Save,
    Lightbulb,
    CheckCircle,
    Settings,
    Filter,
    Code,
} from 'lucide-react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { GradientSection } from '@/components/ui/GradientSection'
import {
    RHFTextInput,
    RHFTextarea,
    RHFDropdown,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISaveSuggestionMethodRequest,
    ISuggestionMethodEditorProps,
} from '../../types/suggestion.types'
import { STATUS_OPTIONS } from '../../constants/suggestion.constants'
import { useLobSubLobMaster } from '../../hooks/useSuggestion'
import { useMasterKeywordValuesForKeyword } from '../../hooks/useKeywords'
import { getSelectedConfig } from '@/utils/apiClient'
import {
    suggestionMethodSchema,
    type SuggestionMethodFormData,
} from '../../schemas/suggestionMethod.schema'
import { useValidateJson } from '../../hooks/useValidateJson'

export function SuggestionMethodEditor({
    method,
    onSave,
    onClose,
}: ISuggestionMethodEditorProps) {
    const { t } = useTranslation()
    const { showError } = useFeedbackContext()
    const validateJson = useValidateJson()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const { companycode } = getSelectedConfig()
    const { data: suggestionMethodKeywords = [] } =
        useMasterKeywordValuesForKeyword('PRODSUGGESTION', companycode)

    const suggestionMethodOptions = useMemo(
        () =>
            suggestionMethodKeywords.map((kw) => ({
                value: kw.keywordvalue,
                label: kw.keyworddisplay || kw.keywordvalue,
            })),
        [suggestionMethodKeywords]
    )

    const form = useForm<SuggestionMethodFormData>({
        resolver: zodResolver(suggestionMethodSchema),
        defaultValues: {
            lob: '',
            sublob: '',
            suggestionmethod: '',
            displaytext: '',
            dependency: false,
            filtercondition: '',
            metadataJson: '',
            status: 'ACTV',
        },
        mode: 'onBlur',
    })

    const lob = form.watch('lob')
    const prevLobRef = useRef(lob)

    // Clear sublob when user changes LOB (not when we reset from method)
    useEffect(() => {
        if (prevLobRef.current !== lob) {
            form.setValue('sublob', '')
            prevLobRef.current = lob
        }
    }, [lob, form])

    const lobOptions = useMemo(() => {
        const unique = new Map<string, string>()
        lobSubLobData.forEach((item) => {
            if (item.lobvalue && !unique.has(item.lobvalue)) {
                unique.set(item.lobvalue, item.lobdisplay || item.lobvalue)
            }
        })
        return Array.from(unique, ([value, label]) => ({ value, label }))
    }, [lobSubLobData])

    const subLobOptions = useMemo(() => {
        if (!lob) return []
        const unique = new Map<string, string>()
        lobSubLobData.forEach((item) => {
            if (
                item.lobvalue === lob &&
                item.sublobvalue &&
                !unique.has(item.sublobvalue)
            ) {
                unique.set(
                    item.sublobvalue,
                    item.sublobdisplay || item.sublobvalue
                )
            }
        })
        return Array.from(unique, ([value, label]) => ({ value, label }))
    }, [lobSubLobData, lob])

    useEffect(() => {
        if (method) {
            form.reset({
                lob: method.lob,
                sublob: method.sublob || '',
                suggestionmethod: method.suggestionmethod,
                displaytext: method.displaytext,
                dependency: method.dependency,
                filtercondition: method.filtercondition || '',
                metadataJson: method.metadata
                    ? typeof method.metadata === 'string'
                        ? JSON.stringify(JSON.parse(method.metadata), null, 2)
                        : JSON.stringify(method.metadata, null, 2)
                    : '',
                status: method.status as 'ACTV' | 'INACTV',
            })
            prevLobRef.current = method.lob
        }
    }, [method, form])

    const handleValidateJson = () =>
        validateJson(form.getValues('metadataJson'))

    const onValid = (data: SuggestionMethodFormData) => {
        let parsedMetadata: Record<string, unknown> | undefined
        if (data.metadataJson.trim()) {
            try {
                parsedMetadata = JSON.parse(data.metadataJson)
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

        const payload: ISaveSuggestionMethodRequest = {
            prodsuggestmethodid: method?.prodsuggestmethodid,
            lob: data.lob,
            sublob: data.sublob || undefined,
            suggestionmethod: data.suggestionmethod,
            displaytext: data.displaytext,
            dependency: data.dependency,
            filtercondition: data.filtercondition || undefined,
            metadata: parsedMetadata,
            status: data.status,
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
                {method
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
                method
                    ? t(
                          'config.suitability.editMethod',
                          'Edit Suggestion Method'
                      )
                    : t('config.suitability.addMethod', 'Add Suggestion Method')
            }
            subtitle={t(
                'config.suitability.methodEditorDesc',
                'Configure suggestion method parameters'
            )}
            icon={<Lightbulb className="w-4 h-4" />}
            headerVariant="gradient"
            size="lg"
            footer={footer}
            stickyFooter
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <GradientSection
                        icon={Settings}
                        title={t(
                            'config.suitability.methodConfig',
                            'Method Configuration'
                        )}
                        color="primary"
                        contentClassName="space-y-4"
                    >
                        <div className="grid grid-cols-2 gap-4">
                            <RHFDropdown<SuggestionMethodFormData>
                                name="lob"
                                label={t('config.suitability.lob', 'LOB')}
                                options={lobOptions}
                                placeholder={t('common.select', '-- Select --')}
                                required
                                size="sm"
                            />
                            <RHFDropdown<SuggestionMethodFormData>
                                name="sublob"
                                label={t(
                                    'config.suitability.sublob',
                                    'Sub LOB'
                                )}
                                options={subLobOptions}
                                placeholder={t('common.none', 'None')}
                                disabled={!lob}
                                helperText={t(
                                    'config.suitability.sublobHint',
                                    'Optional. Leave as None if not applicable.'
                                )}
                                size="sm"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <RHFDropdown<SuggestionMethodFormData>
                                name="suggestionmethod"
                                label={t(
                                    'config.suitability.suggestionMethod',
                                    'Suggestion Method'
                                )}
                                options={suggestionMethodOptions}
                                placeholder={t('common.select', '-- Select --')}
                                required
                                size="sm"
                            />
                            <RHFTextInput<SuggestionMethodFormData>
                                name="displaytext"
                                label={t(
                                    'config.suitability.displayText',
                                    'Display Text'
                                )}
                                placeholder="e.g., Suitability, Target, Package"
                                required
                                size="sm"
                            />
                        </div>
                        <RHFDropdown<SuggestionMethodFormData>
                            name="status"
                            label={t('config.suitability.status', 'Status')}
                            options={STATUS_OPTIONS.map((opt) => ({
                                value: opt.value,
                                label: t(opt.labelKey, opt.fallback),
                            }))}
                            required
                            size="sm"
                        />
                        <div className="p-3 bg-primary-50/50 dark:bg-primary-900/10 rounded-lg border border-primary-100/60 dark:border-primary-800/30">
                            <RHFCheckbox<SuggestionMethodFormData>
                                name="dependency"
                                label={t(
                                    'config.suitability.dependency',
                                    'Enable Dependencies'
                                )}
                                description={t(
                                    'config.suitability.dependencyHint',
                                    'If enabled, filters grids using dependency keywords'
                                )}
                                size="sm"
                            />
                        </div>
                    </GradientSection>

                    <GradientSection
                        icon={Filter}
                        title={t(
                            'config.suitability.filterSection',
                            'Filter Condition'
                        )}
                        color="emerald"
                    >
                        <RHFTextarea<SuggestionMethodFormData>
                            name="filtercondition"
                            label={t(
                                'config.suitability.filterCondition',
                                'Filter Condition'
                            )}
                            rows={3}
                            inputClassName="font-mono text-sm"
                            placeholder="e.g., Age between x and y and coveragetype equals COMP"
                            helperText={t(
                                'config.suitability.filterConditionHint',
                                'Optional condition for filtering'
                            )}
                        />
                    </GradientSection>

                    <GradientSection
                        icon={Code}
                        title={t(
                            'config.suitability.metadata',
                            'Metadata (JSON)'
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
                        <RHFTextarea<SuggestionMethodFormData>
                            name="metadataJson"
                            rows={4}
                            inputClassName="font-mono text-sm"
                            placeholder='{"generatequote": false, "suggestioncol": "productbasedcost"}'
                            helperText={t(
                                'config.suitability.metadataHint',
                                'Optional JSON metadata. Example: {"generatequote": true}'
                            )}
                        />
                    </GradientSection>
                </div>
            </FormProvider>
        </Modal>
    )
}
