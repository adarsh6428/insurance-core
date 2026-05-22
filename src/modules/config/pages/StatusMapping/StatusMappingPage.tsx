import { Save } from 'lucide-react'
import { useState, useCallback, useMemo } from 'react'

import {
    Checkbox,
    DraggableTable,
    ListingHeader,
    type IDraggableColumn,
} from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import {
    useStatusMapping,
    useSaveStatusMapping,
} from '../../hooks/useStatusMapping'
import type { StatusMappingRow } from '../../types'

export default function StatusMappingPage() {
    const { t } = useTranslation()
    const [selection, setSelection] = useState<Record<string, boolean>>({})
    const [edits, setEdits] = useState<
        Record<string, { description?: string; errorMessage?: string }>
    >({})

    const { data: apiData = [], isLoading } = useStatusMapping()
    const { mutate: saveStatusMapping, isPending: isSaving } =
        useSaveStatusMapping()

    const tableData: StatusMappingRow[] = useMemo(() => {
        return apiData.map((item, idx) => {
            const key = item?.status ?? `status-${idx}`
            return {
                _uid: `status-${idx}`,
                isSelected: selection[key] ?? item?.activestatus1 === 'ACTV',
                statusName: item?.status ?? '',
                description: item?.status ?? '',
                errorMessage: (() => {
                    try {
                        const meta = item?.metadata1
                        if (meta && meta !== 'null') {
                            return JSON.parse(meta).errormessage?.trim() ?? ''
                        }
                        return ''
                    } catch {
                        return ''
                    }
                })(),
            }
        })
    }, [apiData, selection, edits])

    const handleCheckbox = useCallback(
        (statusName: string, checked: boolean) => {
            setSelection((prev) => ({ ...prev, [statusName]: checked }))
        },
        []
    )

    const handleCellChange = useCallback(
        (
            statusName: string,
            field: 'description' | 'errorMessage',
            value: string
        ) => {
            setEdits((prev) => ({
                ...prev,
                [statusName]: { ...prev[statusName], [field]: value },
            }))
        },
        []
    )

    const handleSave = useCallback(() => {
        const selectedRows = tableData.filter((row) => row.isSelected)
        const producttransactionstatusmaps = selectedRows.map((row) => ({
            status: row.statusName,
            activestatus: 'ACTV',
            metadata: row.errorMessage
                ? JSON.stringify({ errormessage: row.errorMessage })
                : null,
        }))
        saveStatusMapping(producttransactionstatusmaps)
    }, [tableData, saveStatusMapping])

    const columns: IDraggableColumn<StatusMappingRow>[] = [
        {
            key: 'isSelected',
            header: t('config.statusMapping.applicable', 'Applicable'),
            render: (item) => (
                <Checkbox
                    label=""
                    checked={item.isSelected}
                    onChange={(e) =>
                        handleCheckbox(item.statusName, e.target.checked)
                    }
                    className="w-4 h-4"
                />
            ),
            className: 'w-12 text-center',
        },
        {
            key: 'statusName',
            header: t('config.statusMapping.statusName', 'Status Name'),
        },
        {
            key: 'description',
            header: t('config.statusMapping.description', 'Description'),
            cellType: 'input',
            placeholder: t(
                'config.statusMapping.enterDescription',
                'Enter description'
            ),
            onCellChange: (item, _key, value) =>
                handleCellChange(item.statusName, 'description', value),
        },
        {
            key: 'errorMessage',
            header: t('config.statusMapping.errorMessage', 'Error Message'),
            cellType: 'input',
            placeholder: t(
                'config.statusMapping.enterErrorMessage',
                'Enter error message'
            ),
            onCellChange: (item, _key, value) =>
                handleCellChange(item.statusName, 'errorMessage', value),
        },
    ]

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
            <div className="w-full pt-0 pb-3">
                <ListingHeader
                    title={t('config.statusMapping.title', 'Status Mapping')}
                    subtitle={t(
                        'config.statusMapping.subtitle',
                        'Configure eligibility status mappings for transactions'
                    )}
                    hiddenControls={['filter', 'sort', 'search']}
                />
            </div>

            <div className="w-full pb-4 space-y-2">
                <DraggableTable
                    columns={columns}
                    data={tableData}
                    keyExtractor={(item) => item._uid}
                    config={{
                        enablePagination: true,
                    }}
                    mobileConfig={{
                        titleKey: 'statusName',
                        subtitleKey: 'description',
                    }}
                    loading={isLoading}
                />
                <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                    <Button
                        onClick={handleSave}
                        icon={<Save />}
                        variant="primary"
                        className="w-full sm:w-auto"
                        disabled={isSaving}
                    >
                        {t('common.saveChanges', 'Save Changes')}
                    </Button>
                </div>
            </div>
        </div>
    )
}
