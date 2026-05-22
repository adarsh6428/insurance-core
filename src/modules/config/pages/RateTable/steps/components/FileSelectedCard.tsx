import { useState, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import {
    FileSpreadsheet,
    Loader2,
    CheckCircle2,
    RefreshCw,
    Replace,
} from 'lucide-react'

import type { FileSelectedCardProps } from '../../../../types/RateTable/UploadDataStep.types'

export default function FileSelectedCard({
    file,
    validationPhase,
    onReupload,
    onUploadAndValidate,
    onCheckStatus,
    formatFileSize,
}: FileSelectedCardProps) {
    const { t } = useTranslation()

    // Delay enabling the Validate button by 3s after entering 'validating' phase
    const [isValidateDelayed, setIsValidateDelayed] = useState(false)
    useEffect(() => {
        if (validationPhase === 'validating') {
            setIsValidateDelayed(true)
            const timer = setTimeout(() => setIsValidateDelayed(false), 3000)
            return () => clearTimeout(timer)
        }
        setIsValidateDelayed(false)
    }, [validationPhase])

    return (
        <Card className="rounded-lg p-4 border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900 animate-in zoom-in-95 duration-500">
            <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center text-primary-500 border border-primary-100/50 shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                    <div className="space-y-0">
                        <Badge
                            variant="primary"
                            className="bg-primary-500/10 text-primary-600 border-none mb-1 uppercase font-bold text-[8px] tracking-widest px-1.5 py-0"
                        >
                            {validationPhase === 'validating'
                                ? t(
                                      'config.rateTables.readyToValidate',
                                      'Ready to Validate'
                                  )
                                : t(
                                      'config.rateTables.fileSelected',
                                      'File Selected'
                                  )}
                        </Badge>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {file.name}
                        </h4>
                        <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-widest flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                            {formatFileSize(file.size)}
                            <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                            {validationPhase === 'validating'
                                ? t(
                                      'config.rateTables.fileUploadedValidate',
                                      'File uploaded — click Validate to check'
                                  )
                                : t(
                                      'config.rateTables.readyProcessing',
                                      'Ready for secure processing'
                                  )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 flex-wrap justify-center">
                    <Button
                        variant="outline"
                        onClick={onReupload}
                        disabled={
                            validationPhase === 'uploading' ||
                            validationPhase === 'checking'
                        }
                        icon={<Replace className="w-3.5 h-3.5" />}
                        className="h-9 px-4 rounded-lg text-sm font-semibold tracking-tight border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-900/20"
                    >
                        {t('common.replace', 'Replace')}
                    </Button>

                    {/* Phase: idle or uploading -> Upload & Process */}
                    {(validationPhase === 'idle' ||
                        validationPhase === 'uploading') && (
                        <Button
                            variant="primary"
                            onClick={onUploadAndValidate}
                            disabled={validationPhase === 'uploading'}
                            className="h-9 px-6 rounded-lg font-semibold text-sm tracking-tight"
                        >
                            {validationPhase === 'uploading' ? (
                                <span className="flex items-center gap-1.5">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {t('common.processing', 'Processing...')}
                                </span>
                            ) : (
                                t(
                                    'config.rateTables.uploadProcess',
                                    'Upload & Process'
                                )
                            )}
                        </Button>
                    )}

                    {/* Phase: validating or checking -> Validate */}
                    {(validationPhase === 'validating' ||
                        validationPhase === 'checking') && (
                        <Button
                            variant="primary"
                            onClick={onCheckStatus}
                            disabled={
                                validationPhase === 'checking' ||
                                isValidateDelayed
                            }
                            className="h-9 px-6 rounded-lg font-semibold text-sm tracking-tight"
                        >
                            {validationPhase === 'checking' ? (
                                <span className="flex items-center gap-1.5">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {t(
                                        'config.rateTables.validating',
                                        'Validating...'
                                    )}
                                </span>
                            ) : isValidateDelayed ? (
                                <span className="flex items-center gap-1.5">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {t(
                                        'config.rateTables.preparing',
                                        'Preparing...'
                                    )}
                                </span>
                            ) : (
                                <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4" />
                                    {t(
                                        'config.rateTables.validate',
                                        'Validate'
                                    )}
                                </span>
                            )}
                        </Button>
                    )}

                    {/* Phase: error -> Retry */}
                    {validationPhase === 'error' && (
                        <Button
                            variant="primary"
                            onClick={onUploadAndValidate}
                            className="h-9 px-6 rounded-lg font-semibold text-sm tracking-tight"
                        >
                            <span className="flex items-center gap-1.5">
                                <RefreshCw className="w-4 h-4" />
                                {t('common.retry', 'Retry')}
                            </span>
                        </Button>
                    )}
                </div>
            </div>
        </Card>
    )
}
