import type { RadioProps } from '@nvest-solutions/common-react-components'
import { Radio } from '@nvest-solutions/common-react-components'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

export interface RHFRadioProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    RadioProps,
    'value' | 'defaultValue' | 'onChange' | 'name' | 'error'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
}

/**
 * RHF-controlled radio group that auto-connects to the nearest `<FormProvider>`.
 * Wraps CRC `Radio` directly (has built-in label + error display).
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFRadio
 *     name="gender"
 *     label="Gender"
 *     options={[
 *       { value: 'M', label: 'Male' },
 *       { value: 'F', label: 'Female' },
 *       { value: 'O', label: 'Other' },
 *     ]}
 *     orientation="horizontal"
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFRadio<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    ...radioProps
}: RHFRadioProps<T>) {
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
        <Radio
            {...radioProps}
            name={field.name}
            value={field.value ?? ''}
            onChange={(value) => {
                field.onChange(value)
                field.onBlur() // trigger validation immediately on selection
            }}
            error={error?.message}
        />
    )
}
