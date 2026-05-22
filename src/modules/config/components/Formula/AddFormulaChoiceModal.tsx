import { Plus, FileEdit } from 'lucide-react'
import React from 'react'

import { ActionCard } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import type { IAddFormulaChoiceModalProps } from '@/modules/config/types'

// ============================================================================
// Component
// ============================================================================

export const AddFormulaChoiceModal: React.FC<IAddFormulaChoiceModalProps> =
    React.memo(
        ({ isOpen, onClose, onStartFromScratch, onSelectFromTemplates }) => {
            const { t } = useTranslation()

            return (
                <Modal
                    isOpen={isOpen}
                    onClose={onClose}
                    title={t(
                        'config.formula.howToAddFormula',
                        'How do you want to add new formula?'
                    )}
                    icon={
                        <Plus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    }
                    size="sm"
                    closeOnBackdropClick
                >
                    <div className="p-5 space-y-3">
                        <ActionCard
                            title={t(
                                'config.formula.startFromScratch',
                                'Start from scratch'
                            )}
                            icon={<Plus className="w-5 h-5" />}
                            onClick={onStartFromScratch}
                            accentColor="emerald"
                        />
                        <ActionCard
                            title={t(
                                'config.formula.selectFromTemplates',
                                'Select from templates'
                            )}
                            icon={<FileEdit className="w-5 h-5" />}
                            onClick={onSelectFromTemplates}
                            accentColor="teal"
                        />
                    </div>
                </Modal>
            )
        }
    )

AddFormulaChoiceModal.displayName = 'AddFormulaChoiceModal'
