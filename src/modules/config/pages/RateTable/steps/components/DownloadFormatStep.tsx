import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import {
    Download,
    FileSpreadsheet,
    Sparkles,
    ArrowRight,
    Loader2,
} from 'lucide-react'

import type { DownloadFormatStepProps } from '../../../../types/RateTable/UploadDataStep.types'

export default function DownloadFormatStep({
    ratetablename,
    onDownload,
    isDownloading,
    onContinueToUpload,
}: DownloadFormatStepProps) {
    const { t } = useTranslation()

    return (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-10 duration-700">
            {/* Download Premium Card */}
            <Card
                variant="default"
                padding="none"
                className="overflow-hidden border-slate-200/60 dark:border-slate-800/60 shadow-md bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl"
            >
                <div className="relative p-5">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-[60px] -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-[50px] translate-y-1/2 -translate-x-1/2" />

                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1">
                            <div className="w-10 h-10 rounded-lg bg-slate-50 dark:bg-slate-800/60 shadow-inner flex items-center justify-center text-slate-600 dark:text-slate-400 border border-slate-100 dark:border-slate-800">
                                <FileSpreadsheet className="w-5 h-5" />
                            </div>
                            <div className="space-y-0.5">
                                <Badge
                                    variant="primary"
                                    size="xs"
                                    className="uppercase font-bold tracking-widest px-1.5 py-0 bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400 border-none text-[8px]"
                                >
                                    {t(
                                        'config.rateTables.excelFormat',
                                        'Excel Format'
                                    )}
                                </Badge>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">
                                    Rate Table{' '}
                                    <span className="text-primary-600">
                                        {ratetablename ||
                                            t('common.template', 'Template')}
                                    </span>
                                </h3>
                            </div>
                        </div>

                        <Button
                            variant="primary"
                            onClick={onDownload}
                            disabled={isDownloading}
                            className="h-9 w-full sm:w-auto px-6 group relative overflow-hidden rounded-lg shadow-xs transition-all active:scale-[0.98]"
                        >
                            <div className="relative z-10 flex items-center justify-center gap-2">
                                {isDownloading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Download className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                                )}
                                <span className="text-sm font-semibold tracking-tight">
                                    {t(
                                        'config.rateTables.downloadTemplate',
                                        'Download Template'
                                    )}
                                </span>
                            </div>
                        </Button>
                    </div>
                </div>
            </Card>

            {/* Transition Action Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 shadow-xs backdrop-blur-xs">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 text-primary-500 flex items-center justify-center shadow-xs border border-slate-100 dark:border-slate-700">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                        <h5 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-tight">
                            {t(
                                'config.rateTables.configReady',
                                'Configuration Ready'
                            )}
                        </h5>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-tight">
                            {t(
                                'config.rateTables.proceedUpload',
                                'Proceed to the upload step to finalize your data'
                            )}
                        </p>
                    </div>
                </div>
                <Button
                    variant="primary"
                    onClick={onContinueToUpload}
                    iconPosition="right"
                    icon={
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    }
                    className="h-9 w-full sm:w-auto px-6 rounded-lg text-sm font-semibold tracking-tight group shrink-0"
                >
                    {t(
                        'config.rateTables.continueUpload',
                        'Continue to Upload'
                    )}
                </Button>
            </div>
        </div>
    )
}
