import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { Select, type SelectOption } from '../Select'

export interface RHFMultiSelectProps<T extends FieldValues = FieldValues> {
    /** Field name — must match a key in the form schema (stored as comma-separated string) */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /** Options to display in the dropdown */
    options: SelectOption[]
    /** Label text displayed above the select */
    label?: string
    /** Helper text displayed below the select */
    helperText?: string
    /** Show required asterisk on label */
    required?: boolean
    /** Placeholder text */
    placeholder?: string
    /** Whether the select is disabled */
    disabled?: boolean
    /** Size variant */
    size?: 'sm' | 'md'
    /** Separator used to join/split the string value (default: ',') */
    separator?: string
}

/**
 * RHF-controlled multi-select that stores value as a comma-separated string.
 * Auto-connects to the nearest `<FormProvider>`.
 *
 * Wraps the shared Select component with `multiSelect` and `searchable` enabled.
 * Converts between string field value (comma-separated) and array for the Select component.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFMultiSelect
 *     name="visibletoroles"
 *     label="Visible to Roles"
 *     options={roleOptions}
 *     placeholder="Select roles..."
 *   />
 * </FormProvider>
 * ```
 */
export function RHFMultiSelect<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    options,
    label,
    helperText,
    required,
    placeholder,
    disabled,
    size = 'md',
    separator = ',',
}: RHFMultiSelectProps<T>) {
    const { control } = useFormContext<T>()

    const {
        field,
        fieldState: { error },
    } = useController({
        name,
        control,
        rules: rules as RegisterOptions<T, FieldPath<T>>,
        defaultValue,
    })

    // Convert comma-separated string to array for Select
    const selectedValues: string[] = field.value
        ? String(field.value).split(separator).filter(Boolean)
        : []

    return (
        <Select
            label={label}
            helperText={helperText}
            error={error?.message}
            required={required}
            options={options}
            value={selectedValues}
            onChange={(vals) => {
                field.onChange((vals as string[]).join(separator))
            }}
            placeholder={placeholder}
            disabled={disabled}
            multiSelect
            searchable
            size={size}
        />
    )
}
