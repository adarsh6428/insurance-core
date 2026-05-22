import { FileText, Tag } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { GradientSection } from '@/components/ui/GradientSection'
import { RHFTextInput, RHFTextarea } from '@/components/ui/form-inputs/rhf'
import type { TermsAndConditionsFormData } from '../../schemas/termsAndConditions.schema'

export function DescriptionsTabSection() {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            {/* Additional Descriptions Section */}
            <GradientSection
                icon={FileText}
                color="primary"
                title={t(
                    'config.termsConditions.additionalDescriptions',
                    'Additional Descriptions'
                )}
            >
                <div className="grid grid-cols-1 gap-4">
                    {([2, 3, 4, 5] as const).map((n) => (
                        <RHFTextarea<TermsAndConditionsFormData>
                            key={n}
                            name={`description${n}`}
                            label={`${t('config.termsConditions.description', 'Description')} ${n}`}
                            rows={2}
                            placeholder={`${t('config.termsConditions.additionalDescription', 'Additional description')} ${n}`}
                        />
                    ))}
                </div>
            </GradientSection>

            {/* Categories Section */}
            <GradientSection
                icon={Tag}
                color="emerald"
                title={t('config.termsConditions.categories', 'Categories')}
            >
                <div className="grid grid-cols-2 gap-4">
                    {([1, 2, 3, 4, 5] as const).map((n) => (
                        <RHFTextInput<TermsAndConditionsFormData>
                            key={n}
                            name={`category${n}`}
                            label={`${t('config.termsConditions.category', 'Category')} ${n}`}
                            placeholder={`${t('config.termsConditions.category', 'Category')} ${n}`}
                            size="sm"
                        />
                    ))}
                </div>
            </GradientSection>
        </div>
    )
}
