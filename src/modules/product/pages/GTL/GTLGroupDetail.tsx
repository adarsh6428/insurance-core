/**
 * GTL Group Detail
 * Redirects to the wizard PlansManager step for the given group
 */
import React, { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { PageLoader } from '@/components/ui'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'

export const GTLGroupDetail = overridable('GTLGroupDetail', () => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    useEffect(() => {
        if (id) {
            navigate(
                `/product/quote/LIFE/GTL?sublob=GTL&groupId=${id}&step=plansManager`,
                { replace: true }
            )
        }
    }, [id, navigate])

    return (
        <ErrorBoundary label="GTL Group Detail">
            <PageLoader />
        </ErrorBoundary>
    )
})
