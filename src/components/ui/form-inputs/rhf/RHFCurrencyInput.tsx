import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { CurrencyInput, type CurrencyInputProps } from '../CurrencyInput'

export interface RHFCurrencyInputProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    CurrencyInputProps,
    'value' | 'onChange' | 'name' | 'error' | 'ref'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
}

/**
 * RHF-controlled currency input that auto-connects to the nearest `<FormProvider>`.
 * Wraps the app's custom CurrencyInput component.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFCurrencyInput
 *     name="premiumAmount"
 *     label="Premium Amount"
 *     currency="INR"
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFCurrencyInput<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    ...currencyProps
}: RHFCurrencyInputProps<T>) {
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
        <CurrencyInput
            {...currencyProps}
            ref={field.ref}
            name={field.name}
            value={field.value ?? ''}
            onChange={(val) => {
                field.onChange(val)
                field.onBlur()
            }}
            error={error?.message}
        />
    )
}
