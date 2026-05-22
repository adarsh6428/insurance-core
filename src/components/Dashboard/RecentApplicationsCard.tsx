import React, { useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { FileText, ArrowRight, Play, FileCheck } from 'lucide-react'
import { clsx } from 'clsx'
import { Card, CardHeader } from '../ui/Card'
import { StatusBadge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Table, type Column } from '../ui/Table'
import { IdCell } from '../ui/TableCells'
import { useTranslation } from '@/context/LanguageContext'
import { RecentApplication } from '../../types/dashboard.types'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { storage } from '@/hooks/useStorage'

interface RecentApplicationsCardProps {
    applications: RecentApplication[]
}

export const RecentApplicationsCard: React.FC<RecentApplicationsCardProps> =
    React.memo(({ applications }) => {
        const { t } = useTranslation()
        const { navigateSecure } = useSecureNavigate()

        // Navigate to quote wizard - owner always goes here (not ApplicationDetail)
        // DRAFT status: Wizard restores to last saved step
        // ACTV/other status: Force to Review step (forceReviewStep flag)
        const handleNavigateToApplication = useCallback(
            async (app: RecentApplication) => {
                const hasQuoteData = app?.lob && app?.sublob && app?.productid
                const status = app?.status?.toUpperCase() || 'DRAFT'
                const isActive = [
                    'ACTV',
                    'ACTIVE',
                    'PEND',
                    'PENDING',
                    'APPR',
                    'APPROVED',
                    'ISSU',
                    'ISSUED',
                ].includes(status)

                if (hasQuoteData) {
                    storage.setData('selectedConfig', {
                        quotationid: app.quotationid,
                        quotationgroupid: app.quotationgroupid,
                        proposalid: app.proposalid,
                        prospectid: app.prospectid,
                        forceReviewStep: isActive,
                    })
                    await navigateSecure(
                        `/product/quote/${app.lob}/${app.sublob}`,
                        app.productid!
                    )
                } else {
                    await navigateSecure('/product/application', app.id, {
                        queryParams: app.wfrequestid
                            ? { wf: app.wfrequestid }
                            : undefined,
                    })
                }
            },
            [navigateSecure]
        )

        // Get status from app
        const getStatus = useCallback((app: RecentApplication) => {
            return app.status || 'DRAFT'
        }, [])

        const columns = useMemo(
            () => [
                {
                    key: 'id',
                    header: t('dashboard.application'),
                    render: (app: RecentApplication) => <IdCell id={app.id} />,
                },
                {
                    key: 'customer',
                    header: t('dashboard.customer'),
                    className:
                        'text-sm font-medium text-slate-700 dark:text-slate-300',
                },
                {
                    key: 'product',
                    header: t('dashboard.product'),
                    className:
                        'text-sm text-slate-500 dark:text-slate-400 hidden sm:table-cell',
                },
                {
                    key: 'premium',
                    header: t('dashboard.premium'),
                    className:
                        'text-sm font-semibold text-slate-800 dark:text-slate-200',
                },
                {
                    key: 'status',
                    header: t('dashboard.status'),
                    render: (app: RecentApplication) => (
                        <StatusBadge status={getStatus(app)} showDot={false} />
                    ),
                },
                {
                    key: 'actions',
                    header: '',
                    render: (app: RecentApplication) => {
                        const status = getStatus(app)
                        const isDraft = status === 'DRAFT'
                        const hasQuoteData =
                            app?.lob && app?.sublob && app?.productid

                        if (hasQuoteData) {
                            return (
                                <Button
                                    size="sm"
                                    variant={isDraft ? 'primary' : 'outline'}
                                    icon={
                                        isDraft ? (
                                            <Play className="w-3 h-3" />
                                        ) : (
                                            <FileCheck className="w-3 h-3" />
                                        )
                                    }
                                    onClick={() =>
                                        handleNavigateToApplication(app)
                                    }
                                >
                                    {isDraft
                                        ? t('uwWorkspace.continueReview')
                                        : t('applications.review', 'Review')}
                                </Button>
                            )
                        }

                        return (
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                -
                            </span>
                        )
                    },
                },
            ],
            [t, handleNavigateToApplication, getStatus]
        )

        return (
            <Card variant="default" padding="none" className="overflow-hidden">
                <div className="p-5 md:p-6 border-b border-slate-100 dark:border-slate-700">
                    <CardHeader
                        title={t('dashboard.recentActivity')}
                        subtitle={t('dashboard.latestApplications')}
                        icon={<FileText className="w-5 h-5" />}
                        iconBgColor="bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800"
                        iconColor="text-primary-600 dark:text-primary-400"
                        action={
                            <Link
                                to="/product/applications"
                                className={clsx(
                                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg',
                                    'text-sm font-medium text-primary-700 dark:text-primary-400',
                                    'bg-primary-50 hover:bg-primary-100 dark:bg-slate-800 dark:hover:bg-slate-700',
                                    'transition-colors duration-200',
                                    'group'
                                )}
                            >
                                {t('dashboard.viewApplications')}
                                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                        }
                        className="mb-0"
                    />
                </div>

                <Table
                    columns={columns as Column<Record<string, unknown>>[]}
                    data={applications as unknown as Record<string, unknown>[]}
                    keyField="id"
                    variant="default"
                    size="md"
                    className="border-none shadow-none ring-0 rounded-none"
                    emptyMessage={t('common.noResults')}
                />
            </Card>
        )
    })

RecentApplicationsCard.displayName = 'RecentApplicationsCard'
