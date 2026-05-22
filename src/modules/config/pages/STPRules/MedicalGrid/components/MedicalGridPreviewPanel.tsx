import { useMemo } from 'react'
import { Table2 } from 'lucide-react'

import { SlidePanel } from '@/components/ui/SlidePanel'
import { SectionLoader } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import {
    useMedicalGridHeaders,
    useMedicalGridMatrix,
} from '../../../../hooks/STPRules/useMedicalGrid'
import type { IMedicalGridHeader } from '../../../../types/STPRules/medicalGrid.types'

// Sort: non-numeric captions first, then numeric by first number
function sortHeaders(headers: IMedicalGridHeader[]) {
    return [...headers].sort((a, b) => {
        const aNum = a.caption.match(/\d+/)
        const bNum = b.caption.match(/\d+/)
        if (!aNum && bNum) return -1
        if (aNum && !bNum) return 1
        if (!aNum && !bNum) return 0
        return Number(aNum?.[0] ?? 0) - Number(bNum?.[0] ?? 0)
    })
}

export function MedicalGridPreviewPanel({
    isOpen,
    onClose,
    medicalgriduid,
    gridCode,
}: {
    isOpen: boolean
    onClose: () => void
    medicalgriduid: string | null
    gridCode: string
}) {
    const { t } = useTranslation()
    const { data: headers = [], isLoading: isLoadingHeaders } =
        useMedicalGridHeaders(medicalgriduid, isOpen && !!medicalgriduid)
    const { data: matrixData = [], isLoading: isLoadingMatrix } =
        useMedicalGridMatrix(medicalgriduid, isOpen && !!medicalgriduid)

    const isLoading = isLoadingHeaders || isLoadingMatrix

    // Build columns from headers
    const columns = useMemo<IDraggableColumn<Record<string, string>>[]>(
        () =>
            sortHeaders(headers).map((h) => ({
                key: h.controlid,
                header: h.caption,
                sortable: true,
                minWidth: h.controlid === 'txt_RowCol' ? '180px' : '100px',
            })),
        [headers]
    )

    // Map matrix rows — convert values to strings and add _id
    const rows = useMemo<Record<string, string>[]>(() => {
        if (!matrixData.length) return []
        return matrixData.map((row, index) => {
            const mapped: Record<string, string> = {
                _id: `row-${index}`,
            }
            for (const key of Object.keys(row)) {
                mapped[key] = String(row[key] ?? '')
            }
            return mapped
        })
    }, [matrixData])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={`${t('config.stp.medicalGrid.preview', 'Preview')} — ${gridCode}`}
            headerIcon={<Table2 className="w-5 h-5" />}
            size="full"
            className="w-screen md:w-[90vw]"
            contentClassName="px-4 sm:px-6 py-6"
        >
            {isLoading ? (
                <SectionLoader padding="lg" />
            ) : columns.length > 0 ? (
                <DraggableTable<Record<string, string>>
                    columns={columns}
                    data={rows}
                    keyExtractor={(item) => item._id ?? ''}
                    emptyMessage={t(
                        'config.stp.medicalGrid.noPreviewData',
                        'No data available. Upload a file to populate the grid.'
                    )}
                    config={{
                        enableDragDrop: false,
                        enableSearch: true,
                    }}
                    stickyHeader
                />
            ) : (
                <p className="text-sm text-slate-500 text-center py-10">
                    {t(
                        'config.stp.medicalGrid.noHeaders',
                        'No headers found for this grid.'
                    )}
                </p>
            )}
        </SlidePanel>
    )
}
