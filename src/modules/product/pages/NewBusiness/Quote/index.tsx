import React, { lazy, Suspense } from 'react'
import { useParams } from 'react-router-dom'
import EngrQuoteWizard from './engineering/EngrQuoteWizard'
import FireQuoteWizard from './fire/FireQuoteWizard'
import HealthQuoteWizard from './health/HealthQuoteWizard'
import LifeQuoteWizard from './life'
import MarineQuoteWizard from './marine'
import { QuoteDocuments, PaymentDetails } from '../Shared/types'
import { PageLoader } from '@/components/ui'

const GHIQuoteWizard = lazy(() =>
    import('@modules/product/pages/GHI/NewBusiness/GHIQuoteWizard').then(
        (m) => ({ default: m.GHIQuoteWizard })
    )
)

const GTLQuoteWizard = lazy(() =>
    import('@modules/product/pages/GTL/NewBusiness/GTLQuoteWizard').then(
        (m) => ({ default: m.GTLQuoteWizard })
    )
)

const MotorQuoteWizard = lazy(() =>
    import('@modules/product/pages/Motor/NewBusiness/MotorQuoteWizard').then(
        (m) => ({ default: m.MotorQuoteWizard })
    )
)

export interface QuoteFormData {
    // Policy Info
    policyType: string
    floaterFlag: string
    policyStartDate: string
    policyEndDate: string
    policyTenure: string
    businessType: string
    occupancy: string
    construction: string

    // Locations
    locations: Location[]

    // History
    previousInsurer: string
    previousPolicyNo: string
    previousExpiryDate: string
    claimHistory: string
    claims: ClaimRecord[]

    // Proposer
    proposerType: string
    proposerName: string
    proposerAddress: string
    proposerCity: string
    proposerState: string
    proposerPincode: string
    proposerEmail: string
    proposerPhone: string
    proposerGstin: string
    proposerPan: string

    // Documents
    documents?: QuoteDocuments

    // Payment
    payment?: PaymentDetails
    premiumAmount?: number
}

export interface Location {
    id: string
    type: 'mandatory' | 'floater'
    address: string
    city: string
    state: string
    pincode: string
    coverages: Record<string, boolean>
    // Flat field values for location fields (RISKLOCATIONADDRESS, PINCODE, etc.)
    coverageData: Record<string, string | Record<string, unknown>>
}

export interface ClaimRecord {
    id: string
    claimYear: string
    claimAmount: string
    claimType: string
    claimStatus: string
}

// Export the Quote component wrapped with ProductConfigProvider
export const Quote: React.FC = () => {
    const { lob, sublob } = useParams<{ lob: string; sublob: string }>()

    // Route to LOB-specific wizard based on LOB parameter
    switch (lob?.toUpperCase()) {
        case 'ENGR':
            // Engineering LOB - CAR (Contractor's All Risk), EAR (Erection All Risk)
            return <EngrQuoteWizard />

        case 'MARI':
            // Marine LOB - MSV (Specific Voyage), MOP (Open Policy), MSTOP (Sales Turnover)
            return <MarineQuoteWizard />

        case 'LIFE':
            // GTL (Group Term Life) is a LIFE sublob with its own wizard
            if (sublob?.toUpperCase() === 'GTL') {
                return (
                    <Suspense fallback={<PageLoader />}>
                        <GTLQuoteWizard />
                    </Suspense>
                )
            }
            // Life LOB - ILAP, PAR, ULIP, TERM, ANNUITY, LIFE_OTHR, NONPAR
            return <LifeQuoteWizard />

        case 'GHI':
            // GHI LOB - GMC (Group Medical Cover)
            return (
                <Suspense fallback={<PageLoader />}>
                    <GHIQuoteWizard />
                </Suspense>
            )

        case 'MOTO':
            // Motor LOB - FOURWHEELER, TWOWHEELER, etc.
            return (
                <Suspense fallback={<PageLoader />}>
                    <MotorQuoteWizard />
                </Suspense>
            )

        case 'HLTH':
            // Health LOB - Health Edge, ProHealth Prime
            return <HealthQuoteWizard />

        case 'FIRE':
        default:
            // Fire LOB - CPIP (Commercial Package), SFSP (Standard Fire)
            // Also handles any unknown LOB as Fire for backwards compatibility
            return <FireQuoteWizard />
    }
}

export default Quote
