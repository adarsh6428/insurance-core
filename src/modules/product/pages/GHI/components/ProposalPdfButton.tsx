/**
 * ProposalPdfButton Component
 *
 * A dropdown button that opens a section selector for generating
 * a GHI Proposal PDF. Calls generateProposalPdf and downloads the result.
 */
import React, { useState, useCallback, useRef, useEffect } from 'react'
import { FileDown, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { ProposalPdfSectionSelector } from './ProposalPdfSectionSelector'

import { useTranslation } from '@/context/LanguageContext'
import {
    generateProposalPdf,
    buildProposalPdfFilename,
    getDefaultProposalSections,
} from '../services/ghiProposalPdfService'
import type {
    IProposalPdfSections,
    IProposalGroupData,
    IProposalBranding,
} from '../services/ghiProposalPdfService'
import type { IGHIPlanVariant } from '../types/ghi.types'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// =============================================================================
// Types
// =============================================================================

interface IProposalPdfButtonProps {
    groupData: IProposalGroupData
    plans: IGHIPlanVariant[]
    branding?: IProposalBranding
    preparedBy?: string
}

// =============================================================================
// Component
// =============================================================================

export const ProposalPdfButton: React.FC<IProposalPdfButtonProps> = ({
    groupData,
    plans,
    branding,
    preparedBy,
}) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [sections, setSections] = useState<IProposalPdfSections>(
        getDefaultProposalSections
    )
    const dropdownRef = useRef<HTMLDivElement>(null)

    // Close dropdown on outside click
    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (e: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    const handleToggle = useCallback(() => {
        setIsOpen((prev) => !prev)
    }, [])

    const handleSectionsChange = useCallback(
        (updated: IProposalPdfSections) => {
            setSections(updated)
        },
        []
    )

    const handleGenerate = useCallback(async () => {
        setIsGenerating(true)
        try {
            const effectiveBranding: IProposalBranding = branding ?? {
                companyName: 'Insurance Company',
            }

            const blob = await generateProposalPdf({
                groupData,
                plans,
                sections,
                branding: effectiveBranding,
                preparedBy,
            })

            // Trigger download
            const url = URL.createObjectURL(blob)
            const anchor = document.createElement('a')
            anchor.href = url
            anchor.download = buildProposalPdfFilename(groupData.clientName)
            document.body.appendChild(anchor)
            anchor.click()
            document.body.removeChild(anchor)
            URL.revokeObjectURL(url)

            toast.success(
                t(
                    'ghi.proposal.pdfGenerated',
                    'Proposal PDF generated successfully'
                )
            )
            setIsOpen(false)
            logger.info('ProposalPdfButton', 'PDF downloaded', {
                client: groupData.clientName,
            })
        } catch (error) {
            logger.error('ProposalPdfButton', 'PDF generation failed', error)
            toast.error(
                t('ghi.proposal.pdfError', 'Failed to generate proposal PDF')
            )
        } finally {
            setIsGenerating(false)
        }
    }, [groupData, plans, sections, branding, preparedBy, t])

    return (
        <div className="relative" ref={dropdownRef}>
            <Button
                variant="outline"
                size="sm"
                icon={
                    isGenerating ? (
                        <Loader2 className="animate-spin" />
                    ) : (
                        <FileDown />
                    )
                }
                onClick={handleToggle}
                disabled={isGenerating || plans.length === 0}
            >
                {isGenerating
                    ? t('ghi.proposal.generating', 'Generating...')
                    : t('ghi.proposal.downloadProposal', 'Download Proposal')}
            </Button>

            {isOpen && (
                <div
                    className={
                        'absolute right-0 top-full mt-2 z-50 w-80 rounded-xl ' +
                        'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 ' +
                        'shadow-lg dark:shadow-slate-900/30 animate-in fade-in slide-in-from-top-2 duration-200'
                    }
                >
                    <ProposalPdfSectionSelector
                        sections={sections}
                        onSectionsChange={handleSectionsChange}
                        onGenerate={handleGenerate}
                        isGenerating={isGenerating}
                        planCount={plans.length}
                    />
                </div>
            )}
        </div>
    )
}
