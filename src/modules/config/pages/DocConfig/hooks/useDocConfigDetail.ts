/**
 * useDocConfigDetail Hook
 * Fetches sections (STANDARD/HEADER/FOOTER), properties, CSS for a doc config.
 * Manages section CRUD, CSS editor, and preview state.
 */

import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchDocConfigList,
    fetchDocConfigSections,
    fetchDocConfigProperties,
    fetchCssStyles,
    saveCssStyles,
    saveSectionForm,
    saveDocConfigMap,
    fetchDocPreview,
} from '../services/docConfigService'
import type { IDocConfigItem, DocConfigDetailTab, SectionType } from '../types'

export function useDocConfigDetail() {
    const { code } = useParams<{ code: string }>()
    const location = useLocation()
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    const locationState = location.state as {
        docItem?: IDocConfigItem
        configdocvariantid?: string | null
    } | null
    const stateDocItem = locationState?.docItem
    const configdocvariantid = locationState?.configdocvariantid ?? null

    const configdocmappingcode = code ? atob(code) : ''

    // ─── Fallback fetch when location.state is missing (e.g. page refresh)
    const { data: fetchedDocItem } = useQuery({
        queryKey: ['docConfigMapDetail', configdocmappingcode],
        queryFn: async () => {
            const list = await fetchDocConfigList({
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
                doccategory: null,
            })
            return (
                list.find(
                    (item) => item.configdocmappingcode === configdocmappingcode
                ) || null
            )
        },
        enabled: !!configdocmappingcode && !stateDocItem,
        staleTime: 5 * 60 * 1000,
    })

    const docItem = stateDocItem || fetchedDocItem || null
    const docName = docItem?.configdocname || configdocmappingcode
    const configdoctype = docItem?.configdoctype || ''

    const [activeTab, setActiveTab] = useState<DocConfigDetailTab>('sections')

    // ─── Add Section sidebar state
    const [addSidebarOpen, setAddSidebarOpen] = useState(false)
    const [addSectionType, setAddSectionType] =
        useState<SectionType>('STANDARD')
    const [editSectionCode, setEditSectionCode] = useState<string | null>(null)

    // ─── Add Header/Footer modal state
    const [headerFooterModalOpen, setHeaderFooterModalOpen] = useState(false)
    const [headerFooterType, setHeaderFooterType] =
        useState<SectionType>('HEADER')

    // ─── CSS editor state
    const [cssEditorOpen, setCssEditorOpen] = useState(false)

    // ─── Preview state
    const [previewOpen, setPreviewOpen] = useState(false)

    // ─── Sections (STANDARD)
    const sectionsQuery = useQuery({
        queryKey: [
            'docConfigSections',
            configdocmappingcode,
            'STANDARD',
            configdocvariantid,
        ],
        queryFn: () =>
            fetchDocConfigSections({
                configdocmappingcode,
                sectiontype: 'STANDARD',
                configdocvariantid,
            }),
        enabled: !!configdocmappingcode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Headers
    const headersQuery = useQuery({
        queryKey: [
            'docConfigSections',
            configdocmappingcode,
            'HEADER',
            configdocvariantid,
        ],
        queryFn: () =>
            fetchDocConfigSections({
                configdocmappingcode,
                sectiontype: 'HEADER',
                configdocvariantid,
            }),
        enabled: !!configdocmappingcode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Footers
    const footersQuery = useQuery({
        queryKey: [
            'docConfigSections',
            configdocmappingcode,
            'FOOTER',
            configdocvariantid,
        ],
        queryFn: () =>
            fetchDocConfigSections({
                configdocmappingcode,
                sectiontype: 'FOOTER',
                configdocvariantid,
            }),
        enabled: !!configdocmappingcode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Properties
    const propertiesQuery = useQuery({
        queryKey: [
            'docConfigProperties',
            configdocmappingcode,
            selectedConfig.companycode,
            configdocvariantid,
        ],
        queryFn: () =>
            fetchDocConfigProperties({
                configdocmappingcode,
                configdocvariantid,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: !!configdocmappingcode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── CSS Styles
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
        queryKey: [
            'docConfigPreview',
            configdocmappingcode,
            configdocvariantid,
        ],
        queryFn: () =>
            fetchDocPreview({
                configdocmappingcode,
                configdocvariantid,
                regcode: null,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: !!configdocmappingcode && previewOpen,
        staleTime: 60 * 1000,
    })

    // ─── Save Section mutation
    const saveSectionMutation = useMutation({
        mutationFn: saveSectionForm,
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.sectionSaved',
                    'Section saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: ['docConfigSections', configdocmappingcode],
            })
            setAddSidebarOpen(false)
            setHeaderFooterModalOpen(false)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.sectionSaveError',
                    'Failed to save section: {{error}}',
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
                t('config.docConfig.cssSaved', 'CSS styles saved successfully'),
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

    // ─── Save Properties mutation (SUCDM — saves docproperties JSON)
    const savePropertiesMutation = useMutation({
        mutationFn: async (
            properties: {
                code: string
                type: string
                apiresponsevalue: string
                lastedited: string
            }[]
        ) => {
            const docproperties = JSON.stringify(properties)
            await saveDocConfigMap({
                configdocmappingcode,
                doccateg: 'CUSTOM',
                lob: null,
                sublob: null,
                productid: null,
                riderid: null,
                transactioncode: null,
                configdoctype: configdoctype || '',
                referredtemplate: null,
                referredconfigdocvariantid: null,
                addedupdatedby: user?.id || 'System',
                statuscode: docItem?.statuscode || 'INPR',
                configdocvariantid,
                variationtype:
                    (docItem?.variationtype as 'SINGLE' | 'MULTIPLE') ||
                    'SINGLE',
                companycode: selectedConfig.companycode || null,
                docproperties,
            })
        },
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.propertiesSaved',
                    'Properties saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: ['docConfigProperties', configdocmappingcode],
            })
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.propertiesSaveError',
                    'Failed to save properties: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    // ─── Handlers
    const handleAddSection = useCallback(() => {
        if (activeTab === 'headers' || activeTab === 'footers') {
            setHeaderFooterType(activeTab === 'headers' ? 'HEADER' : 'FOOTER')
            setHeaderFooterModalOpen(true)
            return
        }
        setAddSectionType('STANDARD')
        setEditSectionCode(null)
        setAddSidebarOpen(true)
    }, [activeTab])

    const handleEditSection = useCallback(
        (section: Record<string, unknown>) => {
            const sectioncode = (section.sectioncode as string) || null
            const stype =
                (section.sectiontype as string)?.toUpperCase() || 'STANDARD'
            setAddSectionType(stype as SectionType)
            setEditSectionCode(sectioncode)
            setAddSidebarOpen(true)
        },
        []
    )

    const handleSaveSection = useCallback(
        async (data: { sectionname: string; sectiontype: string }) => {
            await saveSectionMutation.mutateAsync({
                configdocmappingcode,
                sectiontype: data.sectiontype,
                sectionname: data.sectionname,
                configdocvariantid,
                addedupdatedby: user?.id || 'System',
                sectionvariations: [],
            })
        },
        [configdocmappingcode, user, saveSectionMutation]
    )

    const handleSaveHeaderFooter = useCallback(
        async (data: { sectionname: string }) => {
            await saveSectionMutation.mutateAsync({
                configdocmappingcode,
                sectiontype: headerFooterType,
                sectionname: data.sectionname,
                configdocvariantid: null,
                addedupdatedby: user?.id || 'System',
            })
        },
        [configdocmappingcode, headerFooterType, user, saveSectionMutation]
    )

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

    const handleSaveProperties = useCallback(
        async (
            properties: {
                code: string
                type: string
                apiresponsevalue: string
                lastedited: string
            }[]
        ) => {
            await savePropertiesMutation.mutateAsync(properties)
        },
        [savePropertiesMutation]
    )

    const handleRefresh = useCallback(() => {
        queryClient.invalidateQueries({
            queryKey: ['docConfigSections', configdocmappingcode],
        })
        queryClient.invalidateQueries({
            queryKey: ['docConfigProperties', configdocmappingcode],
        })
    }, [queryClient, configdocmappingcode])

    return {
        configdocmappingcode,
        docName,
        docItem,
        configdoctype,
        activeTab,
        setActiveTab,

        // Queries
        sectionsQuery,
        headersQuery,
        footersQuery,
        propertiesQuery,
        cssQuery,
        previewQuery,

        // Add Section
        addSidebarOpen,
        setAddSidebarOpen,
        addSectionType,
        editSectionCode,
        handleAddSection,
        handleEditSection,
        handleSaveSection,
        isSavingSection: saveSectionMutation.isPending,

        // Add Header/Footer Modal
        headerFooterModalOpen,
        setHeaderFooterModalOpen,
        headerFooterType,
        handleSaveHeaderFooter,

        // CSS Editor
        cssEditorOpen,
        setCssEditorOpen,
        handleSaveCss,
        isSavingCss: saveCssMutation.isPending,

        // Preview
        previewOpen,
        setPreviewOpen,

        // Properties save
        handleSaveProperties,
        isSavingProperties: savePropertiesMutation.isPending,

        // Refresh
        handleRefresh,
    }
}
