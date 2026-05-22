/**
 * PolicyDetail - Thin orchestrator for policy detail view
 * Composes: PolicyHeader, PolicyDetailTabs, PolicySidebar
 */
import React, { useState, useCallback, useMemo } from 'react'
import { ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react'
import { useDecryptedPayload } from '@/hooks/useSecureUrl'
import { useGoBack } from '@/hooks'
import { useTranslation } from '@/context/LanguageContext'
import { useFormatDate } from '@/utils/formatters'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageLoader } from '@/components/ui'
import { usePolicyDetail, useProductsList } from '@/hooks/queries'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import { getProductDisplay } from '@/services/productService'
import { PolicyHeader } from './components/PolicyHeader'
import { PolicyDetailTabs } from './components/PolicyDetailTabs'
import { PolicySidebar } from './components/PolicySidebar'

export const PolicyDetail: React.FC = () => {
    const { t } = useTranslation()
    const goBack = useGoBack('/product/policies')
    const formatDatePref = useFormatDate()

    // Decrypt policy ID + context (sublob) from URL
    const {
        id: policyId,
        context,
        isLoading: isDecrypting,
    } = useDecryptedPayload('id')
    const sublob = context?.sublob as string | undefined

    // Only POLICYSTATUS needed at this level — for the header badge
    const { data: masterData } = useMasterKeywordOptions(['POLICYSTATUS'])

    // LOB/SubLOB master for resolving codes → display names
    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    // Product master for resolving productid → productname
    const { data: productsList = [] } = useProductsList()

    // State
    const [isRefreshing, setIsRefreshing] = useState(false)

    // Fetch policy detail — sublob drives conditional fund info inclusion
    const { policy, isLoading, isFetching, refetch } = usePolicyDetail(
        policyId ? String(policyId) : '',
        sublob
    )

    // Resolve LOB/SubLOB codes to display names
    const lobName = useMemo(
        () => (policy ? getLobDisplay(lobSubLobData, policy.lob) : ''),
        [lobSubLobData, policy]
    )
    const subLobName = useMemo(
        () => (policy ? getSubLobDisplay(lobSubLobData, policy.sublob) : ''),
        [lobSubLobData, policy]
    )

    // Resolve productid → productname
    const productName = useMemo(
        () =>
            policy
                ? getProductDisplay(productsList, policy.productid) ||
                  policy.productname ||
                  ''
                : '',
        [policy, productsList]
    )

    // Resolve policy status for header badge
    const getStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.POLICYSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Handlers
    const handleRefresh = useCallback(async () => {
        setIsRefreshing(true)
        await refetch()
        setIsRefreshing(false)
    }, [refetch])

    // ============ LOADING STATE ============
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // ============ ERROR STATE ============
    if (!policy) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <IconButton
                        variant="outline"
                        size="md"
                        onClick={goBack}
                        icon={<ArrowLeft />}
                        aria-label={t('common.back', 'Back')}
                    />
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('policies.loadError', 'Failed to load policy')}
                    </h1>
                </div>
                <Card className="p-8 text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto text-amber-500 mb-4" />
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        {t(
                            'policies.loadErrorTitle',
                            'Unable to load policy details'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {t('common.tryAgain', 'Please try again')}
                    </p>
                    <Button onClick={() => refetch()} icon={<RefreshCw />}>
                        {t('common.retry', 'Retry')}
                    </Button>
                </Card>
            </div>
        )
    }

    const statusOpt = getStatusOption(policy.policystatus)

    // ============ MAIN VIEW ============
    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            <PolicyHeader
                policy={policy}
                lobName={lobName}
                subLobName={subLobName}
                productName={productName}
                statusOpt={statusOpt}
                t={t}
                onBack={goBack}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                isFetching={isFetching}
            />

            {/* Main Content Grid — sidebar narrower via 4-col split */}
            <div className="grid xl:grid-cols-4 gap-6">
                <div className="xl:col-span-3 min-w-0">
                    <PolicyDetailTabs policy={policy} policyId={policyId} />
                </div>

                <PolicySidebar
                    policy={policy}
                    lobName={lobName}
                    subLobName={subLobName}
                    productName={productName}
                    t={t}
                    formatDatePref={formatDatePref}
                />
            </div>
        </div>
    )
}

export default PolicyDetail
