/**
 * SourceDetailsSection - Shared source type selection with conditional fields
 * Used by: SaveReceipt, SavePayout, PaymentStep
 *
 * Core logic:
 * - Source is mandatory
 * - Branch Code shows when DIRECT is selected
 * - Intermediary ID shows when IM is selected
 *
 * Client apps can override via overridable() to customize visibility/mandatory rules
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    MapPin,
    Building2,
    Hash,
    Users,
    Globe,
    Landmark,
    Smartphone,
    type LucideIcon,
} from 'lucide-react'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { Input } from '@/components/ui/form-inputs/Input'
import { AutocompleteInput } from '@/components/ui/form-inputs/AutocompleteInput'
import { InlineSelectionField } from '@/components/ui/form-inputs/InlineSelectionField'
import { SOURCE_TYPE_COLORS } from '@/constants/entityColors'
import { overridable } from '@/lib/overridable'
import type { KeywordOption } from '@/services/masterKeywordService'

// Icon mapping for source types
export const SOURCE_TYPE_ICONS: Record<string, LucideIcon> = {
    DIRECT: Building2,
    IM: Users,
    ONLINE: Globe,
    BANK: Landmark,
    DIGITAL: Smartphone,
}

export interface SourceDetailsData {
    source: string
    branchcode: string
    intermediaryid: string
}

export interface SourceDetailsSectionProps {
    formData: SourceDetailsData
    onFieldChange: (field: string, value: string) => void
    sourceOptions: KeywordOption[]
    errors: Record<string, string>
    isFieldEditable?: (field: string) => boolean
    /** Section title override */
    title?: string
    /** Section subtitle override */
    subtitle?: string
    /** Translation key prefix for descriptions */
    translationPrefix?: string
}

const SourceDetailsSectionComponent: React.FC<SourceDetailsSectionProps> = ({
    formData,
    onFieldChange,
    sourceOptions,
    errors,
    isFieldEditable = () => true,
    title,
    subtitle,
    translationPrefix = 'receipts',
}) => {
    const { t } = useTranslation()
    const canEditSource = isFieldEditable('source')

    const selectedOption = sourceOptions.find(
        (s) => s.value === formData.source
    )
    const selectedDescription = formData.source
        ? (selectedOption?.metadata?.description as string) ||
          t(
              `${translationPrefix}.sourceTypeDesc.${formData.source}`,
              t(`receipts.sourceTypeDesc.${formData.source}`, '')
          )
        : undefined

    const showBranchCode = formData.source === 'DIRECT'
    const showIntermediaryId = formData.source === 'IM'

    return (
        <TrackedFormSection
            sectionId="source-details"
            icon={<MapPin />}
            title={title || t('common.sourceDetails', 'Source Details')}
            subtitle={
                subtitle ||
                t('common.sourceDetailsDesc', 'Where did this originate?')
            }
            theme="amber"
        >
            <InlineSelectionField
                name="source"
                required
                value={formData.source}
                onChange={(value) =>
                    canEditSource && onFieldChange('source', value)
                }
                options={sourceOptions}
                icons={SOURCE_TYPE_ICONS}
                colors={SOURCE_TYPE_COLORS}
                error={errors.source}
                selectedDescription={selectedDescription}
                gridCols={4}
                disabled={!canEditSource}
            />

            {(showBranchCode || showIntermediaryId) && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {showBranchCode && (
                            <Input
                                name="branchcode"
                                label={t('common.branchCode', 'Branch Code')}
                                required={isFieldEditable('branchcode')}
                                value={formData.branchcode}
                                onChange={(e) =>
                                    isFieldEditable('branchcode') &&
                                    onFieldChange('branchcode', e.target.value)
                                }
                                placeholder={t(
                                    'common.branchCodePlaceholder',
                                    'e.g., BR001'
                                )}
                                leftIcon={<Building2 />}
                                error={errors.branchcode}
                                locked={!isFieldEditable('branchcode')}
                            />
                        )}

                        {showIntermediaryId && (
                            <AutocompleteInput
                                name="intermediaryid"
                                label={t(
                                    'common.intermediaryId',
                                    'Intermediary ID'
                                )}
                                required={isFieldEditable('intermediaryid')}
                                value={formData.intermediaryid}
                                onChange={(value) =>
                                    isFieldEditable('intermediaryid') &&
                                    onFieldChange('intermediaryid', value)
                                }
                                searchField="userid"
                                valueField="userid"
                                roleCode="AGNT"
                                placeholder={t(
                                    'common.intermediaryIdPlaceholder',
                                    'Select intermediary'
                                )}
                                icon={<Hash />}
                                error={errors.intermediaryid}
                                disabled={!isFieldEditable('intermediaryid')}
                                readOnly={!isFieldEditable('intermediaryid')}
                            />
                        )}
                    </div>
                </div>
            )}
        </TrackedFormSection>
    )
}

// Export base component for client overrides
export { SourceDetailsSectionComponent }

// Make overridable for client customization
export const SourceDetailsSection = overridable(
    'SourceDetailsSection',
    SourceDetailsSectionComponent
)
