import React, { memo, useRef } from 'react'
import { Loader2, Plus, Search, Upload, Download, Save } from 'lucide-react'
import { Button } from '../Button'
import { Input } from '../form-inputs/Input'
import { TooltipIconButton } from '../Tooltip'
import type { TableToolbarProps } from './types/TableToolbar.types'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// TableToolbar
// ============================================================================

/**
 * Toolbar rendered above the table.
 * Renders nothing (returns null) if none of the features are enabled.
 */
function TableToolbarComponent({
    config,
    searchValue,
    onSearchChange,
    searchPlaceholder,
    onUpload,
    uploadAccept,
    onDownload,
    isDirty,
    onSave,
    toolbarExtra,
    onAddRow,
}: TableToolbarProps) {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const hasAnyFeature =
        config.enableSearch ||
        config.enableUpload ||
        config.enableDownload ||
        config.enableSave ||
        toolbarExtra ||
        config.enableAddRow

    if (!hasAnyFeature) return null

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file && onUpload) onUpload(file)
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    return (
        <div className="flex items-center gap-3 mb-3 flex-wrap">
            {/* Search input */}
            {config.enableSearch ? (
                <Input
                    type="text"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={
                        searchPlaceholder || t('common.search', 'Search...')
                    }
                    leftIcon={<Search />}
                    size="sm"
                    wrapperClassName="flex-1 min-w-[200px] max-w-sm"
                />
            ) : null}

            <div className="flex items-center gap-1 ml-auto">
                {config.enableAddRow ? (
                    <TooltipIconButton
                        tooltip={t('common.addRow', 'Add Row')}
                        icon={<Plus className="w-4 h-4" />}
                        onClick={onAddRow}
                    />
                ) : null}

                {toolbarExtra}

                {config.enableUpload ? (
                    <>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept={uploadAccept || '.csv,.xlsx,.xls'}
                            onChange={handleFileChange}
                            className="hidden"
                        />
                        <TooltipIconButton
                            tooltip={t('common.upload', 'Upload')}
                            icon={<Upload className="w-4 h-4" />}
                            onClick={() => fileInputRef.current?.click()}
                        />
                    </>
                ) : null}

                {config.enableDownload ? (
                    <TooltipIconButton
                        tooltip={t('common.download', 'Download')}
                        icon={<Download className="w-4 h-4" />}
                        onClick={onDownload}
                    />
                ) : null}

                {config.enableSave && onSave ? (
                    config.saveButtonLabel ? (
                        <Button
                            variant="outline"
                            size="xs"
                            onClick={onSave}
                            disabled={!isDirty}
                            icon={<Save className="w-3.5 h-3.5" />}
                            className="text-xs uppercase font-bold tracking-wide h-7"
                        >
                            {config.saveButtonLabel}
                        </Button>
                    ) : (
                        <TooltipIconButton
                            tooltip={t('common.save', 'Save')}
                            icon={<Save className="w-4 h-4" />}
                            onClick={onSave}
                            disabled={!isDirty}
                        />
                    )
                ) : null}
            </div>
        </div>
    )
}

export const TableToolbar = memo(TableToolbarComponent)
