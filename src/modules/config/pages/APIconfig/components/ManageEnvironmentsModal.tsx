/**
 * ManageEnvironmentsSidePanel - Side panel for managing API environments
 * Uses EditableConfigTable for column-driven inline editing
 */

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { LoadingPlaceholder } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore, getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'
import { EditableConfigTable } from './EditableConfigTable'
import {
    fetchApiServiceMaster,
    saveServiceMaster,
} from '../../../services/APIconfig/ApiConfigService'
import {
    useApiConfigMasters,
    MASTER_TYPES,
} from '../../../hooks/APIconfig/useApiConfig'
import type {
    EditableColumn,
    ApiConfigMasterValidOption,
    ApiServiceMasterRow,
    ManageEnvironmentsSidePanelProps,
} from '../../../types/apiConfig/apiConfig.types'

function createEmptyRow(): Record<string, string> {
    return {
        id: crypto.randomUUID(),
        serviceCode: '',
        name: '',
        environment: '',
        url: '',
        apiKey: '',
    }
}

function mapApiRowToTableRow(row: ApiServiceMasterRow): Record<string, string> {
    return {
        id: String(row.id || crypto.randomUUID()),
        serviceCode: String(row.servicecode || ''),
        name: String(row.servicename || ''),
        environment: String(row['apienvironment'] || ''),
        url: String(row['serviceurldomain'] || ''),
        apiKey: String(row['serviceapikey'] || ''),
    }
}

export function ManageEnvironmentsSidePanel({
    isOpen,
    onClose,
}: ManageEnvironmentsSidePanelProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const companyCode = selectedConfig?.companycode

    // Environment dropdown options from master API
    const { data: environmentData } = useApiConfigMasters(
        MASTER_TYPES.ENVIRONMENT
    )
    const environmentOptions = useMemo(() => {
        const allOption = { value: 'All', label: 'All' }
        if (!environmentData || environmentData.length === 0) return [allOption]
        const validOptions = environmentData[0]?.validoptions || []
        const apiOptions = validOptions.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(option.keywordvalue || option.code || ''),
                label: String(option.keyworddisplay || option.display || ''),
            })
        )
        return [allOption, ...apiOptions]
    }, [environmentData])

    // Fetch service master data
    const query = useQuery({
        queryKey: ['apiServiceMaster', companyCode],
        queryFn: () => fetchApiServiceMaster(companyCode),
        enabled: isOpen,
    })

    const [rows, setRows] = useState<Record<string, string>[]>(() => [
        createEmptyRow(),
    ])

    // Populate rows when API data arrives
    useEffect(() => {
        if (query.data && query.data.length > 0) {
            setRows(query.data.map(mapApiRowToTableRow))
        } else if (isOpen && !query.isLoading) {
            setRows([createEmptyRow()])
        }
    }, [query.data, isOpen, query.isLoading])

    // Save mutation with cache invalidation
    const saveMutation = useMutation({
        mutationFn: (row: Parameters<typeof saveServiceMaster>[0]) =>
            saveServiceMaster(row),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['apiServiceMaster', companyCode],
            })
            toast.success(
                t(
                    'config.apiConfig.serviceMasterSaved',
                    'Service master saved successfully'
                )
            )
        },
        onError: () => {
            toast.error(
                t(
                    'config.apiConfig.serviceMasterSaveFailed',
                    'Failed to save service master'
                )
            )
        },
    })

    const columns: EditableColumn[] = [
        {
            key: 'serviceCode',
            header: t('config.apiConfig.serviceCode', 'Service Code'),
            type: 'input',
            placeholder: t('config.apiConfig.serviceCodePlaceholder', 'Code'),
            minWidth: '12%',
        },
        {
            key: 'name',
            header: t('config.apiConfig.envName', 'Name'),
            type: 'input',
            placeholder: t('config.apiConfig.envNamePlaceholder', 'Name'),
            minWidth: '18%',
        },
        {
            key: 'environment',
            header: t('config.apiConfig.environment', 'Environment'),
            type: 'select',
            options: environmentOptions,
            placeholder: t(
                'config.apiConfig.selectEnvironment',
                'Choose Environment'
            ),
            multiSelect: true,
            minWidth: '15%',
        },
        {
            key: 'url',
            header: t('config.apiConfig.envUrl', 'URL'),
            type: 'input',
            placeholder: t('config.apiConfig.envUrlPlaceholder', 'Add URL'),
            minWidth: '22%',
        },
        {
            key: 'apiKey',
            header: t('config.apiConfig.apiKey', 'API Key'),
            type: 'input',
            placeholder: t(
                'config.apiConfig.apiKeyPlaceholder',
                'Enter API Key'
            ),
            minWidth: '18%',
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
                // New row with no original data — remove it
                setRows((prev) => prev.filter((row) => row.id !== id))
            }
        },
        [query.data]
    )

    const handleSaveRow = useCallback(
        async (id: string) => {
            const row = rows.find((r) => r.id === id)
            if (!row) return

            const user = getUser()
            const isExisting = query.data?.some((r) => String(r.id) === id)

            await saveMutation.mutateAsync({
                id: isExisting ? row.id : null,
                servicecode: row.serviceCode,
                servicename: row.name,
                apienvironment: row.environment,
                serviceurldomain: row.url,
                serviceapikey: row.apiKey || null,
                companycode: companyCode,
                addedby: user?.email || 'System',
            })
        },
        [rows, query.data, saveMutation, companyCode]
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.apiConfig.manageEnvironments',
                'Manage Environments'
            )}
            size="full"
            className="w-[100vw] md:w-[95vw]"
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                </div>
            }
        >
            {query.isLoading ? (
                <div className="flex items-center justify-center min-h-[200px]">
                    <LoadingPlaceholder
                        size="md"
                        message={t(
                            'config.apiConfig.loadingEnvironments',
                            'Loading environments...'
                        )}
                    />
                </div>
            ) : (
                <EditableConfigTable
                    columns={columns}
                    rows={rows}
                    onFieldChange={handleFieldChange}
                    onAddRow={handleAddRow}
                    onDeleteRow={handleDeleteRow}
                    onSaveRow={handleSaveRow}
                    onDiscardRow={handleDiscardRow}
                    stickyHeader
                />
            )}
        </SlidePanel>
    )
}
