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

import type { IMedicalGrid } from '../../../../types/STPRules/medicalGrid.types'
import type { MedicalGridStepProps } from '../../../../types/STPRules/medicalGridTemplate.types'

export function MedicalGridStep({
    medicalGrids,
    isLoading,
    selectedUid,
    onSelect,
    search,
    onSearchChange,
}: MedicalGridStepProps) {
    const { t } = useTranslation()

    const columns: IDraggableColumn<IMedicalGrid>[] = useMemo(
        () => [
            {
                key: 'select',
                header: t('common.select', 'Select'),
                width: '60px',
                render: (item: IMedicalGrid) => (
                    <Radio
                        label=""
                        checked={selectedUid === item.medicalgriduid}
                        onChange={() => onSelect(item.medicalgriduid)}
                    />
                ),
            },
            {
                key: 'medicalgridcode',
                header: t('config.stp.template.setName', 'Medical Grid'),
                sortable: true,
                minWidth: '200px',
                render: (item: IMedicalGrid) => (
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                        {item.medicalgridcode}
                    </span>
                ),
            },
            {
                key: 'dependencies',
                header: t(
                    'config.stp.template.parametersIncluded',
                    'Parameters Included'
                ),
                minWidth: '140px',
                render: (item: IMedicalGrid) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.dependencies?.length ?? 0}
                    </span>
                ),
            },
            {
                key: 'tests',
                header: t('config.stp.template.totalValues', 'Total Values'),
                minWidth: '120px',
                render: (item: IMedicalGrid) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.medicaltests?.length ?? 0}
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
                    'config.stp.template.searchMedicalGrids',
                    'Search medical grids...'
                )}
                leftIcon={<Search />}
                size="sm"
            />

            <DraggableTable<IMedicalGrid>
                columns={columns}
                data={medicalGrids}
                keyExtractor={(item) => item.medicalgriduid}
                stickyHeader
                emptyMessage={t(
                    'config.stp.template.noMedicalGrids',
                    'No medical grids found'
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
