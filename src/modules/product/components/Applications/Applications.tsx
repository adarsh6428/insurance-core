import React, { useState, useCallback, useMemo } from 'react'
import { useAuthStore } from '@/store/authStore'
import {
    useApplicationsList,
    type UseApplicationsListParams,
} from '@/hooks/queries/useApplicationsList'
import { ApplicationList } from './ApplicationList'
import { Card } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { GHIQuotationListing } from '@/modules/product/pages/GHI/components/GHIQuotationListing'
import { useTranslation } from '@/context/LanguageContext'

const PAGE_SIZE = 10

export const Applications: React.FC = () => {
    const { t } = useTranslation()
    const { user } = useAuthStore()

    const [lobTab, setLobTab] = useState<'retail' | 'ghi'>('retail')

    const lobTabs = useMemo(
        () => [
            { id: 'retail', label: t('uwWorkspace.retail', 'Retail') },
            { id: 'ghi', label: t('uwWorkspace.commercial', 'Commercial') },
        ],
        [t]
    )

    const handleLobTabChange = useCallback((tabId: string) => {
        setLobTab(tabId as 'retail' | 'ghi')
    }, [])

    // Server-side pagination state
    const [paginationParams, setPaginationParams] =
        useState<UseApplicationsListParams>({
            pagenumber: 1,
            pagesize: PAGE_SIZE,
            sortby: 'quotationid',
            sortdirection: 'DESC',
        })

    const { data, isLoading, error, refetch, isFetching } =
        useApplicationsList(paginationParams)
    const applications = data?.data || []
    const hasMore = data?.hasMore || false

    const isSales = user?.role === 'UW'

    const handlePageChange = useCallback((page: number) => {
        setPaginationParams((prev) => ({ ...prev, pagenumber: page }))
    }, [])

    const handleSortChange = useCallback(
        (sortby: string, sortdirection: 'ASC' | 'DESC') => {
            setPaginationParams((prev) => ({
                ...prev,
                sortby,
                sortdirection,
                pagenumber: 1,
            }))
        },
        []
    )

    const handleRefresh = useCallback(() => {
        refetch()
    }, [refetch])

    const handleExport = useCallback(() => {
        // TODO: Implement export functionality
        console.log('Export applications')
    }, [])

    // Show error state (only for Retail tab — GHI has its own error handling)
    if (error && lobTab !== 'ghi') {
        return (
            <div className="animate-fade-in">
                <div className="mb-4">
                    <Tabs
                        tabs={lobTabs}
                        activeTab={lobTab}
                        onChange={handleLobTabChange}
                        variant="pills"
                        size="sm"
                    />
                </div>
                <Card>
                    <div className="p-8 text-center">
                        <p className="text-red-600 dark:text-red-400 font-medium">
                            {t('common.error')}
                        </p>
                        <p className="text-red-500 dark:text-red-400/80 text-sm mt-2">
                            {error?.message || t('common.error')}
                        </p>
                    </div>
                </Card>
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            <div className="mb-4">
                <Tabs
                    tabs={lobTabs}
                    activeTab={lobTab}
                    onChange={handleLobTabChange}
                    variant="pills"
                    size="sm"
                />
            </div>

            {lobTab === 'ghi' ? (
                <GHIQuotationListing />
            ) : (
                <ApplicationList
                    applications={applications}
                    isLoading={isLoading}
                    isRefreshing={isFetching && !isLoading}
                    currentPage={paginationParams.pagenumber || 1}
                    pageSize={PAGE_SIZE}
                    hasMore={hasMore}
                    onPageChange={handlePageChange}
                    sortBy={paginationParams.sortby || 'quotationid'}
                    sortDirection={paginationParams.sortdirection || 'DESC'}
                    onSortChange={handleSortChange}
                    onRefresh={handleRefresh}
                    onExport={handleExport}
                    showNewButton={isSales}
                />
            )}
        </div>
    )
}
