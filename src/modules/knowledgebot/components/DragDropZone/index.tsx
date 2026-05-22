/**
 * DragDropZone - Premium drag and drop file upload area
 * Matches DocumentUploadField UI patterns from quote module
 * Features: Gradients, animations, file type badges, accessible
 */
import React, { useState, useRef, useCallback, useId } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Upload, X, AlertCircle, FileType, Loader2, Plus } from 'lucide-react'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import { formatFileSize } from '../../utils/formatting'

interface DragDropZoneProps {
    onFilesSelected: (files: File[]) => void
    accept?: string[]
    maxFiles?: number
    maxSizeBytes?: number
    disabled?: boolean
    className?: string
    children?: React.ReactNode
    /** Number of files already selected (for "Add more" state) */
    existingFileCount?: number
}

interface FileError {
    file: File
    error: string
}

export const DragDropZone: React.FC<DragDropZoneProps> = ({
    onFilesSelected,
    accept = [],
    maxFiles = 10,
    maxSizeBytes = 50 * 1024 * 1024, // 50MB default
    disabled = false,
    className = '',
    children,
    existingFileCount = 0,
}) => {
    const { t } = useTranslation()
    const [isDragging, setIsDragging] = useState(false)
    const [errors, setErrors] = useState<FileError[]>([])
    const [isProcessing, setIsProcessing] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const dropZoneId = useId()
    const dragCounter = useRef(0)

    const hasExistingFiles = existingFileCount > 0

    // Format accepted types for display
    const formattedAcceptTypes = accept
        .map((type) => type.replace('.', '').toUpperCase())
        .join(', ')

    // Validate file
    const validateFile = useCallback(
        (file: File): string | null => {
            // Check file type
            if (accept.length > 0) {
                const extension = `.${file.name.split('.').pop()?.toLowerCase()}`
                const mimeType = file.type
                const isValidType = accept.some(
                    (type) =>
                        type.toLowerCase() === extension ||
                        type.toLowerCase() === mimeType ||
                        (type.includes('*') &&
                            mimeType.startsWith(type.replace('*', '')))
                )
                if (!isValidType) {
                    return t(
                        'documents.invalidFileType',
                        'File type not accepted: {{type}}',
                        { type: extension }
                    )
                }
            }

            // Check file size
            if (file.size > maxSizeBytes) {
                return t(
                    'documents.fileTooLarge',
                    'File too large: {{size}} (max: {{max}})',
                    {
                        size: formatFileSize(file.size),
                        max: formatFileSize(maxSizeBytes),
                    }
                )
            }

            return null
        },
        [accept, maxSizeBytes, t]
    )

    // Process files
    const processFiles = useCallback(
        (fileList: FileList | File[]) => {
            setIsProcessing(true)
            const files = Array.from(fileList)
            const validFiles: File[] = []
            const newErrors: FileError[] = []

            // Check max files
            const remainingSlots = maxFiles - existingFileCount
            if (files.length > remainingSlots) {
                newErrors.push({
                    file: files[0],
                    error: t(
                        'documents.tooManyFiles',
                        'Too many files. You can add {{count}} more.',
                        { count: remainingSlots }
                    ),
                })
                setErrors(newErrors)
                setIsProcessing(false)
                return
            }

            // Validate each file
            files.forEach((file) => {
                const error = validateFile(file)
                if (error) {
                    newErrors.push({ file, error })
                } else {
                    validFiles.push(file)
                }
            })

            setErrors(newErrors)

            if (validFiles.length > 0) {
                onFilesSelected(validFiles)
            }
            setIsProcessing(false)
        },
        [maxFiles, existingFileCount, validateFile, onFilesSelected, t]
    )

    // Handle drag events
    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        dragCounter.current++
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            setIsDragging(true)
        }
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        dragCounter.current--
        if (dragCounter.current === 0) {
            setIsDragging(false)
        }
    }, [])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
    }, [])

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)
            dragCounter.current = 0

            if (disabled) return

            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                processFiles(e.dataTransfer.files)
                e.dataTransfer.clearData()
            }
        },
        [disabled, processFiles]
    )

    // Handle click to select
    const handleClick = useCallback(() => {
        if (!disabled && inputRef.current) {
            inputRef.current.click()
        }
    }, [disabled])

    // Handle input change
    const handleInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.target.files && e.target.files.length > 0) {
                processFiles(e.target.files)
                // Reset input
                e.target.value = ''
            }
        },
        [processFiles]
    )

    // Handle keyboard
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleClick()
            }
        },
        [handleClick]
    )

    // Clear errors
    const clearErrors = useCallback(() => {
        setErrors([])
    }, [])

    return (
        <div className={className}>
            {/* Drop Zone */}
            <label
                id={dropZoneId}
                onKeyDown={handleKeyDown}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                tabIndex={disabled ? -1 : 0}
                role="button"
                aria-label={t(
                    'documents.uploadArea',
                    'File upload area. Click or drag files to upload.'
                )}
                aria-disabled={disabled}
                className={clsx(
                    'relative flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-all duration-300',
                    isDragging
                        ? clsx(
                              'border-primary-400 dark:border-primary-500',
                              'bg-linear-to-br from-primary-50 via-primary-100/50 to-primary-50',
                              'dark:from-slate-700 dark:via-slate-750 dark:to-slate-800',
                              'scale-[1.02] shadow-lg shadow-primary-500/10'
                          )
                        : clsx(
                              'border-slate-300 dark:border-slate-600',
                              'bg-linear-to-br from-white to-slate-50/50',
                              'dark:from-slate-800 dark:to-slate-700',
                              'hover:border-primary-300 dark:hover:border-primary-600',
                              'hover:from-primary-50/30 hover:to-white',
                              'dark:hover:from-slate-700 dark:hover:to-slate-800'
                          ),
                    disabled && 'opacity-50 cursor-not-allowed',
                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2'
                )}
            >
                {/* Animated Background Pattern */}
                <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                    <div
                        className={clsx(
                            'absolute inset-0 opacity-0 transition-opacity duration-300 text-blue-500/10 dark:text-blue-400/20',
                            isDragging && 'opacity-100'
                        )}
                        style={{
                            backgroundImage: `radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)`,
                            backgroundSize: '24px 24px',
                        }}
                    />
                </div>

                {/* Hidden input */}
                <input
                    ref={inputRef}
                    type="file"
                    multiple={maxFiles > 1}
                    accept={accept.join(',')}
                    onChange={handleInputChange}
                    disabled={disabled}
                    className="sr-only"
                    aria-describedby={`${dropZoneId}-desc`}
                />

                {/* Content */}
                {children || (
                    <>
                        {/* Upload Icon */}
                        <div
                            className={clsx(
                                'relative mb-4 rounded-full p-4 transition-all duration-300',
                                isProcessing
                                    ? 'bg-primary-100 dark:bg-slate-700'
                                    : isDragging
                                      ? clsx(
                                            'bg-linear-to-br from-primary-100 to-primary-200',
                                            'dark:from-slate-700 dark:to-slate-600',
                                            'animate-pulse'
                                        )
                                      : clsx(
                                            'bg-slate-100 dark:bg-slate-700',
                                            'group-hover:bg-primary-100 dark:group-hover:bg-slate-600'
                                        )
                            )}
                        >
                            {isProcessing ? (
                                <Loader2 className="h-8 w-8 text-primary-600 dark:text-primary-400 animate-spin" />
                            ) : isDragging ? (
                                <Upload className="h-8 w-8 text-primary-600 dark:text-primary-400 animate-bounce" />
                            ) : hasExistingFiles ? (
                                <Plus className="h-8 w-8 text-slate-500 dark:text-slate-400" />
                            ) : (
                                <Upload className="h-8 w-8 text-slate-500 dark:text-slate-400" />
                            )}
                        </div>

                        {/* Upload Text */}
                        <div className="relative text-sm text-slate-600 dark:text-slate-400">
                            {isProcessing ? (
                                <span className="font-medium text-primary-600 dark:text-primary-400">
                                    {t(
                                        'documents.processing',
                                        'Processing files...'
                                    )}
                                </span>
                            ) : isDragging ? (
                                <span className="font-semibold text-primary-600 dark:text-primary-400">
                                    {t('documents.dropHere', 'Drop files here')}
                                </span>
                            ) : (
                                <>
                                    <span className="font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300">
                                        {hasExistingFiles
                                            ? t(
                                                  'documents.addMore',
                                                  'Add more files'
                                              )
                                            : t(
                                                  'documents.clickToUpload',
                                                  'Click to upload'
                                              )}
                                    </span>
                                    <span className="text-slate-500 dark:text-slate-400">
                                        {' '}
                                        {t(
                                            'documents.orDragDrop',
                                            'or drag and drop'
                                        )}
                                    </span>
                                </>
                            )}
                        </div>

                        {/* File Restrictions Badges */}
                        <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2">
                            {accept.length > 0 && (
                                <span
                                    className={clsx(
                                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium',
                                        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                    )}
                                >
                                    <FileType className="w-3 h-3" />
                                    {formattedAcceptTypes}
                                </span>
                            )}
                            <span
                                className={clsx(
                                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium',
                                    'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                )}
                            >
                                {t('documents.maxSize', 'Max')}{' '}
                                {formatFileSize(maxSizeBytes)}
                            </span>
                            <span
                                className={clsx(
                                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium',
                                    'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                )}
                            >
                                {t('documents.upTo', 'Up to')} {maxFiles}{' '}
                                {t('documents.files', 'files')}
                            </span>
                        </div>
                    </>
                )}

                {/* Drag overlay */}
                {isDragging && (
                    <div className="absolute inset-0 bg-primary-500/10 rounded-xl pointer-events-none" />
                )}
            </label>

            {/* Errors */}
            {errors.length > 0 && (
                <div className="mt-3 space-y-2" role="alert" aria-live="polite">
                    {errors.map((error, index) => (
                        <div
                            key={index}
                            className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl text-sm"
                        >
                            <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                            <span className="text-rose-700 dark:text-rose-300 flex-1">
                                <span className="font-medium">
                                    {error.file.name}:
                                </span>{' '}
                                {error.error}
                            </span>
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={clearErrors}
                                aria-label={t(
                                    'common.dismiss',
                                    'Dismiss error'
                                )}
                                icon={<X />}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default DragDropZone
