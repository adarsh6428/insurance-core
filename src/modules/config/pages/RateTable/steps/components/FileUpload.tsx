import { useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Input } from '@/components/ui/form-inputs/Input'
import { Upload } from 'lucide-react'
import { clsx } from 'clsx'

import type { FileUploadZoneProps } from '../../../../types/RateTable/UploadDataStep.types'

export default function FileUpload({
    isDragging,
    onDragOver,
    onDragLeave,
    onDrop,
    onFileChange,
}: FileUploadZoneProps) {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)

    return (
        <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={clsx(
                'relative group cursor-pointer rounded-xl border-2 border-dashed p-8 transition-all duration-300',
                'flex flex-col items-center justify-center text-center overflow-hidden',
                isDragging
                    ? 'bg-primary-50/5 border-primary-500 scale-[0.99]'
                    : 'bg-white dark:bg-slate-900/30 border-slate-300 dark:border-slate-700 hover:border-primary-400/60 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 shadow-xs hover:shadow-md'
            )}
        >
            <div
                className={clsx(
                    'absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.08),transparent_70%)] transition-opacity duration-700',
                    isDragging
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                )}
            />

            <div className="relative z-10 w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-2.5 transition-all duration-500 border border-slate-100 dark:border-slate-800">
                <Upload
                    className={clsx(
                        'w-4 h-4 text-primary-500 transition-all',
                        isDragging
                            ? 'animate-bounce'
                            : 'group-hover:animate-pulse'
                    )}
                />
            </div>

            <div className="relative z-10 space-y-1 max-w-sm">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-tight">
                    {t('config.rateTables.uploadFile', 'Upload File')}
                </h3>
                <p className="text-[9px] text-slate-500 dark:text-slate-400 font-medium leading-normal px-4">
                    {isDragging
                        ? t(
                              'config.rateTables.releaseToUpload',
                              'RELEASE TO UPLOAD'
                          )
                        : t(
                              'config.rateTables.dragDropInfo',
                              'Drag and drop your data file here for automated structural validation'
                          )}
                </p>
            </div>

            <div className="relative z-10 mt-4 flex items-center justify-center gap-2">
                {['.csv', '.xlsx', '.xls'].map((ext) => (
                    <div
                        key={ext}
                        className="px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-[8px] font-bold text-slate-400 uppercase tracking-widest"
                    >
                        {ext}
                    </div>
                ))}
            </div>
            {/* file upload */}
            <Input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={onFileChange}
                accept=".csv,.xlsx,.xls"
            />
        </div>
    )
}
