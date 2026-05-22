/**
 * Proposal Page Dispatcher
 * Routes to LOB-specific proposal wizards based on LOB URL parameter.
 * Mirrors the Quote/index.tsx dispatcher pattern.
 */
import React, { lazy, Suspense } from 'react'
import { useParams } from 'react-router-dom'
import { PageLoader } from '@/components/ui'

// LOB-specific proposal wizards
import { LifeProposalWizard } from './life/LifeProposalWizard'
import { FireProposalWizard } from './fire/FireProposalWizard'
import { EngrProposalWizard } from './engineering/EngrProposalWizard'
import { MarineProposalWizard } from './marine/MarineProposalWizard'

const GHIProposalWizard = lazy(() =>
    import('./ghi/GHIProposalWizard').then((m) => ({
        default: m.GHIProposalWizard,
    }))
)

const HealthProposalWizard = lazy(() =>
    import('./health/HealthProposalWizard').then((m) => ({
        default: m.HealthProposalWizard,
    }))
)

export const Proposal: React.FC = () => {
    const { lob } = useParams<{ lob: string }>()

    switch (lob?.toUpperCase()) {
        case 'LIFE':
            return <LifeProposalWizard />

        case 'FIRE':
            return <FireProposalWizard />

        case 'ENGR':
            return <EngrProposalWizard />

        case 'MARI':
            return <MarineProposalWizard />

        case 'GHI':
            return (
                <Suspense fallback={<PageLoader />}>
                    <GHIProposalWizard />
                </Suspense>
            )

        case 'HLTH':
            return (
                <Suspense fallback={<PageLoader />}>
                    <HealthProposalWizard />
                </Suspense>
            )

        default:
            return <FireProposalWizard />
    }
}

export default Proposal
