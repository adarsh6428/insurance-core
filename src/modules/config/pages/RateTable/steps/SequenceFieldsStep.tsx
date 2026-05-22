/**
 * Step 2: Sequence Fields
 *
 * Fetches dependency data from API using savedRateTableId,
 * then displays it in a DraggableTable for reordering.
 */

import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Button } from '@/components/ui/Button'
import { PlusCircle } from 'lucide-react'
import { getDependencyDataFromTemplate } from '../../../services/RateTable/rateTableService'
import type { StepComponentProps } from '../../../types/RateTable/RateTableStepper.types'
import type { RawRateTableDependency } from '../../../types/RateTable/SelectTemplateStep.types'
import type { DependencyRow } from '@/modules/config/types/RateTable/SequenceFieldStep.types'
import type { RateTableSidePanelFormData } from '../../../schemas/rateTableSidePanel.schema'

export default function SequenceFieldsStep({
    savedRateTableId,
    editingRateTable,
    onGoToStep,
}: Pick<
    StepComponentProps,
    'savedRateTableId' | 'editingRateTable' | 'panelMode' | 'onGoToStep'
>) {
    const { setValue } = useFormContext<RateTableSidePanelFormData>()
    const { t } = useTranslation()

    const rateTableId = savedRateTableId ?? editingRateTable?.ratetableid

    const [rows, setRows] = useState<DependencyRow[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const fetchedForIdRef = useRef<string | number | null>(null)

    // Fetch dependency data when rateTableId is available
    // Ref guard prevents StrictMode double call; no cancelled flag needed (React 18 safe)
    useEffect(() => {
        if (!rateTableId) return
        if (fetchedForIdRef.current === rateTableId) return

        fetchedForIdRef.current = rateTableId
        setIsLoading(true)

        getDependencyDataFromTemplate(rateTableId)
            .then((data) => {
                if (Array.isArray(data)) {
                    const mapped = data.map(
                        (item: RawRateTableDependency, index: number) => ({
                            ratetabledependencyuid:
                                item.ratetabledependencyuid || '',
                            keyword: item.keyword || '',
                            datatype: item.datatype || '',
                            comparer: item.comparer || '',
                            colindex: item.colindex ?? index,
                            priorityscore: item.priorityscore ?? null,
                            prioritysequence: item.prioritysequence ?? null,
                        })
                    )
                    setRows(mapped)

                    // Sync initial sequence order to form so it's available on save
                    setValue(
                        'sequenceOrder',
                        mapped.map((item, index) => ({
                            ratetabledependencyuid: item.ratetabledependencyuid,
                            colindex: index,
                        }))
                    )
                }
            })
            .catch((err) => {
                console.error('Failed to fetch dependency data:', err)
            })
            .finally(() => {
                setIsLoading(false)
            })
    }, [rateTableId])

    // Handle reorder and sync sequenceOrder back to RHF form
    const handleReorder = useCallback(
        (reorderedItems: DependencyRow[]) => {
            const updated = reorderedItems.map((item, index) => ({
                ...item,
                colindex: index,
            }))
            setRows(updated)

            setValue(
                'sequenceOrder',
                updated.map((item, index) => ({
                    ratetabledependencyuid: item.ratetabledependencyuid,
                    colindex: index,
                }))
            )
        },
        [setValue]
    )

    const columns: IDraggableColumn<DependencyRow>[] = useMemo(
        () => [
            {
                key: 'keyword',
                header: t('config.rateTables.keywordName', 'Keyword Name'),
                render: (item) => (
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'datatype',
                header: t('config.rateTables.dataType', 'Data Type'),
            },
            {
                key: 'comparer',
                header: t('config.rateTables.conditionType', 'Condition Type'),
                align: 'center' as const,
            },
            {
                key: 'priorityscore',
                header: t('config.rateTables.priorityScore', 'Priority Score'),
                align: 'center' as const,
            },
            {
                key: 'prioritysequence',
                header: t(
                    'config.rateTables.prioritySequence',
                    'Priority Sequence'
                ),
                align: 'center' as const,
            },
        ],
        [t]
    )

    return (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Header with count and Add Field button */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                    {rows.length} {t('config.rateTables.fields', 'Fields')}
                </h3>
                <Button
                    variant="outline"
                    size="sm"
                    icon={<PlusCircle className="w-4 h-4" />}
                    onClick={() => onGoToStep?.('select-template')}
                >
                    {t('config.rateTables.addField', 'Add Field')}
                </Button>
            </div>

            <DraggableTable<DependencyRow>
                columns={columns}
                data={rows}
                keyExtractor={(item) => item.ratetabledependencyuid}
                onReorder={handleReorder}
                config={{
                    enableDragDrop: true,
                    enableSearch: true,
                    enableSequenceInput: true,
                }}
                searchKeys={['keyword', 'datatype', 'comparer']}
                searchPlaceholder={t(
                    'config.rateTables.searchFields',
                    'Search fields...'
                )}
                loading={isLoading}
                emptyMessage={
                    rateTableId
                        ? t(
                              'config.rateTables.noDependencies',
                              'No dependency fields found'
                          )
                        : t(
                              'config.rateTables.saveStep1First',
                              'Please save Step 1 first to load fields'
                          )
                }
                stickyHeader
            />
        </div>
    )
}
