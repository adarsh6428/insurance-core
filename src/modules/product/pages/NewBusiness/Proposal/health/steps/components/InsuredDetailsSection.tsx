/**
 * InsuredDetailsSection — INSUREDSECTION
 *
 * Layout: GROUPED FORM with sub-section headers
 * Fields organized into logical groups (Personal, Demographics, Contact, Physical)
 * with visual sub-headers and responsive grids per group.
 * Config-driven: reads field metadata from ProductConfig.
 */
import React, { useMemo } from 'react'
import {
    Shield,
    User,
    CalendarDays,
    Phone,
    Ruler,
    Briefcase,
    type LucideIcon,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { ProductKeyword } from '@/services/productConfig'
import { Section } from '../../../../Shared/components'
import type { InsuredSectionProps } from './types'
import {
    GroupHeader,
    FieldRenderer,
    GRID_COLS,
    useEnrichedValues,
    usePersistDefaults,
} from './form-field-shared'

const SECTION_KEY = 'INSUREDSECTION'

/** Keywords already shown in InsuredInfoCard — exclude from form groups */
const INFO_CARD_KEYWORDS = new Set([
    'INSUREDDOB',
    'INSUREDAGE',
    'INSUREDGENDER',
    'INSUREDRELATIONSHIP',
    'INSUREDCATEGORY',
])

// ============ FIELD GROUPS ============

interface FieldGroup {
    key: string
    titleKey: string
    titleDefault: string
    icon: LucideIcon
    keywords: string[]
    columns: 2 | 3 | 4 | 5
}

const FIELD_GROUPS: FieldGroup[] = [
    {
        key: 'personal',
        titleKey: 'proposal.insured.personal',
        titleDefault: 'Personal Information',
        icon: User,
        keywords: [
            'INSUREDTITLE',
            'INSUREDSALUTATION',
            'INSUREDFIRSTNAME',
            'INSUREDMIDDLENAME',
            'INSUREDLASTNAME',
        ],
        columns: 4,
    },
    {
        key: 'demographics',
        titleKey: 'proposal.insured.demographics',
        titleDefault: 'Demographics',
        icon: CalendarDays,
        keywords: [
            'INSUREDDOB',
            'INSUREDAGE',
            'INSUREDGENDER',
            'INSUREDRELATIONSHIP',
            'INSUREDCATEGORY',
            'INSUREDMARITALSTATUS',
        ],
        columns: 3,
    },
    {
        key: 'contact',
        titleKey: 'proposal.insured.contact',
        titleDefault: 'Contact & Identity',
        icon: Phone,
        keywords: ['INSUREDPHONE', 'INSUREDEMAIL', 'INSUREDAADHAAR'],
        columns: 3,
    },
    {
        key: 'physical',
        titleKey: 'proposal.insured.physical',
        titleDefault: 'Physical Details',
        icon: Ruler,
        keywords: [
            'HEIGHTSINFEETS',
            'HEIGHTSININCHES',
            'WEIGHT',
            'BMI',
            'BLOODGROUP',
        ],
        columns: 5,
    },
    {
        key: 'health',
        titleKey: 'proposal.insured.health',
        titleDefault: 'Occupation & Health ID',
        icon: Briefcase,
        keywords: ['INSUREDOCCUPATION', 'ABHAID'],
        columns: 2,
    },
]

// ============ MAIN COMPONENT ============

export const InsuredDetailsSection: React.FC<InsuredSectionProps> = ({
    values,
    onChange,
    errorFields,
    readOnly,
}) => {
    const { t } = useTranslation()
    const { getSectionFields } = useProductConfig()

    const allFields = useMemo(
        () => getSectionFields(SECTION_KEY),
        [getSectionFields]
    )

    const enrichedValues = useEnrichedValues(
        allFields,
        values,
        'INSUREDDETAILS'
    )

    // Persist enriched defaults into the repeater record so they survive save
    usePersistDefaults(
        enrichedValues,
        values,
        allFields,
        onChange,
        'INSUREDDETAILS'
    )

    // Build a keyword → field lookup
    const fieldMap = useMemo(() => {
        const map = new Map<string, ProductKeyword>()
        allFields.forEach((f) => map.set(f.keyword, f))
        return map
    }, [allFields])

    // Collect keywords already in groups
    const groupedKeywords = useMemo(
        () => new Set(FIELD_GROUPS.flatMap((g) => g.keywords)),
        []
    )

    // Remaining fields not in any group (future-proof)
    const ungroupedFields = useMemo(
        () =>
            allFields.filter(
                (f) =>
                    f.parentkeyword === 'INSUREDDETAILS' &&
                    f.keyword !== 'INSUREDDETAILS' &&
                    !groupedKeywords.has(f.keyword)
            ),
        [allFields, groupedKeywords]
    )

    return (
        <Section
            title={t('proposal.sections.INSUREDSECTION', 'Insured Details')}
            subtitle={t(
                'proposal.sections.insuredSubtitle',
                'Personal identity, contact, and physical details'
            )}
            icon={<Shield className="w-5 h-5" />}
            iconColor="text-blue-600 dark:text-blue-400"
            collapsible
        >
            <div className="space-y-5">
                {FIELD_GROUPS.map((group) => {
                    const fields = group.keywords
                        .filter((kw) => !INFO_CARD_KEYWORDS.has(kw))
                        .map((kw) => fieldMap.get(kw))
                        .filter((f): f is ProductKeyword => f !== undefined)
                    if (fields.length === 0) return null

                    return (
                        <div key={group.key}>
                            <GroupHeader
                                icon={group.icon}
                                title={t(group.titleKey, group.titleDefault)}
                            />
                            <div
                                className={clsx(
                                    'grid grid-cols-1 gap-3',
                                    GRID_COLS[group.columns]
                                )}
                            >
                                {fields.map((field) => (
                                    <FieldRenderer
                                        key={field.keyword}
                                        field={field}
                                        value={
                                            enrichedValues[field.keyword] || ''
                                        }
                                        onChange={onChange}
                                        readOnly={readOnly}
                                        hasError={errorFields?.has(
                                            field.keyword
                                        )}
                                    />
                                ))}
                            </div>
                        </div>
                    )
                })}

                {/* Render any ungrouped fields (future config additions) */}
                {ungroupedFields.length > 0 && (
                    <div>
                        <GroupHeader
                            icon={Shield}
                            title={t('proposal.insured.other', 'Other Details')}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {ungroupedFields.map((field) => (
                                <FieldRenderer
                                    key={field.keyword}
                                    field={field}
                                    value={enrichedValues[field.keyword] || ''}
                                    onChange={onChange}
                                    readOnly={readOnly}
                                    hasError={errorFields?.has(field.keyword)}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </Section>
    )
}
