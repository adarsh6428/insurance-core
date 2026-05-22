/**
 * RefundPayeeSection - Payee type selection and details
 * Uses InlineSelectionField for consistent selection UX
 */
import React from 'react'
import { useController } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Search,
    User,
    Briefcase,
    Building2,
    Landmark,
    Users,
    Pencil,
    CheckCircle2,
    type LucideIcon,
} from 'lucide-react'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { InlineSelectionField } from '@/modules/banking/components/shared'
import { PAYEE_TYPE_COLORS } from './constants'
import type { RefundFormData } from './schemas/refund.schema'
import type { KeywordOption } from '@/services/masterKeywordService'

const PAYEE_TYPE_ICONS: Record<string, LucideIcon> = {
    CUST: User,
    AGNT: Briefcase,
    REIN: Building2,
    FNCO: Landmark,
    VEND: Building2,
    BENE: User,
    APPO: User,
    NOMI: User,
    OTHR: Users,
}

interface RefundPayeeSectionProps {
    payeeTypes: KeywordOption[]
    isAutoPopulated?: boolean
    onClearAutoPopulated?: () => void
}

export const RefundPayeeSection: React.FC<RefundPayeeSectionProps> = ({
    payeeTypes,
    isAutoPopulated = false,
    onClearAutoPopulated,
}) => {
    const { t } = useTranslation()

    const {
        field: payeeTypeField,
        fieldState: { error: payeeTypeError },
    } = useController<RefundFormData, 'payeetype'>({ name: 'payeetype' })

    return (
        <TrackedFormSection
            sectionId="refund-payee"
            icon={<Search />}
            title={t('refunds.payeeInformation', 'Payee Information')}
            subtitle={t(
                'refunds.payeeInformationDesc',
                'Who will receive the refund'
            )}
            theme="amber"
            className="animate-fade-in animate-delay-3"
        >
            {isAutoPopulated && (
                <div className="flex items-center justify-between mb-3 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-slate-700 border border-emerald-200 dark:border-emerald-800">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            {t(
                                'refunds.fetchedFromSource',
                                'Fetched from source'
                            )}
                        </span>
                    </div>
                    {onClearAutoPopulated && (
                        <button
                            type="button"
                            onClick={onClearAutoPopulated}
                            className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white transition-colors"
                        >
                            <Pencil className="w-3 h-3" />
                            {t('refunds.editManually', 'Edit manually')}
                        </button>
                    )}
                </div>
            )}
            <InlineSelectionField
                name="payeetype"
                required
                value={payeeTypeField.value}
                onChange={(value) => {
                    if (!isAutoPopulated) payeeTypeField.onChange(value)
                }}
                options={payeeTypes}
                icons={PAYEE_TYPE_ICONS}
                colors={PAYEE_TYPE_COLORS}
                error={payeeTypeError?.message}
                selectedDescription={t(
                    'refunds.selectedPayeeType',
                    'Selected payee type'
                )}
                gridCols={4}
                disabled={isAutoPopulated}
            >
                <div className="flex items-center gap-2 mb-3">
                    <Search className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t('refunds.enterPayeeDetails', 'Enter Payee Details')}
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <RHFTextInput
                        name="payeeid"
                        label={t('refunds.payeeId', 'Payee ID')}
                        required
                        placeholder={t(
                            'refunds.payeeIdPlaceholder',
                            'Search or enter ID'
                        )}
                        startAdornment={<Search className="w-4 h-4" />}
                        disabled={isAutoPopulated}
                    />
                    <RHFTextInput
                        name="payeename"
                        label={t('refunds.payeeName', 'Payee Name')}
                        required
                        placeholder={t(
                            'refunds.payeeNamePlaceholder',
                            'Full name'
                        )}
                        startAdornment={<User className="w-4 h-4" />}
                        disabled={isAutoPopulated}
                    />
                </div>
            </InlineSelectionField>
        </TrackedFormSection>
    )
}

export default RefundPayeeSection
