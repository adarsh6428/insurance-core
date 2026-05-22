import { useQuery } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import React, { useMemo, useState, useCallback } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { IconButton } from '@/components/ui/Button'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { apiClient } from '@/utils'

import type { ProductKeyword } from '../../../../types/inputKeywords/NewKeywordListV1Types'
import type { IProposalKeywordsNavState } from './types'

export const useProposalKeywords = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { keywordGroupId, templateId } = useParams<{
        templateId: string
        groupCode: string
        keywordGroupId: string
    }>()
    const { selectedConfig } = useAuthStore()
    const companycode = selectedConfig?.companycode || ''

    const navState = location.state as IProposalKeywordsNavState | null

    // Store names in sessionStorage on first load, fall back on subsequent visits
    const proposalName =
        navState?.keywordgroupname ||
        sessionStorage.getItem(`proposal-name-${keywordGroupId}`) ||
        ''
    const templateName =
        navState?.templatename ||
        sessionStorage.getItem(`template-name-${templateId}`) ||
        ''

    // Persist to sessionStorage when coming from nav state
    if (navState?.keywordgroupname && keywordGroupId) {
        sessionStorage.setItem(
            `proposal-name-${keywordGroupId}`,
            navState.keywordgroupname
        )
    }

    // ============ API 1: GetRateTableConfigList ============
    const { data: rateTableData } = useQuery({
        queryKey: ['proposal-rate-table-config', companycode],
        queryFn: async () => {
            const response = await apiClient.post(
                API_ENDPOINTS.PRODUCT_CONFIG.RATE_TABLE.GET_LIST,
                {
                    productid: null,
                    riderid: null,
                    lob: 'LIFE',
                    sublob: null,
                    transactioncode: 'ISSU',
                    calcstep: 'PROP',
                    effectivedate: null,
                    prodtype: null,
                    companycode,
                    versionid: null,
                    fieldsToMatch: null,
                }
            )
            return response?.data?.response ?? []
        },
        enabled: !!companycode,
    })

    // ============ API 2: getproductkeyword ============
    const { data: keywordsData = [], isLoading } = useQuery<ProductKeyword[]>({
        queryKey: ['proposal-keywords', keywordGroupId, companycode],
        queryFn: async () => {
            const response = await apiClient.post<{
                statusCode: number
                response: ProductKeyword[]
            }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST, {
                productid: null,
                riderid: null,
                keywordgroupid: keywordGroupId ? [keywordGroupId] : [],
                lob: 'LIFE',
                sublob: null,
                transactioncode: null,
                calcstep: 'PROP',
                fieldsToMatch: [
                    'productid',
                    'lob',
                    'sublob',
                    'transactioncode',
                    'calcstep',
                ],
                prodtype: null,
                companycode,
                versionid: null,
                keywordsection: null,
                isdependacy: false,
                keyword: null,
            })
            return response?.data?.response ?? []
        },
        enabled: !!keywordGroupId && !!companycode,
    })

    // ============ SEARCH ============
    const [searchTerm, setSearchTerm] = useState('')

    const handleSearchChange = useCallback((term: string) => {
        setSearchTerm(term)
    }, [])

    // ============ EDIT ============
    const [editingKeyword, setEditingKeyword] = useState<ProductKeyword | null>(
        null
    )

    const handleEditKeyword = useCallback((item: ProductKeyword) => {
        setEditingKeyword(item)
    }, [])

    const handleCloseEditPanel = useCallback(() => {
        setEditingKeyword(null)
    }, [])

    // ============ TABLE COLUMNS ============
    const columns = useMemo<IDraggableColumn<ProductKeyword>[]>(
        () => [
            {
                key: 'keywordcaption',
                header: t('config.template.proposal.caption', 'Caption'),
                minWidth: '200px',
                render: (item: ProductKeyword) => (
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {item.keywordcaption || '—'}
                    </span>
                ),
            },
            {
                key: 'keyword',
                header: t(
                    'config.template.proposal.keywordName',
                    'Keyword Name'
                ),
                minWidth: '200px',
                render: (item: ProductKeyword) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300 font-mono">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'keywordtype',
                header: t(
                    'config.template.proposal.keywordType',
                    'Keyword Type'
                ),
                minWidth: '120px',
                render: (item: ProductKeyword) => (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                        {item.keywordtype || '—'}
                    </span>
                ),
            },
            {
                key: '_actions',
                header: '',
                width: '60px',
                align: 'center' as const,
                render: (item: ProductKeyword) => (
                    <IconButton
                        icon={<Pencil className="w-4 h-4" />}
                        onClick={() => handleEditKeyword(item)}
                        variant="ghost"
                        size="sm"
                        aria-label={t('common.edit', 'Edit')}
                    />
                ),
            },
        ],
        [t, handleEditKeyword]
    )

    const searchKeys = useMemo<(keyof ProductKeyword)[]>(
        () => ['keywordcaption', 'keyword', 'keywordtype'],
        []
    )

    // ============ NAVIGATION ============
    const handleBack = useCallback(() => {
        navigate(-1)
    }, [navigate])

    return {
        t,
        proposalName,
        templateName,
        templateId: templateId ?? '',
        keywordGroupId: keywordGroupId ?? '',
        companycode,
        // Data
        keywordsData,
        isLoading,
        rateTableData,
        // Search
        searchTerm,
        handleSearchChange,
        // Table
        columns,
        searchKeys,
        // Edit panel
        editingKeyword,
        handleCloseEditPanel,
        // Navigation
        handleBack,
    }
}
