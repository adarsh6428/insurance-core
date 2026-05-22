import { useMemo, useRef } from 'react'
import { Download, Upload, CheckCircle } from 'lucide-react'

import { DraggableTable } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { type IDraggableColumn } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { useFamilyCombo } from '@/modules/config/hooks/ProductGenericSetup/useFamilyCombo'
import type {
    FamilyComboItem,
    FamilyComboTabProps,
} from '@/modules/config/types/ProductGenericSetup/types'

export const FamilyComboTab: React.FC<FamilyComboTabProps> = ({
    onCompleteSetup,
    insuredCategorySaveResponse,
}) => {
    const { t } = useTranslation()
    const {
        tableData,
        isLoading,
        isDownloading,
        isUploading,
        isCompletingSetup,
        toggleField,
        handleDownloadTemplate,
        handleUploadFile,
        handleCompleteSetup: completeSetup,
    } = useFamilyCombo(undefined, insuredCategorySaveResponse)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const columns = useMemo<IDraggableColumn<FamilyComboItem>[]>(
        () => [
            {
                key: 'applicable',
                header: t(
                    'config.products.familyCombo.applicable',
                    'Applicable'
                ),
                render: (item) => (
                    <Switch
                        checked={item.applicable || false}
                        onChange={() =>
                            toggleField(item.id || '', 'applicable')
                        }
                        size="sm"
                    />
                ),
            },
            {
                key: 'familyId',
                header: t('config.products.familyCombo.familyId', 'FAMILY ID'),
            },
        ],
        [t, toggleField]
    )

    // ============ UPLOAD EXCEL ============
    const handleUploadClick = () => {
        fileInputRef.current?.click()
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
        ]
        if (
            !validTypes.includes(file.type) &&
            !file.name.endsWith('.xlsx') &&
            !file.name.endsWith('.xls')
        ) {
            toast.error(
                t('common.invalidFileType', 'Please upload a valid Excel file')
            )
            return
        }

        await handleUploadFile(file)

        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    // ============ COMPLETE SETUP ============
    const handleCompleteSetup = async () => {
        const success = await completeSetup()
        if (success) {
            onCompleteSetup?.()
        }
    }

    return (
        <div className="space-y-2">
            {/* Download / Upload Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 pb-2">
                <Button
                    onClick={handleDownloadTemplate}
                    icon={<Download className="w-4 h-4" />}
                    variant="primary"
                    size="sm"
                    disabled={isDownloading}
                >
                    {isDownloading
                        ? t('common.downloading', 'Downloading...')
                        : t(
                              'config.products.familyCombo.downloadExcel',
                              'Download Excel'
                          )}
                </Button>
                <Button
                    onClick={handleUploadClick}
                    icon={<Upload className="w-4 h-4" />}
                    variant="outline"
                    size="sm"
                    disabled={isUploading}
                >
                    {isUploading
                        ? t('common.uploading', 'Uploading...')
                        : t(
                              'config.products.familyCombo.uploadExcel',
                              'Upload Excel'
                          )}
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".xlsx,.xls"
                    onChange={handleFileChange}
                />
            </div>

            {/* Table */}
            <DraggableTable<FamilyComboItem>
                columns={columns}
                data={tableData}
                keyExtractor={(item) => item.id || String(Math.random())}
                emptyMessage={t(
                    'config.products.familyCombo.emptyMessage',
                    'No family combos configured'
                )}
                mobileConfig={{
                    titleKey: 'familyId',
                    subtitleKey: 'applicable',
                }}
                loading={isLoading}
            />

            {/* Complete Setup Button */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <Button
                    onClick={handleCompleteSetup}
                    icon={<CheckCircle className="w-4 h-4" />}
                    variant="primary"
                    className="w-full sm:w-auto order-1 sm:order-2"
                    size="sm"
                    disabled={isCompletingSetup}
                >
                    {isCompletingSetup
                        ? t('common.saving', 'Saving...')
                        : t(
                              'config.products.familyCombo.completeSetup',
                              'Complete Setup'
                          )}
                </Button>
            </div>
        </div>
    )
}
