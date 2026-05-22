/**
 * Admin Page - Knowledge Base Administration
 * Modular design with separate components for each section
 * Features: Export/Import, Maintenance, Suggested Questions, Audit Log, System Health
 */
import React, { useCallback, useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { Shield, Download, Upload, Wrench, FileQuestion } from 'lucide-react'
import { Breadcrumb } from '@/components/ui'
import {
    ErrorBoundary,
    PageHeader,
    SmartActions,
    type ActionCardProps,
} from '@/modules/knowledgebot/components'
import {
    ExportSection,
    ImportSection,
    MaintenanceSection,
    SuggestedQuestionsSection,
    AuditLogSection,
    SystemHealthWidget,
} from './components'

const AdminContent: React.FC = () => {
    const { t } = useTranslation()
    const location = useLocation()

    const scrollToSection = useCallback((id: string) => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    }, [])

    // Handle hash scroll on page load/navigation
    useEffect(() => {
        if (!location.hash) return

        const id = location.hash.slice(1)
        // Use requestAnimationFrame to ensure DOM is ready
        const frameId = requestAnimationFrame(() => {
            scrollToSection(id)
        })

        return () => cancelAnimationFrame(frameId)
    }, [location.hash, scrollToSection])

    const smartActions: ActionCardProps[] = useMemo(
        () => [
            {
                title: t('knowledgehub.admin.fullExport', 'Full Export'),
                description: t(
                    'knowledgehub.admin.fullExportDesc',
                    'Export all knowledge data'
                ),
                icon: <Download className="w-5 h-5 text-white" />,
                iconBg: 'bg-linear-to-br from-emerald-500 to-teal-600',
                onClick: () => scrollToSection('export-section'),
            },
            {
                title: t('knowledgehub.admin.importData', 'Import Data'),
                description: t(
                    'knowledgehub.admin.importDataDesc',
                    'Upload knowledge units'
                ),
                icon: <Upload className="w-5 h-5 text-white" />,
                iconBg: 'bg-linear-to-br from-violet-500 to-purple-600',
                onClick: () => scrollToSection('import-section'),
            },
            {
                title: t('knowledgehub.admin.maintenance', 'Maintenance'),
                description: t(
                    'knowledgehub.admin.maintenanceDesc',
                    'Rebuild embeddings & indexes'
                ),
                icon: <Wrench className="w-5 h-5 text-white" />,
                iconBg: 'bg-linear-to-br from-amber-500 to-orange-600',
                onClick: () => scrollToSection('maintenance-section'),
            },
            {
                title: t('knowledgehub.admin.suggestions', 'Suggestions'),
                description: t(
                    'knowledgehub.admin.suggestionsDesc',
                    'Manage suggested questions'
                ),
                icon: <FileQuestion className="w-5 h-5 text-white" />,
                iconBg: 'bg-linear-to-br from-sky-500 to-blue-600',
                onClick: () => scrollToSection('suggestions-section'),
            },
        ],
        [t]
    )

    return (
        <div className="space-y-6">
            <Breadcrumb className="mb-2" />

            {/* Header */}
            <PageHeader
                title={t('knowledgehub.admin.title', 'Administration')}
                subtitle={t(
                    'knowledgehub.admin.subtitle',
                    'Manage your knowledge base'
                )}
                icon={<Shield className="w-7 h-7 text-white" />}
                gradient="from-indigo-600 via-indigo-700 to-violet-800"
            />

            {/* Quick Actions */}
            <SmartActions
                actions={smartActions}
                title={t('knowledgehub.admin.quickActions', 'Quick Actions')}
            />

            {/* Data Management - Export & Import side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div id="export-section" className="scroll-mt-24">
                    <ExportSection />
                </div>
                <div id="import-section" className="scroll-mt-24">
                    <ImportSection />
                </div>
            </div>

            {/* Maintenance */}
            <div id="maintenance-section" className="scroll-mt-24">
                <MaintenanceSection />
            </div>

            {/* Suggested Questions */}
            <div id="suggestions-section" className="scroll-mt-24">
                <SuggestedQuestionsSection />
            </div>

            {/* Audit Log */}
            <AuditLogSection />

            {/* System Health */}
            <div id="system-health-section" className="scroll-mt-24">
                <SystemHealthWidget />
            </div>
        </div>
    )
}

const AdminPage: React.FC = () => {
    return (
        <ErrorBoundary>
            <AdminContent />
        </ErrorBoundary>
    )
}

export default AdminPage
