/**
 * ProposalReviewStep — Proposal-only review step
 * Shows all data read-only + Declaration + Submit Proposal.
 * Hides quote submission section (quote was already submitted on the quotation page).
 * Wraps BaseReviewStep with showQuoteSubmission={false}.
 */
import React from 'react'
import { BaseReviewStep } from '../../../Shared/components/BaseReviewStep'
import type { BaseReviewStepProps } from '../../../Shared/components/BaseReviewStep'

export interface ProposalReviewStepProps extends Omit<
    BaseReviewStepProps,
    'showQuoteSubmission'
> {}

export const ProposalReviewStep: React.FC<ProposalReviewStepProps> = (
    props
) => {
    return (
        <BaseReviewStep
            {...props}
            wizardType="proposal"
            showQuoteSubmission={false}
            showProposalSection={true}
            showPremiumSidebar={false}
        />
    )
}

ProposalReviewStep.displayName = 'ProposalReviewStep'
