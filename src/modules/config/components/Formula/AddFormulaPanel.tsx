import { Pencil, Plus } from 'lucide-react'
import React from 'react'

import { SlidePanel } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type { IAddFormulaPanelProps } from '@/modules/config/types'

import { AddFormulaForm } from './AddFormulaForm'

export type { IAddFormulaPanelProps } from '@/modules/config/types'

// ============================================================================
// Component
// ============================================================================

export const AddFormulaPanel: React.FC<IAddFormulaPanelProps> = React.memo(
    ({
        isOpen,
        onClose,
        editFormulaId,
        isEditMode,
        productId,
        apiParams,
        activeTab,
        existingFormula,
        formulasgroupid,
    }) => {
        const { t } = useTranslation()

        return (
            <SlidePanel
                isOpen={isOpen}
                onClose={onClose}
                title={
                    isEditMode
                        ? t('formula.editFormula', 'Edit Formula')
                        : t('formula.addFormula', 'Add Formula')
                }
                headerIcon={
                    isEditMode ? (
                        <Pencil className="w-4 h-4" />
                    ) : (
                        <Plus className="w-4 h-4" />
                    )
                }
                size="full"
                position="right"
                animation="slide-right"
            >
                <AddFormulaForm
                    editFormulaId={editFormulaId}
                    isEditMode={isEditMode}
                    productId={productId}
                    apiParams={apiParams}
                    activeTab={activeTab}
                    existingFormula={existingFormula}
                    formulasgroupid={formulasgroupid}
                    onClose={onClose}
                />
            </SlidePanel>
        )
    }
)

AddFormulaPanel.displayName = 'AddFormulaPanel'
