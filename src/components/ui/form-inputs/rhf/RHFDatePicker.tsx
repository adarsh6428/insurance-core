import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { DatePicker, type DatePickerProps } from '../DatePicker'

export interface RHFDatePickerProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    DatePickerProps,
    'value' | 'onChange' | 'stringValue' | 'onStringChange'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /** When true, field stores a YYYY-MM-DD string instead of a Date object */
    storeAsString?: boolean
}

/**
 * RHF-controlled date picker that auto-connects to the nearest `<FormProvider>`.
 * Wraps the app's custom DatePicker component.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFDatePicker name="birthDate" label="Date of Birth" storeAsString />
 * </FormProvider>
 * ```
 */
export function RHFDatePicker<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    storeAsString,
    ...pickerProps
}: RHFDatePickerProps<T>) {
    const { control } = useFormContext<T>()

    const { field } = useController({
        name,
        control,
        rules: rules as RegisterOptions<T, FieldPath<T>>,
        defaultValue,
    })

    if (storeAsString) {
        return (
            <DatePicker
                {...pickerProps}
                value={null}
                onChange={() => {}}
                stringValue={field.value ?? ''}
                onStringChange={(val) => {
                    field.onChange(val)
                    field.onBlur()
                }}
            />
        )
    }

    return (
        <DatePicker
            {...pickerProps}
            value={field.value ?? null}
            onChange={(date) => {
                field.onChange(date)
                field.onBlur()
            }}
        />
    )
}
