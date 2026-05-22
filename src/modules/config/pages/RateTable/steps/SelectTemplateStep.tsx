/**
 * Step 1: Select Template / Add Fields
 *
 * Rate table name, save-as-template, MaxMatch toggle,
 * dynamic dependency rows, and fetch field rows.
 */

import clsx from 'clsx'
import { LayoutTemplate, Layers } from 'lucide-react'
import { useFormContext } from 'react-hook-form'

import { SectionLoader } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { RadioButton } from '@/components/ui/RadioButton'
import {
    RHFTextInput,
    RHFCheckbox,
    RHFToggle,
} from '@/components/ui/form-inputs/rhf'
import type {
    TemplateMode,
    RateTableFormData,
} from '@/modules/config/types/RateTable/RateTableStepper.types'
import type { SelectTemplateStepProps } from '@/modules/config/types/RateTable/SelectTemplateStep.types'
import type { RateTableSidePanelFormData } from '@/modules/config/schemas/rateTableSidePanel.schema'
import type { Dispatch, SetStateAction } from 'react'

import BrowseTemplatesPanel from './components/BrowseTemplatesPanel'
import { DependencyFieldsTable } from './components/DependencyFieldsTable'
import { FetchFieldsTable } from './components/FetchFieldsTable'
import { useSelectTemplateStep } from './useSelectTemplateStep'

export default function SelectTemplateStep({
    editingRateTable,
    onJumpToUpload,
}: Pick<
    SelectTemplateStepProps,
    'editingRateTable' | 'panelMode' | 'onJumpToUpload'
>) {
    const {
        t,
        isDesktop,
        isBrowsePanelOpen,
        setIsBrowsePanelOpen,
        isFieldsDisabled,
        isMastersLoading,
        isDependencyLoading,
        TEMPLATE_MODE_OPTIONS,
        handleTemplateModeChange,
        CATEGORY_OPTIONS,
        CONDITION_OPTIONS,
        DATA_TYPE_OPTIONS,
        STRATEGY_OPTIONS,
        KEYWORD_OPTIONS,
        depFields,
        fetchFieldsArr,
        updateDependency,
        handleCategoryChange,
        handleKeywordChange,
        addDependency,
        removeDependency,
        updateFetch,
        addFetch,
        removeFetch,
    } = useSelectTemplateStep({ editingRateTable })

    const { watch, getValues, reset } =
        useFormContext<RateTableSidePanelFormData>()

    const templateMode = watch('templateMode')

    // Compatibility wrapper so BrowseTemplatesPanel (unchanged) can still call setFormData
    const setFormData: Dispatch<SetStateAction<RateTableFormData>> = (
        updater
    ) => {
        const current = getValues()
        const next =
            typeof updater === 'function'
                ? updater(current as unknown as RateTableFormData)
                : updater
        reset(next as unknown as RateTableSidePanelFormData, {
            keepErrors: false,
            keepTouched: false,
        })
    }

    if (isMastersLoading || isDependencyLoading) {
        return <SectionLoader padding="lg" />
    }

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* ── Header: Rate Table Name + Template Mode Toggle ── */}
            <Card
                variant="default"
                padding="md"
                className="border-slate-200 dark:border-slate-800 shadow-xs overflow-visible"
            >
                <div
                    className={clsx(
                        'flex flex-col lg:flex-row gap-3 justify-between',
                        'lg:items-center'
                    )}
                >
                    <div
                        className={clsx(
                            'flex-1 lg:max-w-md max-[480px]:max-w-full w-full',
                            isDesktop ? 'max-w-full' : ''
                        )}
                    >
                        <RHFTextInput
                            name="ratetablename"
                            label={t(
                                'config.rateTables.name',
                                'Rate Table Name'
                            )}
                            placeholder={t(
                                'config.rateTables.namePlaceholder',
                                'Enter rate table name'
                            )}
                            className="font-bold"
                            size="sm"
                            required
                            disabled={isFieldsDisabled}
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                        {/* Template Mode Toggle — only visible in edit mode */}
                        {templateMode && !!editingRateTable ? (
                            <>
                                <RadioButton
                                    options={TEMPLATE_MODE_OPTIONS}
                                    value={templateMode}
                                    onChange={(v) =>
                                        handleTemplateModeChange(
                                            v as TemplateMode
                                        )
                                    }
                                    size="sm"
                                    className="h-8 w-full md:w-56 shrink-0"
                                />
                                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden lg:block" />
                            </>
                        ) : null}
                        <div className="flex items-center gap-3 flex-wrap">
                            <RHFCheckbox
                                name="saveAsTemplate"
                                label={t(
                                    'config.rateTables.saveAsTemplate',
                                    'Save As Template'
                                )}
                                className="gap-1.5! whitespace-nowrap text-xs"
                                size="sm"
                            />
                            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
                            <RHFToggle
                                name="maxMatch"
                                label={t(
                                    'config.rateTables.maxMatch',
                                    'MaxMatch'
                                )}
                            />
                            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
                            <RHFCheckbox
                                name="editableByUW"
                                label={t(
                                    'config.rateTables.editableByUW',
                                    'Editable By UW'
                                )}
                                className="gap-1.5! whitespace-nowrap text-xs"
                                size="sm"
                            />
                        </div>
                    </div>
                </div>
            </Card>

            {/* ── Section Header ── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <div>
                    <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary-500" />
                        {t(
                            'config.rateTables.whichFields',
                            'Define Table Fields'
                        )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t(
                            'config.rateTables.defineFieldsDesc',
                            'Configure dependency and fetch fields to structure your rate table'
                        )}
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="xs"
                    icon={<LayoutTemplate className="w-3.5 h-3.5" />}
                    className="bg-white dark:bg-slate-800 shadow-xs font-bold text-xs uppercase tracking-wide h-8"
                    onClick={() => setIsBrowsePanelOpen(true)}
                >
                    {t(
                        'config.rateTables.selectFromTemplates',
                        'Browse Templates'
                    )}
                </Button>
            </div>

            {/* ── DEPENDENCIES Section ── */}
            <DependencyFieldsTable
                dependencies={
                    depFields as unknown as Parameters<
                        typeof DependencyFieldsTable
                    >[0]['dependencies']
                }
                maxMatch={watch('maxMatch')}
                isFieldsDisabled={isFieldsDisabled}
                CATEGORY_OPTIONS={CATEGORY_OPTIONS}
                KEYWORD_OPTIONS={KEYWORD_OPTIONS}
                DATA_TYPE_OPTIONS={DATA_TYPE_OPTIONS}
                STRATEGY_OPTIONS={STRATEGY_OPTIONS}
                CONDITION_OPTIONS={CONDITION_OPTIONS}
                updateDependency={updateDependency}
                handleCategoryChange={handleCategoryChange}
                handleKeywordChange={handleKeywordChange}
                addDependency={addDependency}
                removeDependency={removeDependency}
            />

            {/* ── FETCH Section ── */}
            <FetchFieldsTable
                fetchFields={
                    fetchFieldsArr as unknown as Parameters<
                        typeof FetchFieldsTable
                    >[0]['fetchFields']
                }
                isFieldsDisabled={isFieldsDisabled}
                DATA_TYPE_OPTIONS={DATA_TYPE_OPTIONS}
                updateFetch={updateFetch}
                addFetch={addFetch}
                removeFetch={removeFetch}
            />

            {/* ── Browse Templates Panel ── */}
            <BrowseTemplatesPanel
                isOpen={isBrowsePanelOpen}
                onClose={() => setIsBrowsePanelOpen(false)}
                setFormData={setFormData}
                isEditMode={!!editingRateTable}
                onJumpToUpload={onJumpToUpload}
            />
        </div>
    )
}
