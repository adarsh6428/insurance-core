import { useEffect, useMemo, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { getSelectedConfig } from '@/store/authStore'

import type { ITemplateRow } from '../../types/Template/template.types'

// ============ TAB CONFIGURATION ============

const CONTENT_TABS = [
    { id: 'themes', label: 'Themes' },
    { id: 'errors', label: 'Errors' },
    { id: 'loaders', label: 'Loaders' },
    { id: 'informative-banners', label: 'Informative Banners' },
]

export const useContentDetail = () => {
    const { t } = useTranslation()
    const { templateId } = useParams<{
        groupCode: string
        templateId: string
    }>()
    const location = useLocation()
    const { companycode } = getSelectedConfig() ?? {}

    // Get template from navigation state
    const template = (location?.state as { template?: ITemplateRow } | null)
        ?.template
    const templateName = template?.templatename ?? templateId ?? ''

    // ============ BREADCRUMB ============
    const { overrideCurrentTitle } = useNavigationBreadcrumb()
    useEffect(() => {
        if (templateName) {
            overrideCurrentTitle(templateName)
        }
    }, [templateName, overrideCurrentTitle])

    // ============ TAB STATE ============
    const [activeTab, setActiveTab] = useState(CONTENT_TABS[0].id)

    const tabs = useMemo(
        () =>
            CONTENT_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.template.content.tab.${tab.id}`, tab.label),
            })),
        [t]
    )

    return {
        t,
        templateId: templateId ?? '',
        companycode: companycode ?? '',
        templateName,
        // Tabs
        tabs,
        activeTab,
        setActiveTab,
    }
}
