/**
 * InsuredInfoCard — Read-only summary of quote-phase insured identity data
 * Shows name, DOB/age, gender, relationship, category in a compact grid
 * Resolves List-type field values to display labels from config
 */
import React, { useMemo } from 'react'
import { User } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { calculateAge } from '../../../../Shared/utils/validation'
import type { RepeaterRecord } from '../../../../Shared/components'

const SUMMARY_KEYWORDS = [
    'INSUREDFIRSTNAME',
    'INSUREDLASTNAME',
    'INSUREDDOB',
    'INSUREDAGE',
    'INSUREDGENDER',
    'INSUREDRELATIONSHIP',
    'INSUREDCATEGORY',
] as const

const NAME_SKIP = new Set([
    'INSUREDFIRSTNAME',
    'INSUREDLASTNAME',
    'INSUREDNAME',
])

export const InsuredInfoCard: React.FC<{ record: RepeaterRecord }> = ({
    record,
}) => {
    const { t } = useTranslation()
    const { config, getKeywordOptions } = useProductConfig()

    const fields = useMemo(() => {
        if (!config) return []
        const result: { label: string; value: string }[] = []

        // Build full name
        const fullName =
            `${record.INSUREDFIRSTNAME || ''} ${record.INSUREDLASTNAME || ''}`.trim() ||
            String(record.INSUREDNAME || '')
        if (fullName) {
            result.push({ label: t('common.name', 'Name'), value: fullName })
        }

        SUMMARY_KEYWORDS.forEach((kw) => {
            if (NAME_SKIP.has(kw)) return
            const rawValue = record[kw]
            if (!rawValue) return

            const fieldConfig = config.keywords.find((k) => k.keyword === kw)
            const label = fieldConfig?.keywordcaption || kw

            if (kw === 'INSUREDDOB') {
                result.push({ label, value: String(rawValue) })
                const age = calculateAge(String(rawValue))
                if (age > 0) {
                    result.push({
                        label: t('common.age', 'Age'),
                        value: `${age} years`,
                    })
                }
                return
            }
            if (kw === 'INSUREDAGE' && record.INSUREDDOB) return

            if (
                fieldConfig?.keywordtype === 'List' ||
                fieldConfig?.keyworddatatype === 'List'
            ) {
                const options = getKeywordOptions(kw)
                const match = options.find(
                    (o) => o.keywordvalue === String(rawValue)
                )
                result.push({
                    label,
                    value: match?.keyworddisplay || String(rawValue),
                })
                return
            }

            result.push({ label, value: String(rawValue) })
        })

        return result
    }, [config, record, t, getKeywordOptions])

    if (fields.length === 0) return null

    return (
        <div className="relative overflow-hidden rounded-xl border border-primary-200/60 dark:border-slate-700 bg-gradient-to-r from-primary-50/80 via-white to-primary-50/40 dark:from-slate-800/90 dark:via-slate-800 dark:to-slate-800/90">
            {/* Subtle left accent */}
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary-400 to-primary-600 dark:from-primary-500 dark:to-primary-700" />

            <div className="flex items-center gap-2 px-4 pt-3 pb-2">
                <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                    <User className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                </div>
                <span className="text-xs font-semibold tracking-wide text-primary-700 dark:text-primary-300 uppercase">
                    {t('proposal.insuredInfo', 'Member Information')}
                </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-4 gap-y-2 px-4 pb-3">
                {fields.map((field) => (
                    <div key={field.label} className="min-w-0">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {field.label}
                        </p>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {field.value}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    )
}
