/**
 * BrowseTemplatesPanel - 2-step slide panel for browsing and selecting rate table templates
 *
 * Step 1: Choose from available rate tables (GetAvailableRateTables)
 * Step 2: Pick a template from the selected rate table (GetAvailableRateTableTemplates)
 */

import { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs'
import {
    Search,
    ChevronRight,
    ChevronLeft,
    Layers,
    Copy,
    Pencil,
} from 'lucide-react'
import {
    useAvailableRateTables,
    useAvailableRateTableTemplates,
    useRateTableDependencyData,
} from '../../../../hooks'
import type {
    AvailableRateTable,
    AvailableRateTableTemplate,
} from '../../../../types/RateTable/RateTableServices.types'
import type {
    DependencyField,
    FetchField,
} from '../../../../types/RateTable/RateTableStepper.types'
import type {
    BrowseTemplatesPanelProps,
    PanelStep,
} from '@/modules/config/types/RateTable/BrowseTemplatePanel.types'
import BrowseStepIndicator from './BrowseStepIndicator'
import RateTableSelectionList from './RateTableSelectionList'
import TemplateSelectionList from './TemplateSelectionList'

export default function BrowseTemplatesPanel({
    isOpen,
    onClose,
    setFormData,
    isEditMode = false,
    onJumpToUpload,
}: BrowseTemplatesPanelProps) {
    const { t } = useTranslation()
    const [step, setStep] = useState<PanelStep>('select-rate-table')
    const [search, setSearch] = useState('')
    const [selectedRateTable, setSelectedRateTable] =
        useState<AvailableRateTable | null>(null)
    const [selectedTemplate, setSelectedTemplate] =
        useState<AvailableRateTableTemplate | null>(null)

    // Step 1 data
    const { data: rateTables, isLoading: isLoadingRateTables } =
        useAvailableRateTables(isOpen)

    // Step 2 data - only fetch when a rate table is selected and we're on step 2
    const { data: templates, isLoading: isLoadingTemplates } =
        useAvailableRateTableTemplates(
            selectedRateTable?.ratetabletypeuidlist ?? [],
            step === 'select-template' && !!selectedRateTable
        )

    // Fetch dependency data for "Same As Template" flow
    const { data: dependencyData, isLoading: isLoadingDependencies } =
        useRateTableDependencyData(
            selectedTemplate?.ratetabletypeuid,
            !!selectedTemplate
        )

    // Filter rate tables by search
    const filteredRateTables = useMemo(() => {
        if (!rateTables) return []
        if (!search.trim()) return rateTables
        const q = search.toLowerCase()
        return rateTables.filter(
            (rt) =>
                rt.validationratetype?.toLowerCase().includes(q) ||
                rt.ratetabletypedescription?.toLowerCase().includes(q)
        )
    }, [rateTables, search])

    // Filter templates by search
    const filteredTemplates = useMemo(() => {
        if (!templates) return []
        if (!search.trim()) return templates
        const q = search.toLowerCase()
        return templates.filter(
            (t) =>
                t.title?.toLowerCase().includes(q) ||
                t.Data?.some((d) => d.name?.toLowerCase().includes(q))
        )
    }, [templates, search])

    const handleNextStep = () => {
        if (selectedRateTable) {
            setStep('select-template')
            setSearch('')
            setSelectedTemplate(null)
        }
    }

    const handleBack = () => {
        setStep('select-rate-table')
        setSearch('')
        setSelectedTemplate(null)
    }

    const handleClose = () => {
        setStep('select-rate-table')
        setSearch('')
        setSelectedRateTable(null)
        setSelectedTemplate(null)
        onClose()
    }

    // Apply selected template dependencies to the form
    const applyTemplateDependencies = (customize: boolean) => {
        if (!selectedTemplate) return

        // Get distinct items by keyword to avoid duplicates
        const getDistinct = <T,>(arr: T[], key: keyof T): T[] => [
            ...new Map(arr.map((item) => [item[key], item])).values(),
        ]

        const distinctFilterItems = getDistinct(
            (dependencyData ?? []).filter(
                (item) => item.filterorfetch === 'FILTER'
            ),
            'keyword'
        )
        const distinctFetchItems = getDistinct(
            (dependencyData ?? []).filter(
                (item) => item.filterorfetch === 'FETCH'
            ),
            'keyword'
        )

        const dependencies: DependencyField[] = distinctFilterItems.map(
            (item) => ({
                id: customize
                    ? crypto.randomUUID()
                    : item.ratetabledependencyuid,
                category:
                    item.inputorcustom.toLowerCase() as DependencyField['category'],
                fieldName: item.keyword,
                dataType: item.datatype,
                requirement: item.ismandatory
                    ? ('mandatory' as const)
                    : ('optional' as const),
                conditionType: item.comparer,
                isNullable: item.isnullable,
            })
        )

        const fetchFields: FetchField[] = distinctFetchItems.map((item) => ({
            id: customize ? crypto.randomUUID() : item.ratetabledependencyuid,
            fieldName: item.keyword,
            dataType: item.datatype,
            comparer: item.comparer,
            ismandatory: item.ismandatory,
            isnullable: item.isnullable,
            inputorcustom: item.inputorcustom,
        }))

        setFormData((prev) => ({
            ...prev,
            ratetablename: isEditMode
                ? prev.ratetablename
                : selectedTemplate.title,
            saveAsTemplate: !customize,
            templateMode: customize ? 'customize' : 'sameAsTemplate',
            isFromBrowseTemplate: customize,
            selectedTemplateTypeUid: customize
                ? null
                : selectedTemplate.ratetabletypeuid,
            dependencies: dependencies.length
                ? dependencies
                : [
                      {
                          id: crypto.randomUUID(),
                          category: 'input' as const,
                          fieldName: '',
                          dataType: '',
                          requirement: 'mandatory' as const,
                          conditionType: '',
                          isNullable: false,
                      },
                  ],
            fetchFields: fetchFields.length
                ? fetchFields
                : [
                      {
                          id: crypto.randomUUID(),
                          fieldName: '',
                          dataType: 'String',
                          comparer: '',
                          ismandatory: true,
                          isnullable: false,
                          inputorcustom: 'INPUT',
                      },
                  ],
        }))

        handleClose()

        // "Same As Template" — jump directly to upload step
        if (!customize && onJumpToUpload) {
            onJumpToUpload(
                selectedTemplate.ratetabletypeuid,
                selectedRateTable?.ratetabledetailuid
            )
        }
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={handleClose}
            title={t('config.rateTables.browse.title', 'Browse Templates')}
            subtitle={t(
                'config.rateTables.browse.subtitle',
                'Choose from available rate table templates'
            )}
            headerIcon={<Layers className="w-5 h-5 text-primary-500" />}
            size="full"
            className="w-[100vw] md:w-[80vw]"
            contentClassName="px-4 sm:px-6 lg:px-5 py-6"
            footer={
                <div className="flex items-center justify-between w-full px-5 py-3 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="ghost"
                        onClick={handleClose}
                        className="text-slate-500"
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <div className="flex items-center gap-2">
                        {step === 'select-template' ? (
                            <Button
                                variant="outline"
                                onClick={handleBack}
                                icon={<ChevronLeft className="w-4 h-4" />}
                                size="sm"
                            >
                                {t('common.back', 'Back')}
                            </Button>
                        ) : null}
                        {step === 'select-rate-table' ? (
                            <Button
                                variant="premium"
                                onClick={handleNextStep}
                                disabled={!selectedRateTable}
                                icon={<ChevronRight className="w-4 h-4" />}
                                iconPosition="right"
                            >
                                {t(
                                    'config.rateTables.browse.nextStep',
                                    'Next Step'
                                )}
                            </Button>
                        ) : null}
                        {step === 'select-template' && selectedTemplate ? (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        applyTemplateDependencies(true)
                                    }
                                    disabled={isLoadingDependencies}
                                    icon={<Pencil className="w-3.5 h-3.5" />}
                                    size="sm"
                                >
                                    {t(
                                        'config.rateTables.browse.customize',
                                        'Customize'
                                    )}
                                </Button>
                                <Button
                                    variant="premium"
                                    onClick={() =>
                                        applyTemplateDependencies(false)
                                    }
                                    disabled={isLoadingDependencies}
                                    icon={<Copy className="w-3.5 h-3.5" />}
                                    size="sm"
                                >
                                    {t(
                                        'config.rateTables.browse.sameAsTemplate',
                                        'Same As Template'
                                    )}
                                </Button>
                            </>
                        ) : null}
                    </div>
                </div>
            }
        >
            <div className="space-y-4">
                <BrowseStepIndicator step={step} onBack={handleBack} />

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={
                            step === 'select-rate-table'
                                ? t(
                                      'config.rateTables.browse.searchRateTables',
                                      'Search rate tables...'
                                  )
                                : t(
                                      'config.rateTables.browse.searchTemplates',
                                      'Search templates...'
                                  )
                        }
                        size="sm"
                        className="pl-9"
                    />
                </div>

                {/* Step Content */}
                {step === 'select-rate-table' ? (
                    <RateTableSelectionList
                        rateTables={filteredRateTables}
                        isLoading={isLoadingRateTables}
                        search={search}
                        selectedRateTable={selectedRateTable}
                        onSelect={setSelectedRateTable}
                    />
                ) : null}
                {step === 'select-template' ? (
                    <TemplateSelectionList
                        templates={filteredTemplates}
                        isLoading={isLoadingTemplates}
                        search={search}
                        selectedRateTableName={
                            selectedRateTable?.validationratetype ?? ''
                        }
                        selectedTemplate={selectedTemplate}
                        onSelect={setSelectedTemplate}
                    />
                ) : null}
            </div>
        </SlidePanel>
    )
}
