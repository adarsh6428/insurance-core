/**
 * MappingActionMenu Component
 * Single button to open unified mapping modal with 3 tabs
 */
import { FolderKanban } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'

interface MappingActionMenuProps {
    onMapping: () => void
}

export function MappingActionMenu({ onMapping }: MappingActionMenuProps) {
    const { t } = useTranslation()

    return (
        <button
            onClick={onMapping}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/30 rounded-lg transition-colors"
        >
            <FolderKanban className="w-4 h-4" />
            {t('reinsurance.reinsuranceProduct.mapping', 'Mapping')}
        </button>
    )
}

export default MappingActionMenu
