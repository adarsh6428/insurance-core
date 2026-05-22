import { useEffect, useMemo } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { getSelectedConfig } from '@/store/authStore'

import {
    useGetModuleFormMapping,
    useGetUISectionList,
} from '../../../services/Template/templateService'
import type {
    IModuleFormMappingItem,
    IUISectionItem,
} from '../../../types/Template/template.types'

export const useSectionDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { groupCode, templateId, sectionCode } = useParams<{
        groupCode: string
        templateId: string
        sectionCode: string
    }>()
    const location = useLocation()
    const { companycode } = getSelectedConfig() ?? {}

    // Get section and template from navigation state
    const locationState = location?.state as {
        section?: IUISectionItem
        templateName?: string
    } | null
    const stateSection = locationState?.section
    const templateName = locationState?.templateName ?? ''

    // Fallback: fetch section from API when navigation state is missing
    const needsFallback = !stateSection && !!sectionCode
    const { data: sectionListData, isLoading: isLoadingSections } =
        useGetUISectionList(needsFallback)

    const fallbackSection = useMemo(() => {
        if (!needsFallback) return undefined
        const sections: IUISectionItem[] = sectionListData?.data?.response ?? []
        return sections.find((s) => s.sectioncode === sectionCode)
    }, [needsFallback, sectionListData, sectionCode])

    // Use state section if available, otherwise fallback to API-fetched section
    const section = stateSection ?? fallbackSection
    const sectionName = section?.sectionname ?? ''

    // Override top navigation breadcrumb title with section name
    const { overrideCurrentTitle } = useNavigationBreadcrumb()
    useEffect(() => {
        if (sectionName) {
            overrideCurrentTitle(sectionName)
        }
    }, [sectionName, overrideCurrentTitle])

    // Fetch form mapping data
    const {
        data,
        isLoading: isLoadingMapping,
        isError,
    } = useGetModuleFormMapping(
        {
            module: section?.module ?? '',
            moduleformcode: section?.moduleformcode ?? '',
            productid: null,
            sublob: null,
            riderid: null,
            lob: null,
            transactioncode: null,
            companycode: companycode ?? '',
        },
        !!section?.module && !!section?.moduleformcode
    )

    const isLoading = isLoadingMapping || (needsFallback && isLoadingSections)

    const formItems: IModuleFormMappingItem[] = useMemo(
        () =>
            data?.data?.response?.moduleformmappingformdata
                ?.slice()
                ?.sort((itemA, itemB) => itemA.sequence - itemB.sequence) ?? [],
        [data]
    )

    const handleBack = () => {
        navigate(`/config/template/${groupCode}/${templateId}`, {
            state: locationState,
        })
    }

    return {
        t,
        groupCode,
        templateId: templateId ?? '',
        companycode: companycode ?? '',
        templateName,
        sectionName,
        section,
        formItems,
        isLoading,
        isError,
        handleBack,
    }
}
