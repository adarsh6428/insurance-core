/**
 * ConfigModal - Product configuration settings
 * Allows configuration of proposal saving and cession timing
 */
import { useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Save, Settings, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { RiProduct } from '@/types/reinsurance'

// ============================================================================
// Types
// ============================================================================

interface ConfigModalProps {
    isOpen: boolean
    product: RiProduct | null
    onClose: () => void
    onSave?: (config: ProductConfig) => void
}

export interface ProductConfig {
    saveProposalForEnquiry: boolean
    cessionTiming: 'PRE_ISSUANCE' | 'POST_ISSUANCE'
}

// ============================================================================
// Main Component
// ============================================================================

export function ConfigModal({
    isOpen,
    product,
    onClose,
    onSave,
}: ConfigModalProps) {
    const { t } = useTranslation()
    const [config, setConfig] = useState<ProductConfig>({
        saveProposalForEnquiry: false,
        cessionTiming: 'PRE_ISSUANCE',
    })

    useEffect(() => {
        if (isOpen && product) {
            // Reset to defaults when modal opens
            setConfig({
                saveProposalForEnquiry: false,
                cessionTiming: 'PRE_ISSUANCE',
            })
        }
    }, [isOpen, product])

    const handleSave = () => {
        onSave?.(config)
        onClose()
    }

    if (!product) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex flex-col gap-1">
                    <span>Product Configuration</span>
                    <div className="text-sm font-normal text-slate-700 dark:text-slate-300">
                        {product.productname}{' '}
                        <span className="font-mono font-medium text-slate-600 dark:text-slate-400">
                            ({product.productid})
                        </span>
                    </div>
                </div>
            }
            icon={<Settings className="w-5 h-5" />}
            size="lg"
        >
            <div className="space-y-6">
                {/* Question 1: Save Proposal for Enquiry */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                    <label className="text-sm font-medium text-slate-900 dark:text-white block mb-3">
                        Save Proposal for Enquiry?
                    </label>
                    <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="saveProposal"
                                checked={config.saveProposalForEnquiry === true}
                                onChange={() =>
                                    setConfig({
                                        ...config,
                                        saveProposalForEnquiry: true,
                                    })
                                }
                                className="w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                Yes
                            </span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="saveProposal"
                                checked={
                                    config.saveProposalForEnquiry === false
                                }
                                onChange={() =>
                                    setConfig({
                                        ...config,
                                        saveProposalForEnquiry: false,
                                    })
                                }
                                className="w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                No
                            </span>
                        </label>
                    </div>
                </div>

                {/* Question 2: Calculate Cession Timing */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                    <label className="text-sm font-medium text-slate-900 dark:text-white block mb-3">
                        Calculate Cession
                    </label>
                    <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="cessionTiming"
                                checked={
                                    config.cessionTiming === 'PRE_ISSUANCE'
                                }
                                onChange={() =>
                                    setConfig({
                                        ...config,
                                        cessionTiming: 'PRE_ISSUANCE',
                                    })
                                }
                                className="w-4 h-4 text-purple-600 focus:ring-2 focus:ring-purple-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                Pre Issuance
                            </span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="cessionTiming"
                                checked={
                                    config.cessionTiming === 'POST_ISSUANCE'
                                }
                                onChange={() =>
                                    setConfig({
                                        ...config,
                                        cessionTiming: 'POST_ISSUANCE',
                                    })
                                }
                                className="w-4 h-4 text-purple-600 focus:ring-2 focus:ring-purple-500"
                            />
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                Post Issuance
                            </span>
                        </label>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                <Button variant="outline" onClick={onClose} icon={<X />}>
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button variant="primary" onClick={handleSave} icon={<Save />}>
                    {t('common.save', 'Save')}
                </Button>
            </div>
        </Modal>
    )
}

export default ConfigModal
