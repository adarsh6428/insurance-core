/**
 * ProposalPdfButton -- Download proposal PDF button for GTL UW Review.
 *
 * Triggers proposal PDF generation and download for the active plan.
 * Shows loading state during generation and handles errors gracefully.
 */
import {
    FileDown,
    Loader2,
    FileText,
    CheckCircle2,
    AlertTriangle,
} from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// =============================================================================
// Types
// =============================================================================

interface IProposalPdfButtonProps {
    quotationId: string
    groupId: string
    planName?: string
    variant?: 'primary' | 'outline' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    showLabel?: boolean
}

// =============================================================================
// Component
// =============================================================================

export const ProposalPdfButton: React.FC<IProposalPdfButtonProps> = ({
    quotationId,
    groupId,
    planName = 'Proposal',
    variant = 'outline',
    size = 'sm',
    showLabel = true,
}) => {
    const { t } = useTranslation()
    const [isGenerating, setIsGenerating] = useState(false)
    const [lastStatus, setLastStatus] = useState<'idle' | 'success' | 'error'>(
        'idle'
    )

    const handleDownload = useCallback(async () => {
        if (!quotationId || !groupId) return

        setIsGenerating(true)
        setLastStatus('idle')

        try {
            const response = await apiClient.post(
                API_ENDPOINTS.BUYSELL.GENERATE_DOCUMENT,
                {
                    quotationid: quotationId,
                    quotationgroupid: groupId,
                    documenttype: 'PROPOSAL',
                    format: 'PDF',
                },
                {
                    responseType: 'blob',
                    suppressToast: true,
                }
            )

            const blob = new Blob([response.data], { type: 'application/pdf' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `${planName.replace(/\s+/g, '_')}_Proposal_${quotationId}.pdf`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)

            setLastStatus('success')
            toast.success(
                t('gtl.uw.proposal.downloadSuccess', 'Proposal PDF downloaded')
            )
        } catch (error) {
            logger.error(
                'ProposalPdfButton',
                'Failed to generate proposal PDF',
                error
            )
            setLastStatus('error')
            toast.error(
                t(
                    'gtl.uw.proposal.downloadFailed',
                    'Failed to generate proposal PDF'
                )
            )
        } finally {
            setIsGenerating(false)
        }
    }, [quotationId, groupId, planName, t])

    const buttonIcon = isGenerating ? (
        <Loader2 className="w-4 h-4 animate-spin" />
    ) : lastStatus === 'success' ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
    ) : lastStatus === 'error' ? (
        <AlertTriangle className="w-4 h-4 text-red-500" />
    ) : (
        <FileDown className="w-4 h-4" />
    )

    return (
        <Button
            variant={variant}
            size={size}
            onClick={handleDownload}
            disabled={isGenerating || !quotationId}
            icon={buttonIcon}
        >
            {showLabel &&
                (isGenerating
                    ? t('gtl.uw.proposal.generating', 'Generating...')
                    : t('gtl.uw.proposal.download', 'Proposal PDF'))}
        </Button>
    )
}
