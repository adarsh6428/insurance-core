import type { FormControlProps } from '@nvest-solutions/common-react-components'
import { FormControl } from '@nvest-solutions/common-react-components'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { DatePicker, type DatePickerProps } from '../DatePicker'

export interface RHFDateInputProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    DatePickerProps,
    | 'value'
    | 'onChange'
    | 'stringValue'
    | 'onStringChange'
    | 'label'
    | 'className'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /**
     * When true, the field stores a `YYYY-MM-DD` string instead of a `Date` object.
     * Useful when the form schema expects string dates (e.g., for API payloads).
     */
    storeAsString?: boolean
    /** Label text displayed above the date picker */
    label?: FormControlProps['label']
    /** Helper text displayed below the date picker */
    helperText?: FormControlProps['helperText']
    /** Show required asterisk on label */
    required?: FormControlProps['required']
    /** Full width of parent container */
    fullWidth?: FormControlProps['fullWidth']
    /** Size variant for label and date picker */
    size?: FormControlProps['size']
    /** CSS classes for the outer wrapper (FormControl) */
    className?: string
    /** CSS classes for the date picker trigger button */
    inputClassName?: string
}

/**
 * RHF-controlled date picker that auto-connects to the nearest `<FormProvider>`.
 * Renders CRC FormControl + local DatePicker (outline variant) with consistent styling.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFDateInput name="birthDate" label="Date of Birth" />
 *   <RHFDateInput name="effectiveDate" label="Effective Date" storeAsString required />
 * </FormProvider>
 * ```
 */
export function RHFDateInput<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    storeAsString,
    // FormControl props
    label,
    helperText,
    required,
    fullWidth,
    className,
    // Shared props
    size = 'md',
    disabled,
    // DatePicker-only props
    inputClassName,
    ...datePickerProps
}: RHFDateInputProps<T>) {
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

    if (storeAsString) {
        return (
            <FormControl
                label={label}
                helperText={helperText}
                error={error?.message}
                required={required}
                fullWidth={fullWidth}
                disabled={disabled}
                size={size}
                className={className}
            >
                <DatePicker
                    {...datePickerProps}
                    value={null}
                    onChange={() => {}}
                    stringValue={field.value ?? ''}
                    onStringChange={(val) => {
                        field.onChange(val)
                        field.onBlur()
                    }}
                    size={size}
                    disabled={disabled}
                    triggerClassName={inputClassName}
                />
            </FormControl>
        )
    }

    return (
        <FormControl
            label={label}
            helperText={helperText}
            error={error?.message}
            required={required}
            fullWidth={fullWidth}
            disabled={disabled}
            size={size}
            className={className}
        >
            <DatePicker
                {...datePickerProps}
                value={field.value ?? null}
                onChange={(date) => {
                    field.onChange(date)
                    field.onBlur()
                }}
                size={size}
                disabled={disabled}
                triggerClassName={inputClassName}
            />
        </FormControl>
    )
}
