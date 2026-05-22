/**
 * ManageCodeSidePanel - Side panel for managing API codes
 * Uses EditableConfigTable for column-driven inline editing
 */

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { LoadingPlaceholder } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { EditableConfigTable } from './EditableConfigTable'
import { fetchApiMaster } from '../../../services/APIconfig/ApiConfigService'
import {
    useApiConfigMasters,
    MASTER_TYPES,
} from '../../../hooks/APIconfig/useApiConfig'
import type {
    EditableColumn,
    ApiConfigMasterValidOption,
    ApiMasterRow,
    ManageCodeSidePanelProps,
} from '../../../types/apiConfig/apiConfig.types'

function createEmptyRow(): Record<string, string> {
    return {
        id: crypto.randomUUID(),
        apiCode: '',
        apiName: '',
        apiCategory: '',
    }
}

function mapApiRowToTableRow(item: ApiMasterRow): Record<string, string> {
    return {
        id: String(item.id || crypto.randomUUID()),
        apiCode: String(item.apicode || ''),
        apiName: String(item.apiname || ''),
        apiCategory: String(item.apicategory || ''),
    }
}

export function ManageCodeSidePanel({
    isOpen,
    onClose,
}: ManageCodeSidePanelProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const [searchTerm, setSearchTerm] = useState('')
    const [appliedSearch, setAppliedSearch] = useState('')

    // API Code dropdown options from APIMASTER
    const { data: apiMasterData } = useApiConfigMasters(MASTER_TYPES.APIMASTER)
    const apiCodeOptions = useMemo(() => {
        if (!apiMasterData || apiMasterData.length === 0) return []
        const validOptions = apiMasterData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: String(
                option['apicode'] || option.keywordvalue || option.code || ''
            ),
            label: String(
                option['apiname'] ||
                    option.keyworddisplay ||
                    option.display ||
                    ''
            ),
        }))
    }, [apiMasterData])

    // API Category dropdown options from APICATEGORYMASTER
    const { data: apiCategoryData } = useApiConfigMasters(
        MASTER_TYPES.APICATEGORYMASTER
    )
    const categoryOptions = useMemo(() => {
        if (!apiCategoryData || apiCategoryData.length === 0) return []
        const validOptions = apiCategoryData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: String(option.keywordvalue || option.code || ''),
            label: String(option.keyworddisplay || option.display || ''),
        }))
    }, [apiCategoryData])

    // Fetch API master data — re-fetches when appliedSearch changes
    const query = useQuery({
        queryKey: ['apiMaster', appliedSearch],
        queryFn: () =>
            appliedSearch
                ? fetchApiMaster(appliedSearch, 'SEARCH')
                : fetchApiMaster('', '@type'),
        enabled: isOpen,
    })

    const [rows, setRows] = useState<Record<string, string>[]>([])

    useEffect(() => {
        if (query.data && query.data.length > 0) {
            setRows(query.data.map(mapApiRowToTableRow))
        } else if (isOpen && !query.isLoading) {
            setRows([createEmptyRow()])
        }
    }, [query.data, isOpen, query.isLoading])

    const filteredRows = rows

    const columns: EditableColumn[] = [
        {
            key: 'apiCode',
            header: t('config.apiConfig.apiCode', 'API Code'),
            type: 'select',
            options: apiCodeOptions,
            placeholder: t(
                'config.apiConfig.apiCodePlaceholder',
                'Enter Api Code'
            ),
            minWidth: '25%',
            multiSelect: true,
            searchable: true,
        },
        {
            key: 'apiName',
            header: t('config.apiConfig.apiName', 'API Name'),
            type: 'input',
            placeholder: t(
                'config.apiConfig.apiNamePlaceholder',
                'Enter Api Name'
            ),
            minWidth: '35%',
        },
        {
            key: 'apiCategory',
            header: t('config.apiConfig.apiCategory', 'API Category'),
            type: 'select',
            options: categoryOptions,
            placeholder: t(
                'config.apiConfig.selectApiCategory',
                'Select Api Category'
            ),
            minWidth: '25%',
            multiSelect: true,
            searchable: true,
        },
    ]

    const handleFieldChange = useCallback(
        (id: string, field: string, value: string) => {
            setRows((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const handleAddRow = useCallback((): string => {
        const newRow = createEmptyRow()
        setRows((prev) => [...prev, newRow])
        return newRow.id
    }, [])

    const handleDeleteRow = useCallback((id: string) => {
        setRows((prev) =>
            prev.length <= 1 ? prev : prev.filter((row) => row.id !== id)
        )
    }, [])

    const handleDiscardRow = useCallback(
        (id: string) => {
            const original = query.data?.find((r) => String(r.id) === id)
            if (original) {
                setRows((prev) =>
                    prev.map((row) =>
                        row.id === id ? mapApiRowToTableRow(original) : row
                    )
                )
            } else {
                setRows((prev) => prev.filter((row) => row.id !== id))
            }
        },
        [query.data]
    )

    const handleSaveRow = useCallback(
        async (id: string) => {
            const row = rows.find((r) => r.id === id)
            if (!row) return

            try {
                // TODO: Wire to save API when endpoint is available
                toast.success(
                    t('config.apiConfig.codeSaved', 'Code saved successfully')
                )
                await queryClient.invalidateQueries({
                    queryKey: ['apiMaster'],
                })
            } catch {
                toast.error(
                    t('config.apiConfig.codeSaveFailed', 'Failed to save code')
                )
            }
        },
        [rows, t, queryClient]
    )

    const handleApplySearch = () => {
        setAppliedSearch(searchTerm)
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.apiConfig.manageCode', 'Manage Code')}
            size="full"
            className="w-screen md:w-[80vw]"
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                </div>
            }
        >
            {query.isLoading ? (
                <div className="flex items-center justify-center min-h-50">
                    <LoadingPlaceholder
                        size="md"
                        message={t(
                            'config.apiConfig.loadingCodes',
                            'Loading API codes...'
                        )}
                    />
                </div>
            ) : (
                <div className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Input
                                size="sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'config.apiConfig.searchApiCode',
                                    'Search for API Name , API Code...'
                                )}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleApplySearch()
                                }}
                                className="w-[400px] min-w-[400px]"
                            />
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleApplySearch}
                                className="w-20 min-w-20"
                            >
                                {t('common.apply', 'Apply')}
                            </Button>
                        </div>
                        <div>
                            <Button
                                variant="ghost"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={handleAddRow}
                                className="border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-slate-400 dark:text-slate-500 hover:text-primary-600 hover:bg-primary-50/50 dark:hover:text-primary-400 dark:hover:bg-primary-900/10"
                            >
                                {t('common.addNew', 'Add Item')}
                            </Button>
                        </div>
                    </div>
                    <EditableConfigTable
                        columns={columns}
                        rows={filteredRows}
                        onFieldChange={handleFieldChange}
                        onAddRow={handleAddRow}
                        onDeleteRow={handleDeleteRow}
                        onSaveRow={handleSaveRow}
                        onDiscardRow={handleDiscardRow}
                        stickyHeader
                        hideAddButton
                    />
                </div>
            )}
        </SlidePanel>
    )
}
