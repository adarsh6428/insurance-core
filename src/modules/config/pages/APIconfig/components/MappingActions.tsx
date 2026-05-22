/**
 * MappingActions - Toolbar (Add / Upload / Download / Save)
 */

import { Plus, Save, Download, Upload } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui'

export function MappingActions({
    showUpload,
    isSaving,
    onAdd,
    onSave,
    onDownload,
    onUpload,
}: {
    showUpload: boolean
    isSaving?: boolean
    onAdd: () => void
    onSave: () => void
    onDownload: () => void
    onUpload?: () => void
}) {
    const { t } = useTranslation()
    return (
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <Button
                variant="ghost"
                size="sm"
                icon={<Plus className="w-4 h-4" />}
                className="text-primary-600 dark:text-primary-400 font-semibold text-xs"
                onClick={onAdd}
            >
                {t('config.apiConfig.mapping.addRow', 'Add Row')}
            </Button>
            {showUpload ? (
                <Button
                    variant="outline"
                    size="sm"
                    icon={<Upload className="w-3.5 h-3.5" />}
                    className="rounded-lg font-semibold text-xs"
                    onClick={onUpload}
                >
                    {t('config.apiConfig.mapping.upload', 'Upload')}
                </Button>
            ) : null}
            <Button
                variant="outline"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                className="rounded-lg font-semibold text-xs"
                onClick={onDownload}
            >
                {t('config.apiConfig.mapping.download', 'Download')}
            </Button>
            <Button
                variant="primary"
                size="sm"
                icon={<Save className="w-3.5 h-3.5" />}
                className="rounded-lg font-semibold text-xs"
                onClick={onSave}
                loading={isSaving}
            >
                {t('config.apiConfig.mapping.save', 'Save')}
            </Button>
        </div>
    )
}
