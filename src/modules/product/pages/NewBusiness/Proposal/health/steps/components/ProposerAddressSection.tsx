/**
 * ProposerAddressSection — PROPOSERADDRESSSECTION
 *
 * Layout: Two address sub-sections — Permanent Address and Communication Address
 * with a "Same as Permanent" toggle. When enabled, communication fields are
 * auto-copied from permanent address and shown read-only.
 * Config-driven: reads field metadata from ProductConfig.
 */
import React, { useCallback, useMemo } from 'react'
import { MapPin, Home, Mail, Copy, Check } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { ProductKeyword } from '@/services/productConfig'
import type { InsuredSectionProps } from './types'
import {
    GroupHeader,
    FieldRenderer,
    useEnrichedValues,
    usePersistDefaults,
} from './form-field-shared'

const SECTION_KEY = 'PROPOSERADDRESSSECTION'
const TOGGLE_KEYWORD = 'PROPCOMMSAMEASPERMADD'

/** Mapping: permanent keyword → communication keyword */
const PERM_TO_COMM: Record<string, string> = {
    PROPADDRESSLINE1: 'PROPCOMMADDRESSLINE1',
    PROPADDRESSLINE2: 'PROPCOMMADDRESSLINE2',
    PROPADDRESSLINE3: 'PROPCOMMLANDMARK',
    PROPOSERPINCODE: 'PROPCOMMPINCODE',
    PROPCITY: 'PROPCOMMCITY',
    PROPSTATE: 'PROPCOMMSTATE',
    PROPCOUNTRY: 'PROPCOMMCOUNTRY',
}

/** Permanent address keyword order */
const PERM_KEYWORDS = [
    'PROPADDRESSLINE1',
    'PROPADDRESSLINE2',
    'PROPADDRESSLINE3',
    'PROPOSERPINCODE',
    'PROPCITY',
    'PROPSTATE',
    'PROPCOUNTRY',
]

/** Communication address keyword order */
const COMM_KEYWORDS = [
    'PROPCOMMADDRESSLINE1',
    'PROPCOMMADDRESSLINE2',
    'PROPCOMMLANDMARK',
    'PROPCOMMPINCODE',
    'PROPCOMMCITY',
    'PROPCOMMSTATE',
    'PROPCOMMCOUNTRY',
]

// ============ ADDRESS GRID ============

interface AddressGridProps {
    fields: ProductKeyword[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    errorFields?: Set<string>
}

const AddressGrid: React.FC<AddressGridProps> = ({
    fields,
    values,
    onChange,
    readOnly,
    errorFields,
}) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {fields.map((field) => (
            <FieldRenderer
                key={field.keyword}
                field={field}
                value={values[field.keyword] || ''}
                onChange={onChange}
                readOnly={readOnly}
                hasError={errorFields?.has(field.keyword)}
            />
        ))}
    </div>
)

// ============ MAIN COMPONENT ============

export const ProposerAddressSection: React.FC<InsuredSectionProps> = ({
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

    const enrichedValues = useEnrichedValues(allFields, values, null)
    usePersistDefaults(enrichedValues, values, allFields, onChange, null)

    // Build a keyword → field lookup
    const fieldMap = useMemo(() => {
        const map = new Map<string, ProductKeyword>()
        allFields.forEach((f) => map.set(f.keyword, f))
        return map
    }, [allFields])

    // Resolve field arrays from keyword lists
    const permFields = useMemo(
        () =>
            PERM_KEYWORDS.map((kw) => fieldMap.get(kw)).filter(
                (f): f is ProductKeyword => f !== undefined
            ),
        [fieldMap]
    )

    const commFields = useMemo(
        () =>
            COMM_KEYWORDS.map((kw) => fieldMap.get(kw)).filter(
                (f): f is ProductKeyword => f !== undefined
            ),
        [fieldMap]
    )

    // Toggle state
    const isSameAsPermanent = enrichedValues[TOGGLE_KEYWORD] === 'Y'

    // Handle toggle change — copy permanent → communication when enabling
    const handleToggle = useCallback(
        (checked: boolean) => {
            onChange(TOGGLE_KEYWORD, checked ? 'Y' : 'N')

            if (checked) {
                // Copy permanent address values to communication fields
                for (const [permKey, commKey] of Object.entries(PERM_TO_COMM)) {
                    const val = enrichedValues[permKey] || ''
                    onChange(commKey, val)
                }
            }
        },
        [onChange, enrichedValues]
    )

    // When permanent address changes and toggle is on, sync to communication
    const handlePermanentChange = useCallback(
        (keyword: string, value: string) => {
            onChange(keyword, value)

            // Auto-sync to communication if "same as permanent" is on
            if (isSameAsPermanent && PERM_TO_COMM[keyword]) {
                onChange(PERM_TO_COMM[keyword], value)
            }
        },
        [onChange, isSameAsPermanent]
    )

    // Ungrouped fields (future additions not in perm/comm lists)
    const knownKeywords = useMemo(
        () => new Set([...PERM_KEYWORDS, ...COMM_KEYWORDS, TOGGLE_KEYWORD]),
        []
    )
    const ungroupedFields = useMemo(
        () =>
            allFields.filter(
                (f) => !f.parentkeyword && !knownKeywords.has(f.keyword)
            ),
        [allFields, knownKeywords]
    )

    return (
        <div className="space-y-5">
            {/* ── Permanent Address ── */}
            <div>
                <GroupHeader
                    icon={Home}
                    title={t('proposal.address.permanent', 'Permanent Address')}
                />
                <AddressGrid
                    fields={permFields}
                    values={enrichedValues}
                    onChange={handlePermanentChange}
                    readOnly={readOnly}
                    errorFields={errorFields}
                />
            </div>

            {/* ── Same as Permanent Toggle ── */}
            {commFields.length > 0 && !readOnly && (
                <label
                    className={clsx(
                        'flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all duration-200',
                        'select-none',
                        isSameAsPermanent
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                            : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    )}
                >
                    <div
                        className={clsx(
                            'flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all duration-200',
                            isSameAsPermanent
                                ? 'bg-emerald-500 dark:bg-emerald-600 border-emerald-500 dark:border-emerald-600'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        )}
                    >
                        {isSameAsPermanent && (
                            <Check className="w-3.5 h-3.5 text-white" />
                        )}
                    </div>
                    <input
                        type="checkbox"
                        checked={isSameAsPermanent}
                        onChange={(e) => handleToggle(e.target.checked)}
                        className="sr-only"
                    />
                    <Copy
                        className={clsx(
                            'w-4 h-4 shrink-0',
                            isSameAsPermanent
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    />
                    <div>
                        <span
                            className={clsx(
                                'text-sm font-medium',
                                isSameAsPermanent
                                    ? 'text-emerald-800 dark:text-emerald-200'
                                    : 'text-slate-700 dark:text-slate-300'
                            )}
                        >
                            {t(
                                'proposal.address.sameAsPermanent',
                                'Communication address same as permanent'
                            )}
                        </span>
                        <p
                            className={clsx(
                                'text-xs mt-0.5',
                                isSameAsPermanent
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-400 dark:text-slate-500'
                            )}
                        >
                            {isSameAsPermanent
                                ? t(
                                      'proposal.address.sameAsPermanentActive',
                                      'Communication address fields are auto-filled from permanent address'
                                  )
                                : t(
                                      'proposal.address.sameAsPermanentHint',
                                      'Enable to copy permanent address to communication address'
                                  )}
                        </p>
                    </div>
                </label>
            )}

            {/* ── Communication Address ── */}
            {commFields.length > 0 && (
                <div>
                    <GroupHeader
                        icon={Mail}
                        title={t(
                            'proposal.address.communication',
                            'Communication Address'
                        )}
                    />

                    {/* Read-only mode: show synced badge */}
                    {readOnly && isSameAsPermanent ? (
                        <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40">
                            <Check className="w-4 h-4 text-emerald-500" />
                            <span className="text-sm text-emerald-700 dark:text-emerald-300">
                                {t(
                                    'proposal.address.sameAsPermanentLabel',
                                    'Same as permanent address'
                                )}
                            </span>
                        </div>
                    ) : (
                        <AddressGrid
                            fields={commFields}
                            values={enrichedValues}
                            onChange={onChange}
                            readOnly={readOnly || isSameAsPermanent}
                            errorFields={errorFields}
                        />
                    )}
                </div>
            )}

            {/* Render any ungrouped fields (future config additions) */}
            {ungroupedFields.length > 0 && (
                <div>
                    <GroupHeader
                        icon={MapPin}
                        title={t(
                            'proposal.address.otherDetails',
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
