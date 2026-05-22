import React from 'react'
import { clsx } from 'clsx'
import { FileImage, FileType, FileScan } from 'lucide-react'
import type { QuoteDocuments, DocumentConfig } from './types'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import { toast } from '@/utils/toast'

/**
 * Validate that all required documents are uploaded
 * @returns Array of missing document labels (empty if all valid)
 */
export function validateRequiredDocuments(
    documents: QuoteDocuments | undefined,
    documentConfig: DocumentConfig[]
): string[] {
    const missingDocs: string[] = []

    documentConfig.forEach((config) => {
        if (config.required) {
            const docs = documents?.[config.key]
            if (!docs || docs.length === 0) {
                missingDocs.push(config.label)
            }
        }
    })

    return missingDocs
}

/**
 * Format file size in human-readable format
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Get appropriate icon for file type
 */
export const getFileTypeIcon = (
    type: string | undefined,
    className: string
): React.ReactElement => {
    if (type?.startsWith('image/')) {
        return React.createElement(FileImage, {
            className: clsx(
                className,
                'text-emerald-500 dark:text-emerald-400'
            ),
        })
    }
    if (type === 'application/pdf') {
        return React.createElement(FileType, {
            className: clsx(className, 'text-rose-500 dark:text-rose-400'),
        })
    }
    return React.createElement(FileScan, {
        className: clsx(className, 'text-slate-500 dark:text-slate-400'),
    })
}

/**
 * Download a document - handles both local and remote (S3) URLs
 * For S3 URLs that fail CORS, opens in new tab with save instructions
 *
 * @param document - The document to download
 * @param t - Translation function (optional, for toast messages)
 * @returns Promise that resolves when download is initiated
 */
export async function downloadDocument(
    document: UploadedDocument,
    t?: (key: string, fallback: string) => string
): Promise<void> {
    const downloadUrl = document.previewUrl
    if (!downloadUrl) return

    const translate = t || ((_key: string, fallback: string) => fallback)

    // Helper to trigger download via anchor
    const triggerDownload = (url: string, filename: string) => {
        const link = window.document.createElement('a')
        link.href = url
        link.download = filename
        link.style.display = 'none'
        window.document.body.appendChild(link)
        setTimeout(() => {
            link.click()
            window.document.body.removeChild(link)
        }, 0)
    }

    // For local blob URLs or data URLs, direct download works
    if (downloadUrl.startsWith('blob:') || downloadUrl.startsWith('data:')) {
        triggerDownload(downloadUrl, document.name)
        return
    }

    // For local files that haven't been uploaded to server
    if (document.file && document.file instanceof File) {
        const blobUrl = URL.createObjectURL(document.file)
        triggerDownload(blobUrl, document.name)
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
        return
    }

    // For remote URLs (S3, etc.), try fetch with CORS
    try {
        const response = await fetch(downloadUrl, {
            mode: 'cors',
            credentials: 'omit',
        })

        if (!response.ok) throw new Error('Download failed')

        const blob = await response.blob()
        const blobUrl = URL.createObjectURL(blob)

        triggerDownload(blobUrl, document.name)
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
        toast.success(
            translate('documents.downloadComplete', 'Download complete')
        )
    } catch {
        // CORS error - open in new tab and guide user to save manually
        window.open(downloadUrl, '_blank', 'noopener,noreferrer')
        toast.info(
            translate(
                'documents.saveFromTab',
                'Document opened in new tab. Press Ctrl+S (or Cmd+S on Mac) to save.'
            ),
            6000
        )
    }
}
