/**
 * PayeeSection - Payee type selection and details
 * Uses InlineSelectionField for consistent selection UX
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    User,
    Search,
    UserCircle,
    Briefcase,
    Building2,
    Landmark,
    Users,
    Shield,
    Scale,
    GraduationCap,
    SearchCheck,
    Store,
    UserCheck,
    type LucideIcon,
} from 'lucide-react'
import { Input } from '@/components/ui'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { InlineSelectionField } from '@/modules/banking/components/shared'
import { PAYEE_TYPE_COLORS } from '@/modules/banking/constants/entityColors'
import type { PayoutFormData } from './schema'
import type { KeywordOption } from '@/services/masterKeywordService'

// Icon mapping for payee types (codes from PAYEETYPE master keyword)
const PAYEE_TYPE_ICONS: Record<string, LucideIcon> = {
    FINC: Landmark, // Financier
    JNTP: Users, // Joint Payee
    SVPR: Briefcase, // Service Provider
    CORT: Scale, // Court
    CNFM: Shield, // Consumer Forum
    CLMNT: UserCheck, // Claimant
    MACT: Building2, // MACT
    EXWT: SearchCheck, // Expert Witness
    ADVT: GraduationCap, // Advocate
    INAS: Search, // Internal Assessor
    FRDS: SearchCheck, // Fraud Investigator
    PRTN: Store, // Partner
}

interface PayeeSectionProps {
    payeeTypes: KeywordOption[]
}

export const PayeeSection: React.FC<PayeeSectionProps> = ({ payeeTypes }) => {
    const { t } = useTranslation()
    const {
        watch,
        setValue,
        formState: { errors },
    } = useFormContext<PayoutFormData>()

    const payeetype = watch('payeetype')
    const payeeid = watch('payeeid')
    const payeename = watch('payeename')

    return (
        <TrackedFormSection
            sectionId="payout-payee"
            icon={<User />}
            title={t('payouts.payeeInformation', 'Payee Information')}
            subtitle={t(
                'payouts.payeeInformationDesc',
                'Who will receive the payment'
            )}
            theme="amber"
        >
            <InlineSelectionField
                name="payeetype"
                required
                value={payeetype}
                onChange={(value) => setValue('payeetype', value)}
                options={payeeTypes}
                icons={PAYEE_TYPE_ICONS}
                fallbackIcon={User}
                colors={PAYEE_TYPE_COLORS}
                error={errors.payeetype?.message}
                selectedDescription={t(
                    'payouts.selectedPayeeType',
                    'Selected payee type'
                )}
                gridCols={5}
            >
                {/* Detail Fields */}
                <div className="flex items-center gap-2 mb-3">
                    <Search className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t('payouts.enterPayeeDetails', 'Enter Payee Details')}
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <Input
                        name="payeeid"
                        label={t('payouts.payeeId', 'Payee ID')}
                        required
                        value={payeeid}
                        onChange={(e) => setValue('payeeid', e.target.value)}
                        placeholder={t(
                            'payouts.payeeIdPlaceholder',
                            'Search or enter ID'
                        )}
                        leftIcon={<Search />}
                        error={errors.payeeid?.message}
                        spellCheck={false}
                    />

                    <Input
                        name="payeename"
                        label={t('payouts.payeeName', 'Payee Name')}
                        required
                        value={payeename}
                        onChange={(e) => setValue('payeename', e.target.value)}
                        placeholder={t(
                            'payouts.payeeNamePlaceholder',
                            'Full name'
                        )}
                        leftIcon={<UserCircle />}
                        error={errors.payeename?.message}
                    />
                </div>
            </InlineSelectionField>
        </TrackedFormSection>
    )
}

export default PayeeSection
