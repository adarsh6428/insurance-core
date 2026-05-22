/**
 * Marine Proposal Wizard Router
 * Routes to product-specific Marine proposal wizards based on sublob parameter.
 * Mirrors the Quote/marine/index.tsx dispatcher pattern.
 */
import React from 'react'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'
import { MARINE_SUBLOBS } from '../../Quote/marine/types'
import { MSVProposalWizard } from './msv/MSVProposalWizard'

export const MarineProposalWizard: React.FC = () => {
    const { sublob } = useQuoteRouteParams()

    switch (sublob?.toUpperCase()) {
        case MARINE_SUBLOBS.MSV:
            return <MSVProposalWizard />

        case MARINE_SUBLOBS.MOP:
            return <MSVProposalWizard /> // Placeholder — uses MSV for now

        case MARINE_SUBLOBS.MSTOP:
            return <MSVProposalWizard /> // Placeholder — uses MSV for now

        default:
            return <MSVProposalWizard />
    }
}
