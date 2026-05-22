/**
 * PolicyInsuredsTab — Insured members tab for health LOB policies.
 * Reads INSUREDDETAILS array from modalpoint.inputparam and renders
 * each insured as a card with personal + nominee details.
 */
import React, { useMemo } from 'react'
import {
    Users,
    User,
    Heart,
    Phone,
    MapPin,
    type LucideIcon,
} from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { DataEmptyState } from '@/components/ui'
import { InfoItem } from '@/components/ui/InfoItem'
import { useTranslation } from '@/context/LanguageContext'
import { useFormatDate } from '@/utils/formatters'
import type { PolicyDetail } from '@/types/policy.types'
import { Section } from './PolicySection'

type TFn = ReturnType<typeof useTranslation>['t']
type FormatDateFn = ReturnType<typeof useFormatDate>

// ============ TYPES ============

interface InsuredMember {
    id: string
    relationship: string
    displayRelationship: string
    gender: string
    displayGender: string
    category: string
    displayCategory: string
    age: number
    dob: string
    nominee?: NomineeAppointee
    appointee?: NomineeAppointee
    /** All raw fields for future extensibility */
    raw: Record<string, unknown>
}

interface NomineeAppointee {
    name: string
    relationship: string
    age: string
    dob: string
    phone: string
    address: string
    share: string
}

// ============ FIELD DISPLAY MAPS ============

const RELATIONSHIP_ICONS: Record<string, LucideIcon> = {
    SELF: User,
    SPOUSE: Heart,
    CHILD: Users,
    PARENT: Users,
    FATHER: Users,
    MOTHER: Users,
}

// ============ MAIN COMPONENT ============

interface PolicyInsuredsTabProps {
    policy: PolicyDetail
    t: TFn
}

export const PolicyInsuredsTab: React.FC<PolicyInsuredsTabProps> = ({
    policy,
    t,
}) => {
    const formatDatePref = useFormatDate()

    const insuredMembers = useMemo(
        () => parseInsuredDetails(policy.modalpoint?.inputparam),
        [policy.modalpoint?.inputparam]
    )

    if (insuredMembers.length === 0) {
        return (
            <DataEmptyState
                icon={Users}
                title={t('policies.noInsuredsTitle', 'No Insured Members')}
                message={t(
                    'policies.noInsureds',
                    'No insured member details available for this policy'
                )}
            />
        )
    }

    return (
        <Section
            icon={Users}
            iconColor="text-violet-600 dark:text-violet-400"
            iconBg="bg-violet-50 dark:bg-slate-700"
            title={t('policies.tabs.insureds', 'Insured Members')}
            subtitle={t(
                'policies.insuredsDesc',
                'Members covered under this policy'
            )}
            count={insuredMembers.length}
        >
            <div className="space-y-3">
                {insuredMembers.map((member, idx) => (
                    <InsuredCard
                        key={member.id}
                        member={member}
                        index={idx}
                        t={t}
                        formatDatePref={formatDatePref}
                    />
                ))}
            </div>
        </Section>
    )
}

// ============ INSURED CARD ============

const InsuredCard: React.FC<{
    member: InsuredMember
    index: number
    t: TFn
    formatDatePref: FormatDateFn
}> = ({ member, index, t, formatDatePref }) => {
    const RelIcon =
        RELATIONSHIP_ICONS[member.relationship.toUpperCase()] || User
    const isSelf = member.relationship.toUpperCase() === 'SELF'

    return (
        <div
            className={`
                rounded-xl border overflow-hidden transition-all duration-200
                ${
                    isSelf
                        ? 'border-primary-200 dark:border-primary-700/60 bg-primary-50/20 dark:bg-primary-950/10'
                        : 'border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800/60'
                }
            `}
        >
            {/* Header */}
            <div
                className={`flex items-center gap-3 px-4 py-3 ${
                    isSelf
                        ? 'bg-primary-50/50 dark:bg-primary-900/20'
                        : 'bg-slate-50/50 dark:bg-slate-800/40'
                }`}
            >
                <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelf
                            ? 'bg-primary-100 dark:bg-primary-800/50'
                            : 'bg-slate-100 dark:bg-slate-700'
                    }`}
                >
                    <RelIcon
                        className={`w-4.5 h-4.5 ${
                            isSelf
                                ? 'text-primary-600 dark:text-primary-400'
                                : 'text-slate-500 dark:text-slate-400'
                        }`}
                    />
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {t('policies.insuredMember', 'Insured Member')}{' '}
                            {index + 1}
                        </h4>
                        <StatusBadge
                            status={member.relationship}
                            label={member.displayRelationship}
                            variant={isSelf ? 'primary' : 'default'}
                        />
                        <StatusBadge
                            status={member.category}
                            label={member.displayCategory}
                            variant="secondary"
                        />
                    </div>
                </div>
            </div>

            {/* Body */}
            <div className="px-4 py-3 space-y-4">
                {/* Insured details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3">
                    <InfoItem
                        label={t('policies.relationship', 'Relationship')}
                        value={member.displayRelationship}
                    />
                    <InfoItem
                        label={t('policies.gender', 'Gender')}
                        value={member.displayGender}
                    />
                    <InfoItem
                        label={t('policies.age', 'Age')}
                        value={
                            member.age > 0
                                ? `${member.age} ${t('common.years', 'years')}`
                                : '—'
                        }
                    />
                    <InfoItem
                        label={t('policies.dob', 'Date of Birth')}
                        value={formatDatePref(member.dob)}
                    />
                </div>

                {/* Nominee section */}
                {member.nominee && (
                    <PersonSection
                        person={member.nominee}
                        icon={Heart}
                        iconColor="text-rose-500 dark:text-rose-400"
                        title={t('policies.nominee', 'Nominee')}
                        t={t}
                        formatDatePref={formatDatePref}
                    />
                )}

                {/* Appointee section (when nominee is a minor) */}
                {member.appointee && (
                    <PersonSection
                        person={member.appointee}
                        icon={User}
                        iconColor="text-amber-500 dark:text-amber-400"
                        title={t('policies.appointee', 'Appointee')}
                        t={t}
                        formatDatePref={formatDatePref}
                    />
                )}
            </div>
        </div>
    )
}

// ============ PERSON SECTION (Nominee / Appointee) ============

const PersonSection: React.FC<{
    person: NomineeAppointee
    icon: LucideIcon
    iconColor: string
    title: string
    t: TFn
    formatDatePref: FormatDateFn
}> = ({ person, icon: Icon, iconColor, title, t, formatDatePref }) => (
    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/40">
        <div className="flex items-center gap-2 mb-2.5">
            <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {title}
            </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3">
            <InfoItem label={t('policies.name', 'Name')} value={person.name} />
            <InfoItem
                label={t('policies.relationship', 'Relationship')}
                value={person.relationship}
            />
            {person.age && (
                <InfoItem
                    label={t('policies.age', 'Age')}
                    value={`${person.age} ${t('common.years', 'years')}`}
                />
            )}
            {person.dob && (
                <InfoItem
                    label={t('policies.dob', 'Date of Birth')}
                    value={formatDatePref(person.dob)}
                />
            )}
            {person.phone && (
                <InfoItem
                    label={t('policies.phone', 'Phone')}
                    value={
                        <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {person.phone}
                        </span>
                    }
                />
            )}
            {person.share && (
                <InfoItem
                    label={t('policies.share', 'Share %')}
                    value={`${person.share}%`}
                />
            )}
            {person.address && (
                <div className="col-span-2">
                    <InfoItem
                        label={t('policies.address', 'Address')}
                        value={
                            <span className="flex items-start gap-1">
                                <MapPin className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                                {person.address}
                            </span>
                        }
                    />
                </div>
            )}
        </div>
    </div>
)

// ============ DATA PARSER ============

/**
 * Parse INSUREDDETAILS from modalpoint.inputparam.
 *
 * Nominee data lives in two places:
 * 1. Inline in the insured record (NOMINEENAME, NOMINEEAGE, etc.)
 * 2. Separate keyed array: `NOMINEEDETAILS:<insuredId>` → [{...}]
 *
 * We merge both — the separate array takes precedence when present.
 */
function parseInsuredDetails(
    inputparam?: Record<string, unknown>
): InsuredMember[] {
    if (!inputparam) return []

    const insuredArr = inputparam['INSUREDDETAILS'] as
        | Record<string, unknown>[]
        | undefined
    if (!Array.isArray(insuredArr) || insuredArr.length === 0) return []

    return insuredArr.map((raw) => {
        const insuredId = String(raw['id'] ?? raw['ID'] ?? '')

        // Look up separate NOMINEEDETAILS:<id> array
        const nomineeKey = `NOMINEEDETAILS:${insuredId}`
        const nomineeArr = inputparam[nomineeKey] as
            | Record<string, unknown>[]
            | undefined
        const nomineeRaw =
            Array.isArray(nomineeArr) && nomineeArr.length > 0
                ? nomineeArr[0]
                : null

        // Merge: separate nominee record > inline nominee fields
        const nominee = parsePersonRecord(nomineeRaw, raw, 'NOMINEE')

        // Look up separate APPOINTEEDETAILS:<id> array
        const appointeeKey = `APPOINTEEDETAILS:${insuredId}`
        const appointeeArr = inputparam[appointeeKey] as
            | Record<string, unknown>[]
            | undefined
        const appointeeRaw =
            Array.isArray(appointeeArr) && appointeeArr.length > 0
                ? appointeeArr[0]
                : null
        const appointee = parsePersonRecord(appointeeRaw, null, 'APPOINTEE')

        return {
            id: insuredId || String(Math.random()),
            relationship: String(raw['INSUREDRELATIONSHIP'] ?? ''),
            displayRelationship: String(
                raw['DISPLAY_INSUREDRELATIONSHIP'] ??
                    raw['INSUREDRELATIONSHIP'] ??
                    '—'
            ),
            gender: String(raw['INSUREDGENDER'] ?? ''),
            displayGender: String(
                raw['DISPLAY_INSUREDGENDER'] ?? raw['INSUREDGENDER'] ?? '—'
            ),
            category: String(raw['INSUREDCATEGORY'] ?? ''),
            displayCategory: String(
                raw['DISPLAY_INSUREDCATEGORY'] ?? raw['INSUREDCATEGORY'] ?? '—'
            ),
            age: Number(raw['INSUREDAGE'] ?? 0),
            dob: String(raw['INSUREDDOB'] ?? ''),
            nominee,
            appointee,
            raw: raw as Record<string, unknown>,
        }
    })
}

/** Extract person fields (nominee/appointee) from a record, with fallback */
function parsePersonRecord(
    primary: Record<string, unknown> | null,
    fallback: Record<string, unknown> | null,
    prefix: string
): NomineeAppointee | undefined {
    const get = (field: string): unknown =>
        primary?.[`${prefix}${field}`] ?? fallback?.[`${prefix}${field}`]

    const name = get('NAME')
    if (!name) return undefined

    return {
        name: String(name),
        relationship: String(get('RELATIONSHIP') ?? '—'),
        age: String(get('AGE') ?? ''),
        dob: String(get('DOB') ?? ''),
        phone: String(get('PHONE') ?? ''),
        address: String(get('ADDRESS') ?? ''),
        share: String(get('SHARE') ?? ''),
    }
}
