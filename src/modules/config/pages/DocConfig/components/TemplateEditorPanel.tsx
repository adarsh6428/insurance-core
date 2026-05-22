/**
 * TemplateEditorPanel
 * Slide panel with TinyMCE WYSIWYG editor for editing section HTML content.
 */

import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, Loader2, Code2 } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

// TinyMCE bundled imports (self-hosted, no CDN/API key)
import 'tinymce/tinymce'
import 'tinymce/themes/silver'
import 'tinymce/icons/default'
import 'tinymce/models/dom'
import 'tinymce/skins/ui/oxide/skin.min.css'
import 'tinymce/plugins/advlist'
import 'tinymce/plugins/autolink'
import 'tinymce/plugins/lists'
import 'tinymce/plugins/link'
import 'tinymce/plugins/image'
import 'tinymce/plugins/charmap'
import 'tinymce/plugins/preview'
import 'tinymce/plugins/anchor'
import 'tinymce/plugins/searchreplace'
import 'tinymce/plugins/visualblocks'
import 'tinymce/plugins/code'
import 'tinymce/plugins/fullscreen'
import 'tinymce/plugins/insertdatetime'
import 'tinymce/plugins/media'
import 'tinymce/plugins/table'
import 'tinymce/plugins/help'
import 'tinymce/plugins/wordcount'
import { Editor } from '@tinymce/tinymce-react'

import {
    fetchSectionDetails,
    updateSectionForm,
    fetchCssStyles,
} from '../services/docConfigService'
import type { ITemplateEditorPanelProps } from '../types'

export function TemplateEditorPanel({
    isOpen,
    onClose,
    section,
    configdocmappingcode,
    configdoctype,
    onSaveSuccess,
}: ITemplateEditorPanelProps) {
    const { t } = useTranslation()
    const { selectedConfig, user } = useAuthStore()
    const queryClient = useQueryClient()
    const editorRef = useRef<unknown>(null)

    const configdocmappingid = section
        ? String(section['configdocmappingid'] ?? section['id'] ?? '')
        : ''
    const sectionName = section
        ? String(section['sectionname'] ?? section['sectioncode'] ?? '')
        : ''

    const [htmlContent, setHtmlContent] = useState('')

    // Fetch section details
    const { data: sectionDetail, isLoading: isSectionLoading } = useQuery({
        queryKey: ['docConfig', 'sectionDetail', configdocmappingid],
        queryFn: () => fetchSectionDetails(configdocmappingid),
        enabled: isOpen && !!configdocmappingid,
        staleTime: 5 * 60 * 1000,
    })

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

    // Set HTML content when section details load
    useEffect(() => {
        if (isOpen && sectionDetail?.htmlcontains) {
            setHtmlContent(sectionDetail.htmlcontains)
        } else if (!isOpen) {
            setHtmlContent('')
        }
    }, [isOpen, sectionDetail])

    // Save mutation
    const saveMutation = useMutation({
        mutationFn: async () => {
            await updateSectionForm({
                configdocmappingid,
                configdocmappingcode,
                sectioncode: sectionDetail?.sectioncode || null,
                sectiontype: sectionDetail?.sectiontype || null,
                sectionname: sectionDetail?.sectionname || null,
                sequenceno: sectionDetail?.sequenceno || null,
                htmlcontains: htmlContent,
                applicableproperties:
                    sectionDetail?.applicableproperties || null,
                sectionproperties: sectionDetail?.sectionproperties || null,
                sectionapplicability:
                    sectionDetail?.sectionapplicability || null,
                statuscode: sectionDetail?.statuscode || null,
                configdocvariantid: null,
                assignedpages: null,
                addedupdatedby: user?.id || 'System',
            })
        },
        onSuccess: () => {
            toast.success(
                t(
                    'config.docConfig.templateSaved',
                    'Template saved successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['docConfigSections', configdocmappingcode],
            })
            onSaveSuccess?.()
            onClose()
        },
        onError: () => {
            toast.error(
                t(
                    'config.docConfig.templateSaveError',
                    'Failed to save template'
                )
            )
        },
    })

    const isLoading = isSectionLoading || isCssLoading
    const cssContent = cssData?.css || ''

    const footer = (
        <div className="flex items-center justify-end gap-3">
            <Button
                variant="outline"
                onClick={onClose}
                disabled={saveMutation.isPending}
            >
                {t('common.cancel', 'Cancel')}
            </Button>
            <Button
                variant="primary"
                onClick={() => saveMutation.mutate()}
                loading={saveMutation.isPending}
                disabled={saveMutation.isPending}
            >
                {saveMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                    <Save className="w-4 h-4 mr-1.5" />
                )}
                {t('config.docConfig.saveTemplate', 'Save & Close')}
            </Button>
        </div>
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                sectionName || t('config.docConfig.editSection', 'Edit Section')
            }
            headerIcon={<Code2 className="w-5 h-5" />}
            size="wide"
            position="right"
            closeOnBackdropClick={!saveMutation.isPending}
            footer={footer}
            contentClassName="p-0"
        >
            {isLoading ? (
                <div className="p-6">
                    <SectionLoader />
                </div>
            ) : (
                <div className="p-4">
                    <Editor
                        onInit={(_evt, editor) => {
                            editorRef.current = editor
                        }}
                        value={htmlContent}
                        onEditorChange={(content) => setHtmlContent(content)}
                        init={{
                            height: 500,
                            menubar: true,
                            plugins: [
                                'advlist',
                                'autolink',
                                'lists',
                                'link',
                                'image',
                                'charmap',
                                'preview',
                                'anchor',
                                'searchreplace',
                                'visualblocks',
                                'code',
                                'fullscreen',
                                'insertdatetime',
                                'media',
                                'table',
                                'help',
                                'wordcount',
                            ],
                            toolbar:
                                'undo redo | blocks | ' +
                                'bold italic underline | alignleft aligncenter ' +
                                'alignright alignjustify | bullist numlist outdent indent | ' +
                                'table | link image | code | removeformat | help',
                            content_style:
                                cssContent ||
                                'body { font-family: Times New Roman, serif; font-size: 14px; }',
                            branding: false,
                            promotion: false,
                            license_key: 'gpl',
                            skin: false as unknown as string,
                            content_css: false as unknown as string,
                        }}
                    />
                </div>
            )}
        </SlidePanel>
    )
}
