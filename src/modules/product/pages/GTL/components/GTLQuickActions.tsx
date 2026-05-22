import {
    Pencil,
    ClipboardCheck,
    FileDown,
    TableProperties,
    FileText,
} from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface IGTLQuickActionsProps {
    quotationgroupid: string
    showEdit?: boolean
    showUWReview?: boolean
    showDownloadProposal?: boolean
    showDownloadRateSheet?: boolean
    showEndorsements?: boolean
}

interface IActionItem {
    key: string
    label: string
    icon: React.ElementType
    onClick: () => void
    visible: boolean
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const GTLQuickActions: React.FC<IGTLQuickActionsProps> = ({
    quotationgroupid,
    showEdit = true,
    showUWReview = true,
    showDownloadProposal = true,
    showDownloadRateSheet = true,
    showEndorsements = true,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const actions: IActionItem[] = [
        {
            key: 'edit',
            label: t('gtl.detail.actions.editQuote', 'Edit Quote'),
            icon: Pencil,
            onClick: () => navigate(`/product/quote/LIFE/GTL?sublob=GTL`),
            visible: showEdit,
        },
        {
            key: 'uw',
            label: t('gtl.detail.actions.uwReview', 'UW Review'),
            icon: ClipboardCheck,
            onClick: () => navigate(`/product/gtl/uw/${quotationgroupid}`),
            visible: showUWReview,
        },
        {
            key: 'proposal',
            label: t(
                'gtl.detail.actions.downloadProposal',
                'Download Proposal'
            ),
            icon: FileDown,
            onClick: () => {
                // Proposal download will be handled by the service layer
            },
            visible: showDownloadProposal,
        },
        {
            key: 'ratesheet',
            label: t(
                'gtl.detail.actions.downloadRateSheet',
                'Download Rate Sheet'
            ),
            icon: TableProperties,
            onClick: () => {
                // Rate sheet download will be handled by the service layer
            },
            visible: showDownloadRateSheet,
        },
        {
            key: 'endorsements',
            label: t(
                'gtl.detail.actions.viewEndorsements',
                'View Endorsements'
            ),
            icon: FileText,
            onClick: () => navigate(`/product/gtl/endorsements`),
            visible: showEndorsements,
        },
    ]

    const visibleActions = actions.filter((a) => a.visible)

    if (visibleActions.length === 0) return null

    return (
        <div className="flex flex-wrap items-center gap-2">
            {visibleActions.map((action) => {
                const Icon = action.icon
                return (
                    <Button
                        key={action.key}
                        variant="outline"
                        size="sm"
                        icon={<Icon />}
                        onClick={action.onClick}
                    >
                        {action.label}
                    </Button>
                )
            })}
        </div>
    )
}
