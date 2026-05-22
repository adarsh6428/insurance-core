import { clsx } from 'clsx'
import {
    KeyRound,
    List,
    GitBranch,
    Link2,
    Database,
    Download,
    Upload,
    Loader2,
    AlertCircle,
    Layers,
} from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { Radio } from '@/components/ui/form-inputs/Radio'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import { BulkUploadFlowPanel } from '../../../components/AddNewInputDrawer/components/BulkUploadFlowPanel'
import type {
    CategoryMeta,
    BulkOperationsModalInnerProps,
    UseBulkUploadFlowReturn,
} from '../../../types'

// ============================================================================
// Constants
// ============================================================================

const CATEGORIES: CategoryMeta[] = [
    {
        key: 'keywords',
        labelKey: 'config.bulkOps.keywords',
        defaultLabel: 'Keywords',
        icon: <KeyRound className="w-4 h-4" />,
    },
    {
        key: 'listValues',
        labelKey: 'config.bulkOps.listValues',
        defaultLabel: 'Keyword List Values',
        icon: <List className="w-4 h-4" />,
    },
    {
        key: 'dependencies',
        labelKey: 'config.bulkOps.dependencies',
        defaultLabel: 'Keyword Dependencies',
        icon: <GitBranch className="w-4 h-4" />,
    },
    {
        key: 'depListValues',
        labelKey: 'config.bulkOps.depListValues',
        defaultLabel: 'Dependency List Values',
        icon: <Link2 className="w-4 h-4" />,
    },
    {
        key: 'dataSource',
        labelKey: 'config.bulkOps.dataSource',
        defaultLabel: 'Data Source',
        icon: <Database className="w-4 h-4" />,
    },
]

// ============================================================================
// Category Row
// ============================================================================

interface CategoryRowProps {
    title: string
    icon: React.ReactNode
    flow: UseBulkUploadFlowReturn
    onDownloadTemplate: () => void
    isDownloading: boolean
    isLast: boolean
    /** Content rendered inside the flow area, before the upload flow panel */
    flowHeaderContent?: React.ReactNode
}

const CategoryRow: React.FC<CategoryRowProps> = ({
    title,
    icon,
    flow,
    onDownloadTemplate,
    isDownloading,
    isLast,
    flowHeaderContent,
}) => {
    const { t } = useTranslation()
    const hasFlowContent = flow.uploadFlowState !== 'idle'

    return (
        <div
            className={clsx(
                'py-4',
                !isLast && 'border-b border-slate-200 dark:border-slate-700'
            )}
        >
            {/* Main row: name left, actions right */}
            <div className="flex items-center justify-between gap-3">
                {/* Left: icon + name + status */}
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center shrink-0">
                        <span className="text-slate-500 dark:text-slate-400">
                            {icon}
                        </span>
                    </div>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                        {title}
                    </span>
                </div>

                {/* Right: action buttons */}
                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={
                            isDownloading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Download className="w-4 h-4" />
                            )
                        }
                        onClick={onDownloadTemplate}
                        disabled={isDownloading}
                    >
                        {t(
                            'config.bulkOps.downloadTemplate',
                            'Download Template'
                        )}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Upload className="w-4 h-4" />}
                        onClick={flow.handleUpload}
                    >
                        {t('config.bulkOps.uploadFile', 'Upload File')}
                    </Button>
                    <input
                        ref={flow.fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={flow.handleFileSelected}
                        className="hidden"
                    />
                </div>
            </div>

            {/* Upload flow panel (expands below when file is selected) */}
            {hasFlowContent ? (
                <div className="mt-3 ml-11 space-y-3">
                    {flowHeaderContent}
                    <BulkUploadFlowPanel flow={flow} />
                </div>
            ) : null}
        </div>
    )
}

// ============================================================================
// Keyword Upload Mode Selector (shown after file is selected)
// ============================================================================

const KeywordUploadModeSelector: React.FC<{
    mode: 'append' | 'overwrite'
    onChange: (mode: 'append' | 'overwrite') => void
}> = ({ mode, onChange }) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('config.bulkOps.uploadMode', 'Upload Mode')}:
            </span>
            <Radio
                name="keywordUploadMode"
                label={t('config.bulkOps.append', 'Append')}
                checked={mode === 'append'}
                onChange={() => onChange('append')}
                className="[&_input]:w-3.5 [&_input]:h-3.5 [&_span]:text-xs"
            />
            <Radio
                name="keywordUploadMode"
                label={t('config.bulkOps.overwrite', 'Overwrite')}
                checked={mode === 'overwrite'}
                onChange={() => onChange('overwrite')}
                className="[&_input]:w-3.5 [&_input]:h-3.5 [&_span]:text-xs"
            />
            {mode === 'overwrite' ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {t(
                        'config.bulkOps.overwriteWarning',
                        'Will replace all existing keywords'
                    )}
                </span>
            ) : null}
        </div>
    )
}

// ============================================================================
// Drawer Component
// ============================================================================

export const BulkOperationsDrawer: React.FC<BulkOperationsModalInnerProps> = ({
    isOpen,
    onClose,
    modal,
    isLobFlow = false,
}) => {
    const { t } = useTranslation()

    const visibleCategories = isLobFlow
        ? CATEGORIES.filter((cat) => cat.key === 'keywords')
        : CATEGORIES

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.bulkOps.title', 'Bulk Operations')}
            subtitle={t(
                'config.bulkOps.subtitle',
                'Download templates and upload data files'
            )}
            headerIcon={<Layers className="w-5 h-5" />}
            size="wide"
            position="right"
            ariaLabel="Bulk Operations Drawer"
        >
            <div className="px-5 py-2">
                {visibleCategories.map((cat, idx) => (
                    <CategoryRow
                        key={cat.key}
                        title={t(cat.labelKey, cat.defaultLabel)}
                        icon={cat.icon}
                        flow={modal.flows[cat.key]}
                        onDownloadTemplate={() =>
                            modal.handleDownloadTemplate(cat.key)
                        }
                        isDownloading={modal.isDownloading[cat.key]}
                        isLast={idx === visibleCategories.length - 1}
                        flowHeaderContent={
                            cat.key === 'keywords' ? (
                                <KeywordUploadModeSelector
                                    mode={modal.keywordUploadMode}
                                    onChange={modal.setKeywordUploadMode}
                                />
                            ) : undefined
                        }
                    />
                ))}
            </div>
        </SlidePanel>
    )
}
