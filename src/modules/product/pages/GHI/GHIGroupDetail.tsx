/**
 * GHIGroupDetail - Redirect component for backward compatibility
 *
 * Route: /product/ghi/group/:id
 *
 * Decrypts the group ID, fetches the primary quotation, then redirects
 * into the GHI Quote Wizard at the PlansManager step.
 */
import React, { useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useGHIStore } from './store/ghiStore'
import { storage } from '@/hooks/useStorage'
import { getAllGHIQuotations } from './services'
import { GHI_RECORD_STATUS, GHI_QUOTATION_TYPES } from './constants/ghi'
import { PageLoader, ErrorBoundary } from '@/components/ui'
import { overridable } from '@/lib/overridable'

export const GHIGroupDetail = overridable('GHIGroupDetail', () => {
    const { id: groupId } = useParams<{ id: string }>()
    const { navigateSecure } = useSecureNavigate()
    const hasRedirected = useRef(false)

    useEffect(() => {
        if (!groupId || hasRedirected.current) return
        hasRedirected.current = true

        const redirect = async () => {
            try {
                const response = await getAllGHIQuotations(groupId)
                const quotations = response.data?.response || []
                const active = quotations.filter(
                    (q) => q.status !== GHI_RECORD_STATUS.INACTIVE
                )
                const primaryId =
                    active.find(
                        (q) => q.quotationtype === GHI_QUOTATION_TYPES.QUOTATION
                    )?.quotationid ||
                    active[0]?.quotationid ||
                    null

                const productId =
                    quotations[0]?.productid ?? active[0]?.productid
                useGHIStore.getState().reset()
                storage.updateObject('selectedConfig', {
                    quotationgroupid: groupId,
                    quotationid: primaryId,
                    proposalid: null,
                    forceStepKey: 'plansManager',
                    productid: productId,
                })
            } catch {
                useGHIStore.getState().reset()
                storage.updateObject('selectedConfig', {
                    quotationgroupid: groupId,
                    quotationid: null,
                    proposalid: null,
                })
            }
            await navigateSecure(
                '/product/quote/GHI/GMC',
                String(
                    storage.getData<{ productid?: number }>('selectedConfig')
                        ?.productid ?? 0
                )
            )
        }

        redirect()
    }, [groupId, navigateSecure])

    return (
        <ErrorBoundary label="GHI Group Detail">
            <PageLoader />
        </ErrorBoundary>
    )
})
