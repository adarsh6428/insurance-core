import type { CheckboxProps } from '@nvest-solutions/common-react-components'
import { Checkbox } from '@nvest-solutions/common-react-components'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

export interface RHFCheckboxProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    CheckboxProps,
    'checked' | 'defaultChecked' | 'onChange' | 'onBlur' | 'name' | 'error'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
}

/**
 * RHF-controlled checkbox that auto-connects to the nearest `<FormProvider>`.
 * Wraps CRC `Checkbox` directly (has built-in label + error display).
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFCheckbox name="agreeToTerms" label="I agree to the terms" />
 *   <RHFCheckbox name="isActive" label="Mark as active" />
 * </FormProvider>
 * ```
 */
export function RHFCheckbox<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    ...checkboxProps
}: RHFCheckboxProps<T>) {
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
        <Checkbox
            {...checkboxProps}
            name={field.name}
            checked={!!field.value}
            onChange={(e) => {
                field.onChange(
                    (e as React.ChangeEvent<HTMLInputElement>).target.checked
                )
                field.onBlur()
            }}
            error={error?.message}
        />
    )
}
