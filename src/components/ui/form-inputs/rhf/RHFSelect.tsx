import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { Select, type SelectProps, type SelectValue } from '../Select'

export interface RHFSelectProps<
    T extends FieldValues = FieldValues,
> extends Omit<SelectProps, 'value' | 'onChange' | 'name' | 'error'> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /** Callback fired after the field value is updated — use for side-effects like auto-filling related fields */
    onAfterChange?: (value: SelectValue | SelectValue[]) => void
}

/**
 * RHF-controlled select that auto-connects to the nearest `<FormProvider>`.
 * Wraps the app's custom Select component.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFSelect
 *     name="status"
 *     label="Status"
 *     options={statusOptions}
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFSelect<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    onAfterChange,
    ...selectProps
}: RHFSelectProps<T>) {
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

    return (
        <Select
            {...selectProps}
            name={field.name}
            value={field.value ?? ''}
            onChange={(val) => {
                field.onChange(val)
                field.onBlur()
                onAfterChange?.(val)
            }}
            error={error?.message}
        />
    )
}
