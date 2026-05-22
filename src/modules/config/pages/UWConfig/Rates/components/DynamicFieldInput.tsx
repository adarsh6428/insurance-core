import {
    RHFTextInput,
    RHFNumberInput,
    RHFDropdown,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'

import type { DynamicField } from '../../../../types/UW/UWAddRow.types'

export function DynamicFieldInput({
    field,
    name,
    disabled,
}: {
    field: DynamicField
    name: string
    disabled: boolean
}) {
    const isFieldDisabled = disabled || field.isDisabled

    switch (field.controlType) {
        case 'Number':
            return (
                <RHFNumberInput
                    name={name}
                    label={field.label}
                    size="sm"
                    disabled={isFieldDisabled}
                    step={field.fieldType === 'decimal' ? 0.01 : 1}
                />
            )

        case 'Dropdown':
            return (
                <RHFDropdown
                    name={name}
                    label={field.label}
                    size="sm"
                    disabled={isFieldDisabled}
                    placeholder={`Select ${field.label}`}
                    options={field.options}
                />
            )

        case 'Date':
        case 'DOB':
            return (
                <RHFDateInput
                    name={name}
                    label={field.label}
                    size="sm"
                    disabled={isFieldDisabled}
                    storeAsString
                />
            )

        case 'Text':
        default:
            return (
                <RHFTextInput
                    name={name}
                    label={field.label}
                    size="sm"
                    disabled={isFieldDisabled}
                />
            )
    }
}
