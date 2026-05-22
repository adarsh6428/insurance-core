/**
 * ProposerDetailsSection — PROPOSERSECTION
 *
 * Layout: GROUPED FORM with sub-section headers (same pattern as InsuredDetailsSection)
 * Fields organized into logical groups (Personal, Demographics, Contact, Identity, Financial, Other)
 * with visual sub-headers and responsive grids per group.
 * Config-driven: reads field metadata from ProductConfig.
 */
import React, { useMemo } from 'react'
import {
    User,
    CalendarDays,
    CreditCard,
    Briefcase,
    type LucideIcon,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { ProductKeyword } from '@/services/productConfig'
import type { InsuredSectionProps } from './types'
import {
    GroupHeader,
    FieldRenderer,
    GRID_COLS,
    useEnrichedValues,
    usePersistDefaults,
} from './form-field-shared'

const SECTION_KEY = 'PROPOSERSECTION'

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
        titleKey: 'proposal.proposer.personal',
        titleDefault: 'Personal Information',
        icon: User,
        keywords: [
            'PROPOSERTITLE',
            'PROPOSERFIRSTNAME',
            'PROPOSERMIDDLENAME',
            'PROPOSERLASTNAME',
        ],
        columns: 4,
    },
    {
        key: 'demographics',
        titleKey: 'proposal.proposer.demographics',
        titleDefault: 'Demographics & Contact',
        icon: CalendarDays,
        keywords: [
            'PROPOSERDOB',
            'PROPOSERGENDER',
            'PROPOSERMARITALSTATUS',
            'PROPOSERPHONE',
        ],
        columns: 4,
    },
    {
        key: 'identity',
        titleKey: 'proposal.proposer.identity',
        titleDefault: 'Contact & Identity',
        icon: CreditCard,
        keywords: [
            'PROPOSEREMAIL',
            'PROPOSERPANNUM',
            'PROPOSERAADHAAR',
            'PROPANNUALINCOME',
        ],
        columns: 4,
    },
    {
        key: 'occupation',
        titleKey: 'proposal.proposer.occupation',
        titleDefault: 'Occupation & Compliance',
        icon: Briefcase,
        keywords: [
            'PROPOCCUPATION',
            'PROPCOMPANYNAME',
            'PROPOSERNATIONALITY',
            'PROPOSERISPEP',
        ],
        columns: 4,
    },
]

// ============ MAIN COMPONENT ============

export const ProposerDetailsSection: React.FC<InsuredSectionProps> = ({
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

    // parentkeyword for proposer section fields is null in DB
    const enrichedValues = useEnrichedValues(allFields, values, null)
    usePersistDefaults(enrichedValues, values, allFields, onChange, null)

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
                (f) => !f.parentkeyword && !groupedKeywords.has(f.keyword)
            ),
        [allFields, groupedKeywords]
    )

    return (
        <div className="space-y-5">
            {FIELD_GROUPS.map((group) => {
                const fields = group.keywords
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
                                    value={enrichedValues[field.keyword] || ''}
                                    onChange={onChange}
                                    readOnly={readOnly}
                                    hasError={errorFields?.has(field.keyword)}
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
                        icon={User}
                        title={t(
                            'proposal.proposer.otherDetails',
                            'Other Details'
                        )}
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
    )
}
