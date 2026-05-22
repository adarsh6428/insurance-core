/**
 * SectionDetailPanel
 * Slide panel that shows section HTML content with CSS applied.
 * Fetches CSS styles + section details from two APIs.
 */

import { useQuery } from '@tanstack/react-query'
import { Layers } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import {
    fetchCssStyles,
    fetchSectionDetails,
} from '../services/docConfigService'
import type { ISectionDetailPanelProps } from '../types'

export function SectionDetailPanel({
    isOpen,
    onClose,
    section,
    configdoctype,
}: ISectionDetailPanelProps) {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()

    const configdocmappingid = section
        ? String(section['configdocmappingid'] ?? section['id'] ?? '')
        : ''
    const sectionName = section
        ? String(section['sectionname'] ?? section['sectioncode'] ?? '')
        : ''

    // Fetch CSS styles
    const { data: cssData, isLoading: isCssLoading } = useQuery({
        queryKey: ['docConfig', 'css', configdoctype],
        queryFn: () =>
            fetchCssStyles({
                configdoctype,
                productid: selectedConfig?.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig?.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                lob: selectedConfig?.lob || null,
                sublob: selectedConfig?.sublob || null,
                transactioncode: selectedConfig?.transactioncode || null,
                companycode: selectedConfig?.companycode || null,
            }),
        enabled: isOpen && !!configdoctype,
        staleTime: 5 * 60 * 1000,
    })

    // Fetch section details
    const { data: sectionDetail, isLoading: isSectionLoading } = useQuery({
        queryKey: ['docConfig', 'sectionDetail', configdocmappingid],
        queryFn: () => fetchSectionDetails(configdocmappingid),
        enabled: isOpen && !!configdocmappingid,
        staleTime: 5 * 60 * 1000,
    })

    const isLoading = isCssLoading || isSectionLoading
    const htmlContent = sectionDetail?.htmlcontains || ''
    const cssContent = cssData?.css || ''

    // Combine CSS + HTML for iframe preview
    const previewHtml = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8" />
            ${cssContent}
        </head>
        <body>
            ${htmlContent}
        </body>
        </html>
    `

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                sectionName ||
                t('config.docConfig.sectionDetail', 'Section Detail')
            }
            headerIcon={<Layers className="w-5 h-5" />}
            size="wide"
            position="right"
            closeOnBackdropClick
            contentClassName="p-0"
        >
            {isLoading ? (
                <div className="p-6">
                    <SectionLoader />
                </div>
            ) : htmlContent ? (
                <iframe
                    srcDoc={previewHtml}
                    title={sectionName}
                    className="w-full h-full border-0"
                    style={{ minHeight: '100%' }}
                    sandbox="allow-same-origin"
                />
            ) : (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                    <Layers className="w-10 h-10 mb-2 opacity-40" />
                    <p className="text-sm">
                        {t(
                            'config.docConfig.noHtmlContent',
                            'No HTML content for this section'
                        )}
                    </p>
                </div>
            )}
        </SlidePanel>
    )
}
