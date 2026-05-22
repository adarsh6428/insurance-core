/**
 * Shared Bulk Upload Flow Panel
 * Renders the upload → validate → check status → results → save flow UI.
 * Used by ListValuesTab, DependenciesTab, and DependencyListValuesTab.
 */

import React from 'react'
import {
    Save,
    Download,
    Upload,
    Loader2,
    FileText,
    RefreshCw,
    CheckCircle,
    XCircle,
    AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import type { BulkUploadFlowPanelProps } from '../../../types'

export const BulkUploadFlowPanel: React.FC<BulkUploadFlowPanelProps> = ({
    flow,
}) => {
    const { t } = useTranslation()

    if (flow.uploadFlowState === 'idle') return null

    return (
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
            {flow.uploadFlowState === 'file_selected' ? (
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <FileText className="w-4 h-4 text-primary-500" />
                        <span className="font-medium">
                            {flow.selectedFile?.name}
                        </span>
                    </div>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={flow.handleValidateFile}
                    >
                        {t('config.addInput.validateFile', 'Validate File')}
                    </Button>
                </div>
            ) : null}

            {flow.uploadFlowState === 'validating' ? (
                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                    <span>
                        {t('config.addInput.validating', 'Validating file...')}
                    </span>
                </div>
            ) : null}

            {flow.uploadFlowState === 'checking_status' ? (
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <RefreshCw className="w-4 h-4 text-amber-500" />
                        <span>
                            {t(
                                'config.addInput.awaitingStatus',
                                'Validation submitted. Check status when ready.'
                            )}
                        </span>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        icon={
                            flow.isCheckingStatus ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RefreshCw className="w-4 h-4" />
                            )
                        }
                        onClick={flow.handleCheckStatus}
                        disabled={flow.isCheckingStatus}
                    >
                        {t('config.addInput.checkStatus', 'Check Status')}
                    </Button>
                </div>
            ) : null}

            {flow.uploadFlowState === 'complete' && flow.uploadResult ? (
                <>
                    {flow.uploadResult.totalRecords === 0 ? (
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{flow.uploadResult.status}</span>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Upload className="w-4 h-4" />}
                                onClick={flow.handleReupload}
                            >
                                {t('config.addInput.reupload', 'Reupload')}
                            </Button>
                        </div>
                    ) : null}
                    {flow.uploadResult.totalRecords > 0 ? (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-center">
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                                        {t('config.addInput.status', 'Status')}
                                    </div>
                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                        {flow.uploadResult.status}
                                    </div>
                                </div>
                                <div className="rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-center">
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                                        {t(
                                            'config.addInput.totalRecords',
                                            'Total'
                                        )}
                                    </div>
                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                        {flow.uploadResult.totalRecords}
                                    </div>
                                    {flow.uploadResult.totalRecords > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                flow.handleDownloadRecords(
                                                    'all'
                                                )
                                            }
                                            disabled={flow.isDownloadingRecords}
                                            className="mt-1.5 inline-flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
                                        >
                                            <Download className="w-3 h-3" />
                                            {t(
                                                'config.addInput.download',
                                                'Download'
                                            )}
                                        </button>
                                    ) : null}
                                </div>
                                <div className="rounded-md bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 p-3 text-center">
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                                        {t(
                                            'config.addInput.successRecords',
                                            'Success'
                                        )}
                                    </div>
                                    <div className="flex items-center justify-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle className="w-3.5 h-3.5" />
                                        {flow.uploadResult.successRecords}
                                    </div>
                                    {flow.uploadResult.successRecords > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                flow.handleDownloadRecords(
                                                    'success'
                                                )
                                            }
                                            disabled={flow.isDownloadingRecords}
                                            className="mt-1.5 inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline disabled:opacity-50"
                                        >
                                            <Download className="w-3 h-3" />
                                            {t(
                                                'config.addInput.download',
                                                'Download'
                                            )}
                                        </button>
                                    ) : null}
                                </div>
                                <div className="rounded-md bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 p-3 text-center">
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                                        {t(
                                            'config.addInput.failedRecords',
                                            'Failed'
                                        )}
                                    </div>
                                    <div className="flex items-center justify-center gap-1 text-sm font-semibold text-rose-600 dark:text-rose-400">
                                        <XCircle className="w-3.5 h-3.5" />
                                        {flow.uploadResult.failedRecords}
                                    </div>
                                    {flow.uploadResult.failedRecords > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                flow.handleDownloadRecords(
                                                    'failed'
                                                )
                                            }
                                            disabled={flow.isDownloadingRecords}
                                            className="mt-1.5 inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-50"
                                        >
                                            <Download className="w-3 h-3" />
                                            {t(
                                                'config.addInput.download',
                                                'Download'
                                            )}
                                        </button>
                                    ) : null}
                                </div>
                            </div>
                            {flow.uploadResult.failedRecords > 0 ? (
                                <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>
                                        {t(
                                            'config.addInput.failedRecordsRemark',
                                            'Some records have failed. Please download the failed records, fix the errors, and reupload the file to proceed.'
                                        )}
                                    </span>
                                </div>
                            ) : null}
                            <div className="flex items-center gap-2 pt-1">
                                {flow.uploadResult.failedRecords === 0 ? (
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        icon={
                                            flow.isSaving ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Save className="w-4 h-4" />
                                            )
                                        }
                                        onClick={flow.handleSaveRecords}
                                        disabled={flow.isSaving}
                                    >
                                        {flow.isSaving
                                            ? t('common.saving', 'Saving...')
                                            : t(
                                                  'config.addInput.saveRecords',
                                                  'Save Records'
                                              )}
                                    </Button>
                                ) : null}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Upload className="w-4 h-4" />}
                                    onClick={flow.handleReupload}
                                    disabled={flow.isSaving}
                                >
                                    {t('config.addInput.reupload', 'Reupload')}
                                </Button>
                            </div>
                        </>
                    ) : null}
                </>
            ) : null}

            {flow.uploadFlowState === 'error' ? (
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
                        <AlertCircle className="w-4 h-4" />
                        <span>{flow.uploadError}</span>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={flow.handleReupload}
                    >
                        {t('config.addInput.tryAgain', 'Try Again')}
                    </Button>
                </div>
            ) : null}
        </div>
    )
}
