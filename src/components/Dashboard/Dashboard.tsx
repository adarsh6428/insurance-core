import React, { lazy, Suspense, useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, Users } from 'lucide-react'
import { useDashboard } from './useDashboard'
import { DashboardWelcomeHeader } from './DashboardWelcomeHeader'
import { RecentApplicationsCard } from './RecentApplicationsCard'
import { QuickActionsCard } from './QuickActionsCard'
import { ProductSummaryCard } from './ProductSummaryCard'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { SectionLoader } from '@/components/ui'
import { useGHIQuotationGroups } from '@modules/product/pages/GHI/hooks/queries/useGHIQueries'

const GHIQuotationListing = lazy(() =>
    import('@/modules/product/pages/GHI/components/GHIQuotationListing').then(
        (m) => ({ default: m.GHIQuotationListing })
    )
)

type DashboardTab = 'retail' | 'ghi'

export const Dashboard: React.FC = () => {
    const navigate = useNavigate()
    const {
        productSummaryData,
        totalCount,
        quickActions,
        recentApplications,
        user,
        isUW,
    } = useDashboard()

    const [activeTab, setActiveTab] = useState<DashboardTab>('retail')

    const { data: ghiGroups } = useGHIQuotationGroups()
    const ghiCount = ghiGroups?.length ?? 0

    const dashboardTabs = useMemo(
        () => [
            {
                id: 'retail',
                label: 'Retail',
                icon: <Shield className="w-4 h-4" />,
            },
            {
                id: 'ghi',
                label: 'Commercial',
                icon: <Users className="w-4 h-4" />,
                badge: ghiCount || undefined,
            },
        ],
        [ghiCount]
    )

    // UW users go directly to Workspace
    useEffect(() => {
        if (isUW) {
            navigate('/product/workspace', { replace: true })
        }
    }, [isUW, navigate])

    // Show nothing while redirecting UW users
    if (isUW) {
        return null
    }

    // Agent Dashboard: Full layout with recent applications
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Welcome Header */}
            <DashboardWelcomeHeader userName={user?.name} isUW={isUW} />

            {/* Tabs */}
            <Tabs
                tabs={dashboardTabs}
                activeTab={activeTab}
                onChange={(tabId) => setActiveTab(tabId as DashboardTab)}
                variant="pills"
            />

            {/* Retail Tab */}
            <TabPanel tabId="retail" activeTab={activeTab}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        <RecentApplicationsCard
                            applications={recentApplications}
                        />
                    </div>
                    <div className="space-y-6">
                        <QuickActionsCard actions={quickActions} />
                        <ProductSummaryCard
                            products={productSummaryData}
                            totalCount={totalCount}
                        />
                    </div>
                </div>
            </TabPanel>

            {/* GHI Tab */}
            <TabPanel tabId="ghi" activeTab={activeTab}>
                <Suspense fallback={<SectionLoader />}>
                    <GHIQuotationListing showHeader />
                </Suspense>
            </TabPanel>
        </div>
    )
}
