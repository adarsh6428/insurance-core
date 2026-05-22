/**
 * EncryptionDetailsSidePanel - Side panel for managing encryption details
 * Uses EditableConfigTable for column-driven inline editing
 */

import { SlidePanel } from '@/components/ui/SlidePanel'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { EditableConfigTable } from './EditableConfigTable'
import type {
    EditableColumn,
    EncryptionDetailsSidePanelProps,
} from '../../../types/apiConfig/apiConfig.types'
import { useEncryptionDetails } from '../hooks/useEncryptionDetails'

export function EncryptionDetailsSidePanel({
    isOpen,
    onClose,
}: EncryptionDetailsSidePanelProps) {
    const {
        t,
        rows,
        isLoading,
        handleFieldChange,
        handleAddRow,
        handleDeleteRow,
        handleDiscardRow,
        handleSaveRow,
    } = useEncryptionDetails(isOpen)

    const columns: EditableColumn[] = [
        {
            key: 'encryptionCode',
            header: t('config.apiConfig.encryptionCode', 'Encryption Code'),
            type: 'input',
            placeholder: t(
                'config.apiConfig.encryptionCodePlaceholder',
                'Enter code'
            ),
        },
        {
            key: 'encryptionMethod',
            header: t('config.apiConfig.encryptionMethod', 'Encryption Method'),
            type: 'input',
            placeholder: t(
                'config.apiConfig.encryptionMethodPlaceholder',
                'Enter method'
            ),
        },
        {
            key: 'encryptionParam',
            header: t('config.apiConfig.encryptionParam', 'Encryption Param'),
            type: 'textarea',
            placeholder: t(
                'config.apiConfig.encryptionParamPlaceholder',
                'Enter param / PEM / JSON'
            ),
        },
    ]

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.apiConfig.encryptionDetails',
                'Encryption Details'
            )}
            size="full"
            className="!w-full md:!w-[70vw]"
        >
            {isLoading ? (
                <SectionLoader />
            ) : (
                <EditableConfigTable
                    columns={columns}
                    rows={rows}
                    onFieldChange={handleFieldChange}
                    onAddRow={handleAddRow}
                    onDeleteRow={handleDeleteRow}
                    onDiscardRow={handleDiscardRow}
                    onSaveRow={handleSaveRow}
                />
            )}
        </SlidePanel>
    )
}
