/**
 * useTemplateSelection Hook
 * Business logic for DCST — template selection page.
 * Fetches templates, manages selection, saves referredtemplate, navigates to DCTE.
 */

import { useState, useCallback } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchDocConfigTemplates,
    fetchDocPreview,
    saveDocConfigMap,
} from '../services/docConfigService'
import type { IDocConfigItem, IDocConfigTemplate } from '../types'

export function useTemplateSelection() {
    const { code, sectionId } = useParams<{
        code: string
        sectionId?: string
    }>()
    const location = useLocation()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    const state = location.state as {
        docItem?: IDocConfigItem
        sectiontype?: string
        sectionname?: string
        configdocmappingid?: string
    } | null
    const docItem = state?.docItem ?? null
    const configdocmappingcode = code ? atob(code) : ''
    const docName = docItem?.configdocname || configdocmappingcode
    const sectiontype = state?.sectiontype || sectionId || 'doctype'
    const isDocTypeLevel = sectiontype === 'doctype'

    const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(
        null
    )
    const [skipTemplate, setSkipTemplate] = useState(false)
    const [previewOpen, setPreviewOpen] = useState(false)
    const [previewTemplate, setPreviewTemplate] =
        useState<IDocConfigTemplate | null>(null)

    // ─── Fetch templates
    const { data: templates = [], isLoading } = useQuery({
        queryKey: [
            'docConfig',
            'templates',
            selectedConfig.companycode,
            docItem?.configdoctype,
            sectiontype,
        ],
        queryFn: () =>
            fetchDocConfigTemplates({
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
                configdoctype: docItem?.configdoctype || null,
                doccategory: null,
            }),
        enabled: !!docItem?.configdoctype,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Fetch preview for selected template
    const previewQuery = useQuery({
        queryKey: [
            'docConfig',
            'templatePreview',
            previewTemplate?.configdocmappingcode,
        ],
        queryFn: () =>
            fetchDocPreview({
                configdocmappingcode:
                    previewTemplate?.configdocmappingcode || '',
                configdocvariantid: previewTemplate?.configdocvariantid || null,
                regcode: null,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: previewOpen && !!previewTemplate?.configdocmappingcode,
        staleTime: 60 * 1000,
    })

    // ─── Save mutation (updates referredtemplate on the doc config map)
    const saveMutation = useMutation({
        mutationFn: async (template: IDocConfigTemplate | null) => {
            if (!isDocTypeLevel || !template) return
            await saveDocConfigMap({
                configdocmappingcode,
                doccateg: 'CUSTOM',
                lob: docItem?.lob || null,
                sublob: docItem?.sublob || null,
                productid: docItem?.productid || null,
                riderid: docItem?.riderid || null,
                transactioncode: docItem?.transactioncode || null,
                configdoctype: docItem?.configdoctype || '',
                referredtemplate: template.configdocmappingcode || null,
                referredconfigdocvariantid: template.configdocvariantid || null,
                addedupdatedby: user?.id || 'System',
                statuscode: docItem?.statuscode || 'INPR',
                configdocvariantid: null,
                variationtype:
                    (docItem?.variationtype as 'SINGLE' | 'MULTIPLE') ||
                    'SINGLE',
                companycode: selectedConfig.companycode || null,
            })
        },
        onError: (error: Error) => {
            showToast(
                t('config.docConfig.saveError', 'Failed to save: {{error}}', {
                    error: error.message,
                }),
                'error'
            )
        },
    })

    // ─── Handlers
    const handlePreview = useCallback((template: IDocConfigTemplate) => {
        setPreviewTemplate(template)
        setPreviewOpen(true)
    }, [])

    const handleSubmitAndNext = useCallback(async () => {
        const selectedTemplate = selectedTemplateId
            ? templates.find((tpl) => tpl.id === selectedTemplateId) || null
            : null

        // Save referredtemplate if at doc-type level and template selected
        if (isDocTypeLevel && selectedTemplate && !skipTemplate) {
            await saveMutation.mutateAsync(selectedTemplate)
        }

        // Navigate to template editor (DCTE) or detail page (DCSP)
        if (skipTemplate || !selectedTemplate) {
            // Skip → go to detail page
            navigate(`/config/doc-config/${code}`, { state: { docItem } })
        } else {
            // Template selected → go to template editor
            navigate(
                `/config/doc-config/${code}/editor/${selectedTemplate.id}`,
                {
                    state: { docItem, template: selectedTemplate },
                }
            )
        }
    }, [
        selectedTemplateId,
        templates,
        isDocTypeLevel,
        skipTemplate,
        saveMutation,
        navigate,
        code,
        docItem,
    ])

    const handleBack = useCallback(() => {
        navigate(`/config/doc-config/${code}`, { state: { docItem } })
    }, [navigate, code, docItem])

    return {
        configdocmappingcode,
        docName,
        sectiontype,
        isDocTypeLevel,
        templates,
        isLoading,
        selectedTemplateId,
        setSelectedTemplateId,
        skipTemplate,
        setSkipTemplate,
        previewOpen,
        setPreviewOpen,
        previewTemplate,
        previewQuery,
        handlePreview,
        handleSubmitAndNext,
        isSaving: saveMutation.isPending,
        handleBack,
    }
}
