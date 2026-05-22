import { useMemo } from 'react'
import { Search } from 'lucide-react'

import { Input } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Radio } from '@/components/ui/form-inputs/Radio'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import type { IMedicalParameterSet } from '../../../../types/STPRules/medicalGrid.types'
import type { ParameterSetStepProps } from '../../../../types/STPRules/medicalGridTemplate.types'

export function ParameterSetStep({
    parameterSets,
    isLoading,
    selectedUid,
    onSelect,
    search,
    onSearchChange,
}: ParameterSetStepProps) {
    const { t } = useTranslation()

    const columns: IDraggableColumn<IMedicalParameterSet>[] = useMemo(
        () => [
            {
                key: 'select',
                header: t('common.select', 'Select'),
                width: '60px',
                render: (item: IMedicalParameterSet) => (
                    <Radio
                        label=""
                        checked={selectedUid === item.medicalparametersetuid}
                        onChange={() => onSelect(item.medicalparametersetuid)}
                    />
                ),
            },
            {
                key: 'medicalparametercode',
                header: t('config.stp.template.setName', 'Set Name'),
                sortable: true,
                minWidth: '200px',
                render: (item: IMedicalParameterSet) => (
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                        {item.medicalparametercode}
                    </span>
                ),
            },
            {
                key: 'parametersIncluded',
                header: t(
                    'config.stp.template.parametersIncluded',
                    'Parameters Included'
                ),
                minWidth: '140px',
                render: (item: IMedicalParameterSet) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.parameters?.length ?? 0}
                    </span>
                ),
            },
            {
                key: 'totalValues',
                header: t('config.stp.template.totalValues', 'Total Values'),
                minWidth: '120px',
                render: (item: IMedicalParameterSet) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.metadata?.length ?? 0}
                    </span>
                ),
            },
        ],
        [t, selectedUid, onSelect]
    )

    if (isLoading) return <SectionLoader />

    return (
        <div className="space-y-3">
            <Input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t(
                    'config.stp.template.searchParameterSets',
                    'Search parameter sets...'
                )}
                leftIcon={<Search />}
                size="sm"
            />

            <DraggableTable<IMedicalParameterSet>
                columns={columns}
                data={parameterSets}
                keyExtractor={(item) => item.medicalparametersetuid}
                stickyHeader
                emptyMessage={t(
                    'config.stp.template.noParameterSets',
                    'No parameter sets found'
                )}
                config={{
                    enableDragDrop: false,
                    enableSearch: false,
                    enablePagination: true,
                }}
                pagination={{
                    type: 'arrowpage' as const,
                    pageSize: 10,
                }}
            />
        </div>
    )
}
