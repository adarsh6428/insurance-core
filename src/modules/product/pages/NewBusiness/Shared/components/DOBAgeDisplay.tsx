/**
 * DOBAgeDisplay - Shows calculated age below DOB date fields
 * Shared by DynamicField and DynamicSectionRenderer
 *
 * Detection: keywordtype === 'DOB' OR (keywordtype === 'Date' && keyworddatatype === 'DOB')
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { calculateAge } from '../utils/validation'

interface DOBAgeDisplayProps {
    /** Field metadata - needs keywordtype and keyworddatatype */
    field: { keywordtype?: string; keyworddatatype?: string }
    /** Date value in yyyy-MM-dd format */
    value: string
}

/** Check if a field is a DOB field based on metadata */
export function isDOBField(field: {
    keywordtype?: string
    keyworddatatype?: string
}): boolean {
    return field.keywordtype === 'DOB' || field.keyworddatatype === 'DOB'
}

/**
 * Renders "X years" below a DOB date input when age > 0
 * Returns null for non-DOB fields or when age can't be calculated
 */
export const DOBAgeDisplay: React.FC<DOBAgeDisplayProps> = React.memo(
    ({ field, value }) => {
        const { t } = useTranslation()

        if (!isDOBField(field) || !value) return null

        const age = calculateAge(value)
        if (age <= 0) return null

        return (
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t('dynamicField.ageYears', { age })}
            </div>
        )
    }
)

DOBAgeDisplay.displayName = 'DOBAgeDisplay'
