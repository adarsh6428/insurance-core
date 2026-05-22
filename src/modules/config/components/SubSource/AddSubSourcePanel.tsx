import { clsx } from 'clsx'
import {
    ArrowLeft,
    ArrowRight,
    GitBranchPlus,
    Key,
    LayoutTemplate,
} from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'
import type { Step } from '@/types/stepIndicator.types'

import { TEMPLATE_SECTIONS } from '../../hooks/Source/useSourceConfig'
import type { ISectionConfig } from '../../types/Source/source.types'
import type { IAddSubSourcePanelProps } from '../../types/SubSource/subSourceComponent.types'
import { KeyValueRow } from './KeyValueRow'
import { SectionRow } from './SectionRow'

// ─── Steps config ─────────────────────────────────────────────────────────────
const STEPS: Step[] = [
    { id: 'name-keys', label: 'Name & Key Values' },
    { id: 'sections-templates', label: 'Sections & Templates' },
]

// ─── Main component ───────────────────────────────────────────────────────────
export const AddSubSourcePanel: React.FC<IAddSubSourcePanelProps> = ({
    isOpen,
    onClose,
    onNext,
    sourceName,
    subSourceName,
    onSubSourceNameChange,
    keys,
    keyValues,
    onKeyValueChange,
    companycode,
    isSaving = false,
    currentStep,
    onStepChange,
    sections = TEMPLATE_SECTIONS,
}) => {
    const { t } = useTranslation()

    const isStep1 = currentStep === 'name-keys'

    // Track which sections are checked and their selected templates
    const [checkedSections, setCheckedSections] = useState<Set<string>>(
        new Set()
    )
    const [templateMap, setTemplateMap] = useState<Record<string, string>>({})
    const [nameError, setNameError] = useState('')

    // Reset local state when panel opens
    useEffect(() => {
        if (isOpen) {
            setCheckedSections(new Set())
            setTemplateMap({})
            setNameError('')
        }
    }, [isOpen])

    const toggleSection = (key: string) => {
        setCheckedSections((prev) => {
            const next = new Set(prev)
            if (next.has(key)) {
                next.delete(key)
            } else {
                next.add(key)
            }
            return next
        })
    }

    const handleTemplateChange = (sectionKey: string, value: string) => {
        setTemplateMap((prev) => ({ ...prev, [sectionKey]: value }))
    }

    const stepsWithCompletion = useMemo<Step[]>(
        () =>
            STEPS.map((step) => ({
                ...step,
                isComplete:
                    step.id === 'name-keys' &&
                    currentStep === 'sections-templates',
            })),
        [currentStep]
    )

    const checkedCount = checkedSections.size

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.source.createSubSource', 'Create Sub-Source')}
            subtitle={sourceName}
            headerIcon={<GitBranchPlus className="w-5 h-5" />}
            position="right"
            size="xl"
            closeOnBackdropClick
            closeOnEscape
            footer={
                <div className="flex items-center justify-between">
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<ArrowLeft className="w-4 h-4" />}
                        onClick={
                            isStep1 ? onClose : () => onStepChange('name-keys')
                        }
                        disabled={isSaving}
                        className={clsx(
                            'text-slate-600 dark:text-slate-300',
                            'hover:text-slate-800 dark:hover:text-slate-100',
                            'hover:bg-slate-100 dark:hover:bg-slate-700'
                        )}
                    >
                        {isStep1
                            ? t('common.cancel', 'Cancel')
                            : t('common.back', 'Back')}
                    </Button>
                    {isStep1 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                                if (!subSourceName.trim()) {
                                    setNameError(
                                        t(
                                            'common.fieldRequired',
                                            'This field is required'
                                        )
                                    )
                                    return
                                }
                                setNameError('')
                                onNext()
                            }}
                        >
                            {t('common.next', 'Next')}
                            <ArrowRight className="w-4 h-4 ml-1" />
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => onNext(checkedSections, templateMap)}
                            loading={isSaving}
                        >
                            {t(
                                'config.source.createSubSource',
                                'Create Sub-Source'
                            )}
                        </Button>
                    )}
                </div>
            }
        >
            <div className="p-4">
                {/* Step indicator */}
                <div className="mb-4">
                    <StepIndicator
                        steps={stepsWithCompletion}
                        currentStep={currentStep}
                        onStepClick={onStepChange}
                        restrictNavigation={false}
                        variant="bar"
                        compact
                    />
                </div>

                {/* Step 1: Name & Key Values */}
                {isStep1 ? (
                    <div className="animate-fade-in space-y-4">
                        {/* Sub-Source Name */}
                        <Input
                            label={t(
                                'config.source.subSourceName',
                                'Sub-Source Name'
                            )}
                            placeholder={t(
                                'config.source.subSourceNamePlaceholder',
                                'e.g. Marsh SME'
                            )}
                            required
                            value={subSourceName}
                            onChange={(e) => {
                                onSubSourceNameChange(e.target.value)
                                if (nameError) setNameError('')
                            }}
                            error={nameError}
                        />

                        {/* Assign Values Per Key */}
                        {keys?.length > 0 ? (
                            <div>
                                <div className="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 border border-primary-100 dark:border-primary-700/40">
                                    <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
                                        <Key className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                    </div>
                                    <h4 className="text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wide">
                                        {t(
                                            'config.source.assignValuesPerKey',
                                            'Assign Values Per Key'
                                        )}
                                    </h4>
                                    <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-200/60 dark:bg-primary-800/40 text-primary-700 dark:text-primary-300">
                                        {keys?.length}{' '}
                                        {keys?.length === 1 ? 'key' : 'keys'}
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {keys?.map((keyDef, idx) => (
                                        <KeyValueRow
                                            key={keyDef?.keyword}
                                            keyword={keyDef?.keyword}
                                            comparor={keyDef?.comparor}
                                            label={keyDef?.label}
                                            options={keyDef?.options}
                                            value={
                                                keyValues?.[keyDef?.keyword] ??
                                                ''
                                            }
                                            onChange={(val) =>
                                                onKeyValueChange(
                                                    keyDef?.keyword,
                                                    val
                                                )
                                            }
                                            index={idx}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </div>
                ) : null}

                {/* Step 2: Sections & Templates */}
                {!isStep1 ? (
                    <div className="animate-fade-in">
                        {/* Section header — gradient style matching Step 1 */}
                        <div className="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 border border-primary-100 dark:border-primary-700/40">
                            <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
                                <LayoutTemplate className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            </div>
                            <h4 className="text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wide">
                                {t(
                                    'config.source.selectSectionsTemplates',
                                    'Select Sections & Templates'
                                )}
                            </h4>
                            {checkedCount > 0 && (
                                <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-200/60 dark:bg-primary-800/40 text-primary-700 dark:text-primary-300">
                                    {checkedCount}{' '}
                                    {t('common.selected', 'selected')}
                                </span>
                            )}
                        </div>

                        {/* Column headers */}
                        <div className="flex items-center px-4 pb-1.5 mb-0.5">
                            <div className="flex-1">
                                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                    {t('config.source.section', 'Section')}
                                </span>
                            </div>
                            <div className="w-64 text-right">
                                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                    {t('config.source.template', 'Template')}
                                </span>
                            </div>
                        </div>

                        {/* Section rows */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                            {sections.map((section) => (
                                <SectionRow
                                    key={section.key}
                                    groupCode={section.groupCode}
                                    label={section.label}
                                    companycode={companycode}
                                    isChecked={checkedSections.has(section.key)}
                                    onToggle={() => toggleSection(section.key)}
                                    selectedTemplate={
                                        templateMap[section.key] ?? ''
                                    }
                                    onTemplateChange={(val) =>
                                        handleTemplateChange(section.key, val)
                                    }
                                    templatetypecode={section.templatetypecode}
                                />
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>
        </SlidePanel>
    )
}
