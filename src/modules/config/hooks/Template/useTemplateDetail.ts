import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { getSelectedConfig } from '@/store/authStore'

import { useGetTemplateMasterList } from '../../services/Template/templateService'
import type { ITemplateNavigationState } from '../../types/Template/template.types'

// ============ TAB CONFIG ============

const JOURNEY_TABS = [
    { id: 'sequencing', label: 'Sequencing' },
    { id: 'page-level', label: 'Page Level' },
    { id: 'custom-provision', label: 'Custom Provision' },
]

export const useTemplateDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { groupCode: routeGroupCode, templateId } = useParams<{
        groupCode: string
        templateId: string
    }>()
    const location = useLocation()
    const { companycode } = getSelectedConfig() ?? {}

    // Get navigation state
    const navState = location?.state as ITemplateNavigationState | null
    const template = navState?.template
    const stateTemplateName = template?.templatename ?? ''

    // Fallback: fetch template list when navigation state is missing
    const needsFallback = !stateTemplateName && !!routeGroupCode
    const { data: templateListData } = useGetTemplateMasterList(
        {
            fk_templategroupcode: routeGroupCode ?? '',
            companycode: companycode ?? '',
            fk_templatetypecode: null,
        },
        needsFallback
    )

    const fallbackTemplateName = useMemo(() => {
        if (!needsFallback || !templateId) return ''
        const templates = templateListData?.data?.response ?? []
        const found = templates.find(
            (t: { templateuid: string; templatename: string }) =>
                t.templateuid === templateId
        )
        return found?.templatename ?? ''
    }, [needsFallback, templateListData, templateId])

    const templateName =
        stateTemplateName || fallbackTemplateName || (templateId ?? '')

    // Override breadcrumb title with template name
    const { overrideCurrentTitle } = useNavigationBreadcrumb()
    useEffect(() => {
        if (templateName && templateName !== templateId) {
            overrideCurrentTitle(templateName)
        }
    }, [templateName, templateId, overrideCurrentTitle])

    // ============ TAB STATE ============
    const [activeTab, setActiveTab] = useState(JOURNEY_TABS[0].id)

    const tabs = useMemo(
        () =>
            JOURNEY_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.template.detail.tab.${tab.id}`, tab.label),
            })),
        [t]
    )

    // ============ SEQUENCING CONTROLS ============
    const isSequencingTab = activeTab === 'sequencing'
    const [showSteps, setShowSteps] = useState(false)

    const handleToggleShowSteps = (checked: boolean) => {
        setShowSteps(checked)
    }

    // ============ NAVIGATION ============
    const handleBack = () => {
        navigate('/config/template')
    }

    return {
        t,
        groupCode: routeGroupCode,
        templateId: templateId ?? '',
        companycode: companycode ?? '',
        templateName,
        // Tabs
        tabs,
        activeTab,
        setActiveTab,
        // Sequencing controls
        isSequencingTab,
        showSteps,
        handleToggleShowSteps,
        // Navigation
        handleBack,
    }
}
