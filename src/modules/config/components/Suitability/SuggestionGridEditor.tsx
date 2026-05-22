/**
 * Suggestion Grid Editor Modal
 * Form for creating/editing suggestion grids
 */

import { useState, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Save, Grid3x3, Settings, Code, Info, CheckCircle } from 'lucide-react'
import { GradientSection } from '@/components/ui/GradientSection'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import {
    RHFTextInput,
    RHFDropdown,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISaveSuggestionGridRequest,
    ISuggestionGridEditorProps,
} from '../../types/suggestion.types'
import { STATUS_OPTIONS } from '../../constants/suggestion.constants'
import {
    suggestionGridSchema,
    type SuggestionGridFormData,
} from '../../schemas/suggestionGrid.schema'
import { useSuggestDependencies } from '../../hooks/useSuggestion'
import { useValidateJson } from '../../hooks/useValidateJson'

export function SuggestionGridEditor({
    grid,
    methodId,
    onSave,
    onClose,
}: ISuggestionGridEditorProps) {
    const { t } = useTranslation()
    const { showError } = useFeedbackContext()
    const validateJson = useValidateJson()

    const { data: dependencies = [] } = useSuggestDependencies({
        prodsuggestmethodid: methodId,
    })
    const hasDependencies = dependencies.length > 0

    const [metadataFields, setMetadataFields] = useState<
        Record<string, string>
    >({})

    const form = useForm<SuggestionGridFormData>({
        resolver: zodResolver(suggestionGridSchema),
        defaultValues: {
            prodsuggestmethodid: methodId ?? '',
            setcode: '',
            status: 'ACTV',
            metadataJson: '',
        },
        mode: 'onBlur',
    })

    useEffect(() => {
        if (grid) {
            form.reset({
                prodsuggestmethodid: grid.prodsuggestmethodid,
                setcode: grid.setcode,
                status: grid.status as 'ACTV' | 'INACTV',
                metadataJson: grid.metadata
                    ? JSON.stringify(grid.metadata, null, 2)
                    : '',
            })
            if (grid.metadata) {
                try {
                    const parsed =
                        typeof grid.metadata === 'string'
                            ? JSON.parse(grid.metadata)
                            : grid.metadata
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const firstObj = parsed[0] as Record<string, string>
                        setMetadataFields(firstObj)
                    }
                } catch {
                    // metadata is not valid JSON, ignore
                }
            }
        } else if (methodId) {
            form.reset({
                prodsuggestmethodid: methodId,
                setcode: '',
                status: 'ACTV',
                metadataJson: '',
            })
        }
    }, [grid, methodId, form])

    const handleValidateJson = () =>
        validateJson(form.getValues('metadataJson'))

    const onValid = (data: SuggestionGridFormData) => {
        let parsedMetadata: Array<Record<string, unknown>> | undefined

        if (hasDependencies) {
            // Build metadata from dependency fields
            const hasValues = Object.values(metadataFields).some(
                (v) => v.trim() !== ''
            )
            if (hasValues) {
                // Only include fields that have values
                const filtered: Record<string, string> = {}
                for (const [key, value] of Object.entries(metadataFields)) {
                    if (value.trim() !== '') filtered[key] = value.trim()
                }
                parsedMetadata = [filtered]
            }
        } else if (data.metadataJson.trim()) {
            try {
                parsedMetadata = JSON.parse(data.metadataJson)
                if (!Array.isArray(parsedMetadata)) {
                    showError(
                        t(
                            'config.suitability.metadataMustBeArray',
                            'Metadata must be a JSON array'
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

        const payload: ISaveSuggestionGridRequest = {
            prodsuggestgridid: grid?.prodsuggestgridid,
            prodsuggestmethodid: data.prodsuggestmethodid,
            setcode: data.setcode,
            status: data.status,
            metadata: parsedMetadata,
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
                {grid ? t('common.update', 'Update') : t('common.save', 'Save')}
            </Button>
        </div>
    )

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={
                grid
                    ? t('config.suitability.editGrid', 'Edit Grid')
                    : t('config.suitability.addGrid', 'Add Grid')
            }
            subtitle={t(
                'config.suitability.gridEditorDesc',
                'Map setcode with metadata filters'
            )}
            icon={<Grid3x3 className="w-4 h-4" />}
            headerVariant="gradient"
            size="lg"
            footer={footer}
            stickyFooter
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {/* Grid Configuration */}
                    <GradientSection
                        icon={Settings}
                        title={t(
                            'config.suitability.gridConfig',
                            'Grid Configuration'
                        )}
                        color="primary"
                        contentClassName="space-y-4"
                    >
                        <RHFTextInput<SuggestionGridFormData>
                            name="setcode"
                            label={t('config.suitability.setcode', 'Setcode')}
                            placeholder="e.g., FALMOTOR, PRIVATECAR, GCV"
                            helperText={t(
                                'config.suitability.setcodeHint',
                                'Unique identifier for this grid configuration'
                            )}
                            required
                            size="sm"
                        />
                        <RHFDropdown<SuggestionGridFormData>
                            name="status"
                            label={t('config.suitability.status', 'Status')}
                            options={STATUS_OPTIONS.map((opt) => ({
                                value: opt.value,
                                label: t(opt.labelKey, opt.fallback),
                            }))}
                            required
                            size="sm"
                        />
                    </GradientSection>

                    {/* Metadata Section */}
                    <GradientSection
                        icon={Code}
                        title={
                            hasDependencies
                                ? t(
                                      'config.suitability.metadataDependencyValues',
                                      'Metadata (Dependency Values)'
                                  )
                                : t(
                                      'config.suitability.metadata',
                                      'Metadata (JSON Array)'
                                  )
                        }
                        color="emerald"
                        headerRight={
                            !hasDependencies ? (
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
                            ) : null
                        }
                    >
                        {hasDependencies ? (
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    {dependencies.map((dep) => (
                                        <Input
                                            key={dep.dependencykeyword}
                                            label={dep.dependencykeyword}
                                            value={
                                                metadataFields[
                                                    dep.dependencykeyword
                                                ] ?? ''
                                            }
                                            onChange={(e) =>
                                                setMetadataFields((prev) => ({
                                                    ...prev,
                                                    [dep.dependencykeyword]:
                                                        e.target.value,
                                                }))
                                            }
                                            placeholder={`Value for ${dep.dependencykeyword}`}
                                            size="sm"
                                        />
                                    ))}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'config.suitability.metadataDependencyHint',
                                        'Enter values for each dependency keyword. These determine when this grid is selected.'
                                    )}
                                </p>
                            </div>
                        ) : (
                            <RHFTextarea<SuggestionGridFormData>
                                name="metadataJson"
                                rows={6}
                                inputClassName="font-mono text-sm"
                                placeholder='[{"vehicletype": "CAR", "fueltype": "PETROL"}]'
                                helperText={t(
                                    'config.suitability.gridMetadataHint',
                                    'Array of filter objects. Each object defines conditions for grid selection.'
                                )}
                            />
                        )}
                    </GradientSection>

                    {/* Info Box */}
                    <GradientSection
                        icon={Info}
                        title={t(
                            'config.suitability.gridInfo',
                            'Grid Configuration'
                        )}
                        color="sky"
                        padding="compact"
                    >
                        <p className="text-sm text-sky-700 dark:text-sky-300">
                            {t(
                                'config.suitability.gridInfoDesc',
                                'Grids map setcodes to suggestion methods. Metadata filters determine which grid to use based on input parameters.'
                            )}
                        </p>
                    </GradientSection>
                </div>
            </FormProvider>
        </Modal>
    )
}
