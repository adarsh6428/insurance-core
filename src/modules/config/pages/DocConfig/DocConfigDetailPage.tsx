/**
 * DocConfigDetailPage
 * Detail/configuration page for a single document config.
 * Shows 4 tabs: Sections, Headers, Footers, Document Properties.
 * Interactive: add/edit sections, CSS editor, preview, save properties.
 */

import { useMemo, useEffect, useState, useCallback } from 'react'
import {
    FileText,
    Layers,
    PanelTop,
    PanelBottom,
    SlidersHorizontal,
    Plus,
    RefreshCw,
    Eye,
    Paintbrush,
    Pencil,
    ExternalLink,
    FileEdit,
    Copy,
} from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { TooltipIconButton } from '@/components/ui'
import { Tabs } from '@/components/ui/Tabs'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { toast } from '@/utils/toast'
import { useDocConfigDetail } from './hooks/useDocConfigDetail'
import { DOC_CONFIG_DETAIL_TABS } from './constants'
import type { DocConfigDetailTab, IDocConfigSection } from './types'
import {
    PropertiesPanel,
    AddSectionSidebar,
    AddHeaderFooterModal,
    CssEditorSidebar,
    PreviewModal,
    SectionDetailPanel,
    TemplateEditorPanel,
} from './components'

// ============================================================================
// Table Config
// ============================================================================

const DETAIL_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableSearch: false,
    enableSort: true,
}

// ============================================================================
// Generic key-value table for dynamic section data
// ============================================================================

function buildColumnsFromData<T extends Record<string, unknown>>(
    data: T[]
): IDraggableColumn<T>[] {
    if (data.length === 0) return []

    const keySet = new Set<string>()
    for (const item of data) {
        for (const key of Object.keys(item)) {
            keySet.add(key)
        }
    }

    return Array.from(keySet).map((key) => ({
        key,
        header: key,
        sortable: true,
        render: (item: T) => {
            const val = item[key]
            if (val === null || val === undefined) {
                return <span className="text-slate-400">—</span>
            }
            if (typeof val === 'object') {
                return (
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate max-w-60 block">
                        {JSON.stringify(val)}
                    </span>
                )
            }
            return (
                <span className="text-xs text-slate-700 dark:text-slate-300">
                    {String(val)}
                </span>
            )
        },
    }))
}

function buildColumnsWithActions<T extends Record<string, unknown>>(
    data: T[],
    onEdit?: (item: T) => void,
    onPreview?: (item: T) => void,
    onEditContent?: (item: T) => void
): IDraggableColumn<T>[] {
    const baseColumns = buildColumnsFromData(data)
    if (!onEdit) return baseColumns

    const comingSoon = () => toast.info('Coming soon')

    return [
        ...baseColumns,
        {
            key: '_actions',
            header: '',
            render: (item: T) => {
                const hasVariant = item.sectionvariant != null

                if (hasVariant) {
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <TooltipIconButton
                                tooltip="Edit"
                                icon={<Pencil className="w-3.5 h-3.5" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onEdit(item)
                                }}
                            />
                        </div>
                    )
                }

                return (
                    <div className="flex items-center justify-end gap-1">
                        <TooltipIconButton
                            tooltip="Preview"
                            icon={<ExternalLink className="w-3.5 h-3.5" />}
                            onClick={(e) => {
                                e.stopPropagation()
                                onPreview?.(item)
                            }}
                        />
                        <TooltipIconButton
                            tooltip="Edit"
                            icon={<Pencil className="w-3.5 h-3.5" />}
                            onClick={(e) => {
                                e.stopPropagation()
                                onEdit(item)
                            }}
                        />
                        <TooltipIconButton
                            tooltip="Edit Content"
                            icon={<FileEdit className="w-3.5 h-3.5" />}
                            onClick={(e) => {
                                e.stopPropagation()
                                onEditContent?.(item)
                            }}
                        />
                        <TooltipIconButton
                            tooltip="Copy"
                            icon={<Copy className="w-3.5 h-3.5" />}
                            onClick={(e) => {
                                e.stopPropagation()
                                comingSoon()
                            }}
                        />
                    </div>
                )
            },
        },
    ]
}

// ============================================================================
// Section Tab Content (for Sections / Headers / Footers)
// ============================================================================

function SectionTabContent({
    data,
    isLoading,
    emptyMessage,
    onEdit,
    onPreview,
    onEditContent,
}: {
    data: IDocConfigSection[]
    isLoading: boolean
    emptyMessage: string
    onEdit?: (item: IDocConfigSection) => void
    onPreview?: (item: IDocConfigSection) => void
    onEditContent?: (item: IDocConfigSection) => void
}) {
    const columns = useMemo(
        () => buildColumnsWithActions(data, onEdit, onPreview, onEditContent),
        [data, onEdit, onPreview, onEditContent]
    )

    if (isLoading) return <SectionLoader />

    if (data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <Layers className="w-10 h-10 mb-2 opacity-40" />
                <p className="text-sm">{emptyMessage}</p>
            </div>
        )
    }

    return (
        <DraggableTable<IDocConfigSection>
            columns={columns}
            data={data}
            keyExtractor={(item) => JSON.stringify(item)}
            config={DETAIL_TABLE_CONFIG}
            pagination={{
                type: 'arrowpage',
                pageSize: 10,
                showPageSize: true,
            }}
            className="text-sm"
        />
    )
}

// ============================================================================
// Main Page
// ============================================================================

export function DocConfigDetailPage() {
    const { t } = useTranslation()
    const { overrideCurrentTitle } = useNavigationBreadcrumb()

    const {
        docName,
        configdocmappingcode,
        configdoctype,
        activeTab,
        setActiveTab,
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
        isSavingSection,
        // Add Header/Footer Modal
        headerFooterModalOpen,
        setHeaderFooterModalOpen,
        headerFooterType,
        handleSaveHeaderFooter,
        // CSS
        cssEditorOpen,
        setCssEditorOpen,
        handleSaveCss,
        isSavingCss,
        // Preview
        previewOpen,
        setPreviewOpen,
        // Properties
        handleSaveProperties,
        isSavingProperties,
        // Refresh
        handleRefresh,
    } = useDocConfigDetail()

    // ─── Section Detail Panel state
    const [detailPanelOpen, setDetailPanelOpen] = useState(false)
    const [detailSection, setDetailSection] =
        useState<IDocConfigSection | null>(null)

    const handlePreviewSection = useCallback((item: IDocConfigSection) => {
        setDetailSection(item)
        setDetailPanelOpen(true)
    }, [])

    // ─── Template Editor Panel state
    const [editorPanelOpen, setEditorPanelOpen] = useState(false)
    const [editorSection, setEditorSection] =
        useState<IDocConfigSection | null>(null)

    const handleEditSectionContent = useCallback((item: IDocConfigSection) => {
        setEditorSection(item)
        setEditorPanelOpen(true)
    }, [])

    // ─── Override breadcrumb with doc name
    useEffect(() => {
        if (docName) overrideCurrentTitle(docName)
    }, [docName, overrideCurrentTitle])

    // ─── Add button label based on active tab
    const addLabel =
        activeTab === 'headers'
            ? t('config.docConfig.addHeader', 'Add Header')
            : activeTab === 'footers'
              ? t('config.docConfig.addFooter', 'Add Footer')
              : t('config.docConfig.addSection', 'Add Section')

    const showAddButton = activeTab !== 'properties'

    // ─── Header Actions
    const headerActions: ListingAction[] = useMemo(
        () => [
            ...(showAddButton
                ? [
                      {
                          key: 'add',
                          label: addLabel,
                          icon: <Plus className="w-4 h-4" />,
                          onClick: handleAddSection,
                          variant: 'primary' as const,
                      },
                  ]
                : []),
            ...(configdoctype
                ? [
                      {
                          key: 'css',
                          label: t(
                              'config.docConfig.editStyling',
                              'Edit Styling'
                          ),
                          icon: <Paintbrush className="w-4 h-4" />,
                          onClick: () => setCssEditorOpen(true),
                          variant: 'outline' as const,
                      },
                  ]
                : []),
            {
                key: 'preview',
                label: t('config.docConfig.preview', 'Preview'),
                icon: <Eye className="w-4 h-4" />,
                onClick: () => setPreviewOpen(true),
                variant: 'outline' as const,
            },
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: <RefreshCw className="w-4 h-4" />,
                onClick: handleRefresh,
                variant: 'outline' as const,
            },
        ],
        [
            t,
            showAddButton,
            addLabel,
            handleAddSection,
            configdoctype,
            setCssEditorOpen,
            setPreviewOpen,
            handleRefresh,
        ]
    )

    const tabs = useMemo(
        () =>
            DOC_CONFIG_DETAIL_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.docConfig.tabs.${tab.id}`, tab.label),
                icon:
                    tab.id === 'sections' ? (
                        <Layers className="w-4 h-4" />
                    ) : tab.id === 'headers' ? (
                        <PanelTop className="w-4 h-4" />
                    ) : tab.id === 'footers' ? (
                        <PanelBottom className="w-4 h-4" />
                    ) : (
                        <SlidersHorizontal className="w-4 h-4" />
                    ),
            })),
        [t]
    )

    return (
        <div className="space-y-0">
            <ListingHeader
                title={docName}
                subtitle={t(
                    'config.docConfig.detailSubtitle',
                    'Configure sections, headers, footers, and properties'
                )}
                icon={FileText}
                actions={headerActions}
                hiddenControls={['search', 'filter', 'sort']}
            />

            <div className="bg-white dark:bg-slate-800 px-4 pt-3">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={(tabId) =>
                        setActiveTab(tabId as DocConfigDetailTab)
                    }
                    variant="boxed"
                    size="sm"
                />
            </div>

            <div className="bg-white dark:bg-slate-800 animate-in fade-in duration-300">
                {activeTab === 'sections' ? (
                    <SectionTabContent
                        data={sectionsQuery.data || []}
                        isLoading={sectionsQuery.isLoading}
                        emptyMessage={t(
                            'config.docConfig.noSections',
                            'No sections configured'
                        )}
                        onEdit={handleEditSection}
                        onPreview={handlePreviewSection}
                        onEditContent={handleEditSectionContent}
                    />
                ) : null}

                {activeTab === 'headers' ? (
                    <SectionTabContent
                        data={headersQuery.data || []}
                        isLoading={headersQuery.isLoading}
                        emptyMessage={t(
                            'config.docConfig.noHeaders',
                            'No headers configured'
                        )}
                        onEdit={handleEditSection}
                        onPreview={handlePreviewSection}
                        onEditContent={handleEditSectionContent}
                    />
                ) : null}

                {activeTab === 'footers' ? (
                    <SectionTabContent
                        data={footersQuery.data || []}
                        isLoading={footersQuery.isLoading}
                        emptyMessage={t(
                            'config.docConfig.noFooters',
                            'No footers configured'
                        )}
                        onEdit={handleEditSection}
                        onPreview={handlePreviewSection}
                        onEditContent={handleEditSectionContent}
                    />
                ) : null}

                {activeTab === 'properties' ? (
                    <PropertiesPanel
                        data={propertiesQuery.data || []}
                        isLoading={propertiesQuery.isLoading}
                        onSave={handleSaveProperties}
                        isSaving={isSavingProperties}
                    />
                ) : null}
            </div>

            {/* Add Section Sidebar (for STANDARD sections only) */}
            <AddSectionSidebar
                isOpen={addSidebarOpen}
                onClose={() => setAddSidebarOpen(false)}
                sectionType={addSectionType}
                configdocmappingcode={configdocmappingcode}
                editSectionCode={editSectionCode}
            />

            {/* Add Header/Footer Modal */}
            <AddHeaderFooterModal
                isOpen={headerFooterModalOpen}
                onClose={() => setHeaderFooterModalOpen(false)}
                sectionType={headerFooterType}
                onSave={handleSaveHeaderFooter}
                isSaving={isSavingSection}
            />

            {/* CSS Editor Sidebar */}
            <CssEditorSidebar
                isOpen={cssEditorOpen}
                onClose={() => setCssEditorOpen(false)}
                initialCss={cssQuery.data?.css || ''}
                configdoctype={configdoctype}
                onSave={handleSaveCss}
                isSaving={isSavingCss}
                isLoading={cssQuery.isLoading}
            />

            {/* Preview Modal */}
            <PreviewModal
                isOpen={previewOpen}
                onClose={() => setPreviewOpen(false)}
                docName={docName}
                previewData={previewQuery.data ? [previewQuery.data] : null}
                cssStyle={cssQuery.data?.css || null}
                isLoading={previewQuery.isLoading}
            />

            {/* Section Detail Panel */}
            <SectionDetailPanel
                isOpen={detailPanelOpen}
                onClose={() => {
                    setDetailPanelOpen(false)
                    setDetailSection(null)
                }}
                section={detailSection}
                configdoctype={configdoctype}
            />

            {/* Template Editor Panel */}
            <TemplateEditorPanel
                isOpen={editorPanelOpen}
                onClose={() => {
                    setEditorPanelOpen(false)
                    setEditorSection(null)
                }}
                section={editorSection}
                configdocmappingcode={configdocmappingcode}
                configdoctype={configdoctype}
                onSaveSuccess={handleRefresh}
            />
        </div>
    )
}
