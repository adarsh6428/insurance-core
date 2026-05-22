import { useState } from 'react'
import { CheckCircle, Eye, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { useTranslation } from '@/context/LanguageContext'

import FileUpload from '../../../RateTable/steps/components/FileUpload'
import FileSelectedCard from '../../../RateTable/steps/components/FileSelectedCard'

import type { useCreateMedicalGrid } from '../../../../hooks/STPRules/useCreateMedicalGrid'
import { MedicalGridPreviewPanel } from './MedicalGridPreviewPanel'

export function UploadDataStep({
    panel,
}: {
    panel: ReturnType<typeof useCreateMedicalGrid>
}) {
    const { t } = useTranslation()
    const [isPreviewOpen, setIsPreviewOpen] = useState(false)

    const gridCode = panel.form.getValues('gridCode') || ''

    return (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-10 duration-700 pb-6">
            {/* Upload Zone — no file selected */}
            {!panel.selectedFile &&
            panel.uploadPhase !== 'stats' &&
            panel.uploadPhase !== 'saved' ? (
                <FileUpload
                    isDragging={panel.isDragging}
                    onDragOver={panel.handleDragOver}
                    onDragLeave={panel.handleDragLeave}
                    onDrop={panel.handleDrop}
                    onFileChange={panel.handleFileChange}
                />
            ) : null}

            {/* File Selected Card — idle/uploading/validating/checking/error */}
            {panel.selectedFile &&
            panel.uploadPhase !== 'stats' &&
            panel.uploadPhase !== 'saved' ? (
                <FileSelectedCard
                    file={panel.selectedFile}
                    validationPhase={panel.uploadPhase}
                    onReupload={panel.handleReupload}
                    onUploadAndValidate={panel.handleUploadAndValidate}
                    onCheckStatus={panel.handleCheckStatus}
                    formatFileSize={panel.formatFileSize}
                />
            ) : null}

            {/* Stats — after validation, show save button */}
            {panel.uploadPhase === 'stats' ? (
                <Card className="p-6 rounded-xl text-center">
                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {t(
                            'config.stp.medicalGrid.validationComplete',
                            'Validation complete'
                        )}
                    </p>
                    <div className="flex items-center justify-center gap-3 mt-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={panel.handleReupload}
                            icon={<RefreshCw className="w-4 h-4" />}
                        >
                            {t('config.rateTables.reupload', 'Re-upload')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={panel.handleSaveFile}
                            loading={panel.isSavingFile}
                            disabled={panel.isSavingFile}
                        >
                            {t('config.rateTables.saveData', 'Save Data')}
                        </Button>
                    </div>
                </Card>
            ) : null}

            {/* Saved — show Load Preview + Upload More */}
            {panel?.uploadPhase === 'saved' ? (
                <Card className="p-6 rounded-xl text-center border-emerald-200 dark:border-emerald-800/60">
                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {t(
                            'config.stp.medicalGrid.dataSaved',
                            'Medical grid data saved successfully!'
                        )}
                    </p>
                    <div className="flex items-center justify-center gap-3 mt-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={panel.handleReupload}
                            icon={<RefreshCw className="w-4 h-4" />}
                        >
                            {t(
                                'config.rateTables.uploadMore',
                                'Upload More Data'
                            )}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setIsPreviewOpen(true)}
                            icon={<Eye className="w-4 h-4" />}
                        >
                            {t(
                                'config.stp.medicalGrid.loadPreview',
                                'Load Preview'
                            )}
                        </Button>
                    </div>
                </Card>
            ) : null}

            {/* Preview Panel */}
            <MedicalGridPreviewPanel
                isOpen={isPreviewOpen}
                onClose={() => setIsPreviewOpen(false)}
                medicalgriduid={panel.savedGridUid}
                gridCode={gridCode}
            />
        </div>
    )
}
