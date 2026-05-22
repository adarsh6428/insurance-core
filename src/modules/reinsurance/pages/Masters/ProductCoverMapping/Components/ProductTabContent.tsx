/**
 * ProductTabContent - Product tab content for MapRiGroupToProductModal
 * Shows product info and RI Group selection dropdown
 */
import type { SelectOption } from '@/components/ui'
import { Select, SectionLoader } from '@/components/ui'
import type { RIGroup, RiProduct } from '@/types/reinsurance'
import { clsx } from 'clsx'
import {
    AlertTriangle,
    GitBranch,
    Loader2,
    Package,
    Trash2,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { MultiSelectChipsDropdown } from './MultiSelectChipsDropdown'

interface ProductTabContentProps {
    product: RiProduct
    riGroups: RIGroup[]
    isLoadingRiGroups: boolean
    selectedRiGroupId: string
    onRiGroupChange: (value: string) => void
    selectedCessionParameter: string[]
    onCessionParameterChange: (value: string[]) => void
    submitError: string | null
    keywordOptions: SelectOption[]
    hasCustomTabData?: boolean
    onDelete?: () => Promise<void>
    isDeleting?: boolean
    hasExistingMapping?: boolean
}

export const ProductTabContent = ({
    product,
    riGroups,
    isLoadingRiGroups,
    selectedRiGroupId,
    onRiGroupChange,
    selectedCessionParameter,
    onCessionParameterChange,
    submitError,
    keywordOptions,
    hasCustomTabData,
    onDelete,
    isDeleting,
    hasExistingMapping,
}: ProductTabContentProps) => {
    const { t } = useTranslation()
    // Build dropdown options: value = rigroupid, label = groupname & groupcode
    const riGroupOptions: SelectOption[] = riGroups.map((group) => ({
        value: group.id,
        label: `${group.groupName} (${group.groupCode})`,
        description:
            group.groupType === 'PROP' ? 'Proportional' : 'Non-Proportional',
    }))
    // Get selected RI Group for preview
    const selectedRiGroup = riGroups.find((g) => g.id === selectedRiGroupId)

    // If Custom tab has data, show warning and disable inputs
    if (hasCustomTabData) {
        return (
            <div className="space-y-5">
                {/* Warning Message */}
                <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                    <AlertTriangle className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                            {t(
                                'reinsurance.pages.productCoverMapping.customTabHasData',
                                'Custom mappings exist'
                            )}
                        </p>
                        <p className="text-sm text-amber-600 dark:text-amber-300 mt-1">
                            {t(
                                'reinsurance.pages.productCoverMapping.deleteCustomFirst',
                                'Please delete all custom mappings in the Custom tab before adding a product-level mapping.'
                            )}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5">
            {/* Selected Product Info */}
            <div className="flex items-start gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="p-3 bg-violet-100 dark:bg-slate-700 rounded-xl">
                    <Package className="w-6 h-6 text-violet-600 dark:text-violet-400" />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                        {product.productname}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded">
                            {product.productid}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {product.lobName}
                        </span>
                    </div>
                </div>
            </div>

            {/* Cession Parameter Dropdown */}
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t(
                        'reinsurance.pages.productCoverMapping.cessionParameter',
                        'Cession Parameter'
                    )}
                </label>
                <MultiSelectChipsDropdown
                    value={selectedCessionParameter}
                    onChange={onCessionParameterChange}
                    options={keywordOptions}
                    placeholder={t('common.select', 'Select...')}
                />
            </div>

            {/* RI Group Dropdown */}
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t(
                        'reinsurance.pages.productCoverMapping.selectRiGroup',
                        'Select RI Group'
                    )}
                    <span className="text-rose-500 ml-0.5">*</span>
                </label>
                {isLoadingRiGroups ? (
                    <SectionLoader size="md" padding="md" />
                ) : (
                    <Select
                        value={selectedRiGroupId}
                        onChange={(val) => onRiGroupChange(val as string)}
                        options={riGroupOptions}
                        placeholder={t(
                            'reinsurance.pages.productCoverMapping.selectRiGroupPlaceholder',
                            'Select an RI Group...'
                        )}
                        searchable
                        clearable
                        required
                    />
                )}
                {riGroupOptions.length === 0 && !isLoadingRiGroups && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.productCoverMapping.noRiGroupsFound',
                            'No RI Groups found. Please create an RI Group first.'
                        )}
                    </p>
                )}
            </div>
            {/* Selected RI Group Preview */}
            {selectedRiGroupId && selectedRiGroup && (
                <SelectedRiGroupPreview
                    riGroup={selectedRiGroup}
                    onDelete={hasExistingMapping ? onDelete : undefined}
                    isDeleting={isDeleting}
                />
            )}

            {/* Error Message */}
            {submitError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-slate-800 border border-rose-200 dark:border-rose-800">
                    <p className="text-sm text-rose-600 dark:text-rose-400">
                        {submitError}
                    </p>
                </div>
            )}
        </div>
    )
}

// Helper component to show selected RI Group details
const SelectedRiGroupPreview = ({
    riGroup,
    onDelete,
    isDeleting,
}: {
    riGroup: RIGroup
    onDelete?: () => Promise<void>
    isDeleting?: boolean
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'p-4 rounded-xl border-2 border-dashed',
                'border-primary-300 dark:border-primary-700',
                'bg-primary-50 dark:bg-slate-800'
            )}
        >
            <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-100 dark:bg-slate-700 rounded-lg">
                    <GitBranch className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.productCoverMapping.selectedRiGroup',
                            'Selected RI Group'
                        )}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {riGroup.groupName}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-xs text-primary-600 dark:text-primary-400">
                            {riGroup.groupCode}
                        </span>
                        <span
                            className={clsx(
                                'px-1.5 py-0.5 text-xs font-medium rounded',
                                riGroup.groupType === 'PROP'
                                    ? 'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-300'
                                    : 'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-300'
                            )}
                        >
                            {riGroup.groupType === 'PROP'
                                ? 'Proportional'
                                : 'Non-Proportional'}
                        </span>
                    </div>
                </div>
                {/* Delete Button - only shown for existing mappings */}
                {onDelete && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={isDeleting}
                        className={clsx(
                            'p-2 rounded-lg',
                            'text-red-500 dark:text-red-400',
                            'hover:bg-red-100 dark:hover:bg-red-900/30',
                            'disabled:opacity-50 disabled:cursor-not-allowed',
                            'transition-colors'
                        )}
                        title={t('common.delete', 'Delete')}
                    >
                        {isDeleting ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Trash2 className="w-5 h-5" />
                        )}
                    </button>
                )}
            </div>
        </div>
    )
}

export default ProductTabContent
