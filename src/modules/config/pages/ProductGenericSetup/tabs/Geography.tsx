import { useState, useMemo, useEffect } from 'react'
import { Plus, Minus, Download, Upload, Save } from 'lucide-react'

import { RadioButton } from '@/components/ui/RadioButton'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { Button } from '@/components/ui/Button'
import { DraggableTable, type IDraggableColumn } from '@/components/ui'
import { IGeography } from '@/modules/config/types/ProductGenericSetup/geography.types'
import { ITabProps } from '@/modules/config/types/ProductGenericSetup/types'
import { useTranslation } from '@/context/LanguageContext'
import {
    useGeographyData,
    useStateMasterData,
    useCityMasterData,
    useDownloadGeographyTemplate,
} from '@/modules/config/hooks/useGeographyData'
import { GeographyUploadModal } from './GeographyUploadModal'

export const GeographyTab: React.FC<ITabProps> = ({ onSave }) => {
    const [dataType, setDataType] = useState<'master' | 'custom'>('master')
    const { t } = useTranslation()
    const {
        geographyData,
        setGeographyData,
        loading,
        loadGeographyData,
        saveGeographyData,
        updateGeographyItem,
        addGeographyItem,
        removeGeographyItem,
    } = useGeographyData()

    const { downloadTemplate, isDownloading } = useDownloadGeographyTemplate()

    // Fetch master data for dropdowns
    const { data: stateOptions = [], isLoading: isLoadingStates } =
        useStateMasterData()
    const { data: cityOptions = [], isLoading: isLoadingCities } =
        useCityMasterData()
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)

    useEffect(() => {
        loadGeographyData()
    }, [loadGeographyData])

    const handleSaveSnapshot = async () => {
        const success = await saveGeographyData()
        if (success) {
            onSave(geographyData)
        }
    }

    const handleDownload = async () => {
        await downloadTemplate()
    }

    const geographyColumns = useMemo<IDraggableColumn<IGeography>[]>(
        () => [
            {
                key: 'applicable',
                header: t('config.products.geography.applicable', 'Applicable'),
                render: (item) => (
                    <Switch
                        checked={item?.isActive}
                        onChange={(checked) => {
                            if (item?.id) {
                                updateGeographyItem(item.id, {
                                    isActive: checked,
                                })
                            } else {
                                setGeographyData((prevData: IGeography[]) =>
                                    prevData?.map((mapItem: IGeography) =>
                                        mapItem === item
                                            ? { ...mapItem, isActive: checked }
                                            : mapItem
                                    )
                                )
                            }
                        }}
                        size="sm"
                    />
                ),
            },
            {
                key: 'geography',
                header: t('config.products.geography.geography', 'Geography'),
                render: (item) => (
                    <Input
                        value={item?.name}
                        onChange={(e) => {
                            if (item?.id) {
                                updateGeographyItem(item.id, {
                                    name: e.target.value,
                                })
                            } else {
                                setGeographyData((prevData: IGeography[]) =>
                                    prevData?.map((mapItem: IGeography) =>
                                        mapItem === item
                                            ? {
                                                  ...mapItem,
                                                  name: e.target.value,
                                              }
                                            : mapItem
                                    )
                                )
                            }
                        }}
                        placeholder="ZONE"
                        size="sm"
                        wrapperClassName="mb-0"
                    />
                ),
            },
            {
                key: 'stateId',
                header: t('config.products.geography.stateId', 'State ID'),
                render: (item) => (
                    <Select
                        value={item?.code}
                        onChange={(value) => {
                            if (item?.id) {
                                updateGeographyItem(item.id, {
                                    code: String(value),
                                })
                            } else {
                                setGeographyData((prevData: IGeography[]) =>
                                    prevData?.map((mapItem: IGeography) =>
                                        mapItem === item
                                            ? {
                                                  ...mapItem,
                                                  code: String(value),
                                              }
                                            : mapItem
                                    )
                                )
                            }
                        }}
                        placeholder="STATE ID"
                        size="sm"
                        options={stateOptions}
                        disabled={isLoadingStates}
                    />
                ),
            },
            {
                key: 'stateCityId',
                header: t(
                    'config.products.geography.stateCityId',
                    'State City ID'
                ),
                render: (item) => (
                    <Select
                        value={item?.type}
                        onChange={(value) => {
                            if (item?.id) {
                                updateGeographyItem(item.id, {
                                    type: String(value),
                                })
                            } else {
                                setGeographyData((prevData: IGeography[]) =>
                                    prevData?.map((mapItem: IGeography) =>
                                        mapItem === item
                                            ? {
                                                  ...mapItem,
                                                  type: String(value),
                                              }
                                            : mapItem
                                    )
                                )
                            }
                        }}
                        placeholder="STATE CITY ID"
                        size="sm"
                        options={cityOptions}
                        disabled={isLoadingCities}
                    />
                ),
            },
            {
                key: 'pincode',
                header: t('config.products.geography.pincode', 'Pincode'),
                render: (item) => (
                    <Input
                        value={
                            item?.loadingFactor
                                ? item.loadingFactor.toString()
                                : ''
                        }
                        onChange={(e) => {
                            if (item?.id) {
                                updateGeographyItem(item.id, {
                                    loadingFactor:
                                        parseFloat(e.target.value) || 0,
                                })
                            } else {
                                setGeographyData((prevData: IGeography[]) =>
                                    prevData?.map((mapItem: IGeography) =>
                                        mapItem === item
                                            ? {
                                                  ...mapItem,
                                                  loadingFactor:
                                                      parseFloat(
                                                          e.target.value
                                                      ) || 0,
                                              }
                                            : mapItem
                                    )
                                )
                            }
                        }}
                        placeholder="110001"
                        size="sm"
                        wrapperClassName="mb-0"
                    />
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Plus className="w-3.5 h-3.5" />}
                            onClick={addGeographyItem}
                            title="Add entry"
                        />
                        {geographyData?.length > 1 && (
                            <Button
                                variant="ghost"
                                size="xs"
                                icon={<Minus className="w-3.5 h-3.5" />}
                                onClick={() => {
                                    if (item?.id) {
                                        removeGeographyItem(item.id)
                                    } else {
                                        setGeographyData(
                                            (prevData: IGeography[]) =>
                                                prevData?.filter(
                                                    (mapItem: IGeography) =>
                                                        mapItem !== item
                                                )
                                        )
                                    }
                                }}
                                title="Remove entry"
                                className="text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                            />
                        )}
                    </div>
                ),
            },
        ],
        [
            geographyData,
            updateGeographyItem,
            addGeographyItem,
            removeGeographyItem,
            setGeographyData,
            t,
            stateOptions,
            isLoadingStates,
            cityOptions,
            isLoadingCities,
        ]
    )

    const dataTypeOptions = [
        { value: 'master', label: 'Master Data' },
        { value: 'custom', label: 'Custom Data' },
    ]

    return (
        <div className="space-y-6">
            {/* Data Type Selection and Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Data Source:
                    </span>
                    <RadioButton
                        options={dataTypeOptions}
                        value={dataType}
                        onChange={(value) =>
                            setDataType(value as 'master' | 'custom')
                        }
                        size="sm"
                    />
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isDownloading}
                        icon={<Download className="w-4 h-4" />}
                        onClick={handleDownload}
                        className="w-full sm:w-auto justify-center px-4"
                    >
                        {isDownloading ? 'Downloading...' : 'Download Format'}
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Upload className="w-4 h-4" />}
                        onClick={() => setIsUploadModalOpen(true)}
                        className="w-full sm:w-auto justify-center px-2 sm:px-4 text-xs sm:text-sm"
                    >
                        Upload File
                    </Button>
                </div>
            </div>

            {/* Geography Table */}
            <DraggableTable<IGeography>
                columns={geographyColumns}
                data={geographyData?.filter((item) => !item?.isDeleted) || []}
                loading={loading || isLoadingStates || isLoadingCities}
                keyExtractor={(item) => item?.id || item?.code}
                mobileConfig={{
                    titleKey: 'name',
                    subtitleKey: 'code',
                }}
            />

            {/* Action Buttons */}
            <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                <Button
                    onClick={handleSaveSnapshot}
                    icon={<Save />}
                    disabled={loading}
                    loading={loading}
                    variant="primary"
                    className="w-full sm:w-auto"
                >
                    {t('common.saveChanges', 'Save Changes')}
                </Button>
            </div>

            <GeographyUploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
            />
        </div>
    )
}
