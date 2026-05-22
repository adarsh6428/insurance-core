import { Save } from 'lucide-react'
import React, { useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { Select, type SelectOption } from '@/components/ui/form-inputs/Select'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { useLanguage } from '@/context/LanguageContext'

import type { IStepsPanelProps } from './types'

export const StepsPanel: React.FC<IStepsPanelProps> = ({
    steps,
    onToggleApplicable,
    onDependenciesChange,
    onSave,
    isSaving = false,
}) => {
    const { t } = useLanguage()

    const allStepOptions: SelectOption[] = useMemo(
        () =>
            steps.map((step) => ({
                value: step.journeystep,
                label: step.description || step.journeystep,
            })),
        [steps]
    )

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {t(
                        'config.template.sequencing.stepsPanel',
                        'Steps Configuration'
                    )}
                </h3>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto px-5 py-3">
                <div className="space-y-4">
                    {steps
                        .filter((s) => s.description?.toLowerCase() !== 'login')
                        .map((step) => {
                            const options = allStepOptions.filter(
                                (opt) => opt.value !== step.journeystep
                            )

                            const selectedDeps: string[] = step.dependencies
                                ? step.dependencies
                                      .split(',')
                                      .map((d) => d.trim())
                                      .filter(Boolean)
                                : []

                            return (
                                <div
                                    key={step.journeystep}
                                    className="flex items-center gap-4"
                                >
                                    <div className="w-[45%] shrink-0">
                                        <Switch
                                            checked={step.isapplicable}
                                            onChange={(checked) =>
                                                onToggleApplicable(
                                                    step.journeystep,
                                                    checked
                                                )
                                            }
                                            label={
                                                step.description ||
                                                step.journeystep
                                            }
                                            size="sm"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <Select
                                            value={selectedDeps}
                                            onChange={(val) => {
                                                const deps = (
                                                    Array.isArray(val)
                                                        ? val
                                                        : [val]
                                                ) as string[]
                                                onDependenciesChange(
                                                    step.journeystep,
                                                    deps
                                                )
                                            }}
                                            options={options}
                                            multiSelect
                                            placeholder={t(
                                                'config.template.sequencing.selectDependencies',
                                                'Select dependencies'
                                            )}
                                            size="sm"
                                            clearable
                                        />
                                    </div>
                                </div>
                            )
                        })}
                </div>
            </div>

            {/* Footer with save button */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-700">
                <Button
                    variant="primary"
                    size="sm"
                    onClick={onSave}
                    loading={isSaving}
                    className="w-full"
                >
                    <Save className="w-4 h-4" />
                    {t('common.save', 'Save')}
                </Button>
            </div>
        </div>
    )
}
