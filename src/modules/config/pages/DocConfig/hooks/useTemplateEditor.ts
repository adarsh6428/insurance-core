/**
 * useTemplateEditor Hook
 * Business logic for DCTE — HTML template editor page.
 * Fetches section details, manages HTML content, CSS editor, save.
 */

import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchSectionDetails,
    updateSectionForm,
    fetchCssStyles,
    saveCssStyles,
    fetchDocPreview,
} from '../services/docConfigService'
import type { IDocConfigItem, IDocConfigTemplate } from '../types'

export function useTemplateEditor() {
    const { code, sectionId } = useParams<{ code: string; sectionId: string }>()
    const location = useLocation()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    const state = location.state as {
        docItem?: IDocConfigItem
        template?: IDocConfigTemplate
        configdocmappingid?: string
    } | null
    const docItem = state?.docItem ?? null
    const template = state?.template ?? null
    const configdocmappingcode = code ? atob(code) : ''
    const docName = docItem?.configdocname || configdocmappingcode
    const configdoctype = docItem?.configdoctype || ''
    const configdocmappingid = state?.configdocmappingid || sectionId || ''

    // ─── Local state
    const [htmlContent, setHtmlContent] = useState(template?.htmlcontains || '')
    const [cssEditorOpen, setCssEditorOpen] = useState(false)
    const [previewOpen, setPreviewOpen] = useState(false)

    // ─── Fetch section details (if editing existing section)
    const sectionQuery = useQuery({
        queryKey: ['docConfigSectionDetail', configdocmappingid],
        queryFn: () => fetchSectionDetails(configdocmappingid),
        enabled: !!configdocmappingid && configdocmappingid !== 'new',
        staleTime: 5 * 60 * 1000,
    })

    // Initialize HTML from section details when loaded
    if (sectionQuery.data?.htmlcontains && !htmlContent) {
        setHtmlContent(sectionQuery.data.htmlcontains)
    }

    // ─── CSS
    const cssQuery = useQuery({
        queryKey: ['docConfigCss', configdoctype, selectedConfig.companycode],
        queryFn: () =>
            fetchCssStyles({
                productid: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                lob: selectedConfig.lob || null,
                sublob: selectedConfig.sublob || null,
                transactioncode: selectedConfig.transactioncode || null,
                companycode: selectedConfig.companycode || null,
                configdoctype: configdoctype || null,
            }),
        enabled: !!configdoctype,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Preview
    const previewQuery = useQuery({
        queryKey: ['docConfigPreview', configdocmappingcode],
        queryFn: () =>
            fetchDocPreview({
                configdocmappingcode,
                configdocvariantid: null,
                regcode: null,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: previewOpen && !!configdocmappingcode,
        staleTime: 60 * 1000,
    })

    // ─── Save HTML mutation (UCMFE)
    const saveHtmlMutation = useMutation({
        mutationFn: async () => {
            await updateSectionForm({
                configdocmappingid,
                configdocmappingcode,
                sectioncode: sectionQuery.data?.sectioncode || null,
                sectiontype: sectionQuery.data?.sectiontype || null,
                sectionname: sectionQuery.data?.sectionname || null,
                sequenceno: sectionQuery.data?.sequenceno || null,
                htmlcontains: htmlContent,
                applicableproperties:
                    sectionQuery.data?.applicableproperties || null,
                sectionproperties: sectionQuery.data?.sectionproperties || null,
                sectionapplicability:
                    sectionQuery.data?.sectionapplicability || null,
                statuscode: sectionQuery.data?.statuscode || null,
                configdocvariantid: null,
                assignedpages: null,
                addedupdatedby: user?.id || 'System',
            })
        },
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.templateSaved',
                    'Template saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: ['docConfigSections', configdocmappingcode],
            })
            // Navigate back to detail page (matches UCMFE callback → moduleFormClose DCTE)
            navigate(`/config/doc-config/${code}`, { state: { docItem } })
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.templateSaveError',
                    'Failed to save: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    // ─── Save CSS mutation
    const saveCssMutation = useMutation({
        mutationFn: saveCssStyles,
        onSuccess: () => {
            showToast(
                t('config.docConfig.cssSaved', 'CSS saved successfully'),
                'success'
            )
            queryClient.invalidateQueries({ queryKey: ['docConfigCss'] })
            setCssEditorOpen(false)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.cssSaveError',
                    'Failed to save CSS: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    const handleSaveHtml = useCallback(() => {
        saveHtmlMutation.mutate()
    }, [saveHtmlMutation])

    const handleSaveCss = useCallback(
        async (css: string) => {
            await saveCssMutation.mutateAsync({
                id: cssQuery.data?.id ?? null,
                lob: selectedConfig.lob || null,
                sublob: selectedConfig.sublob || null,
                productid: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                companycode: selectedConfig.companycode || null,
                configdoctype: configdoctype || null,
                css,
                transactioncode: selectedConfig.transactioncode || null,
                addedupdatedby: user?.id || 'System',
            })
        },
        [cssQuery.data, selectedConfig, configdoctype, user, saveCssMutation]
    )

    const handleBack = useCallback(() => {
        navigate(`/config/doc-config/${code}`, { state: { docItem } })
    }, [navigate, code, docItem])

    return {
        configdocmappingcode,
        docName,
        configdoctype,
        configdocmappingid,
        sectionQuery,
        htmlContent,
        setHtmlContent,
        cssQuery,
        cssEditorOpen,
        setCssEditorOpen,
        previewOpen,
        setPreviewOpen,
        previewQuery,
        handleSaveHtml,
        isSavingHtml: saveHtmlMutation.isPending,
        handleSaveCss,
        isSavingCss: saveCssMutation.isPending,
        handleBack,
    }
}
