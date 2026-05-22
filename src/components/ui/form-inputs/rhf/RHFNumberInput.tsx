import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { Input } from '../Input'

type InputSize = 'sm' | 'md' | 'lg'

export interface RHFNumberInputProps<T extends FieldValues = FieldValues> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /** Label text displayed above the input */
    label?: string
    /** Placeholder text */
    placeholder?: string
    /** Show required asterisk on label */
    required?: boolean
    /** Disable the input */
    disabled?: boolean
    /** Minimum value */
    min?: number
    /** Maximum value */
    max?: number
    /** Step increment (use 0.01 for decimals, 1 for integers) */
    step?: number
    /** Size variant */
    size?: InputSize
    /** Helper text displayed below the input */
    helperText?: string
    /** Parse as integer instead of float (default: false = float) */
    integer?: boolean
    /** Maximum decimal places allowed (only applies when integer is false) */
    maxDecimals?: number
}

/**
 * RHF-controlled number input that auto-connects to the nearest `<FormProvider>`.
 * Wraps the local Input component with automatic number parsing.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFNumberInput name="rate" label="Rate (%)" min={0} max={100} step={0.01} />
 *   <RHFNumberInput name="noticePeriod" label="Notice Period (days)" integer />
 * </FormProvider>
 * ```
 */
export function RHFNumberInput<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    label,
    placeholder,
    required,
    disabled,
    min,
    max,
    step,
    size = 'sm',
    helperText,
    integer = false,
    maxDecimals,
}: RHFNumberInputProps<T>) {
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

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value

        if (raw === '') {
            field.onChange('' as PathValue<T, FieldPath<T>>)
            return
        }

        // Enforce max decimal places
        if (!integer && maxDecimals !== undefined && raw.includes('.')) {
            const [, decimal] = raw.split('.')
            if (decimal && decimal.length > maxDecimals) return
        }

        const parsed = integer ? parseInt(raw, 10) : parseFloat(raw)

        // Enforce min/max constraints
        if (!isNaN(parsed)) {
            if (max !== undefined && parsed > max) {
                field.onChange(max as PathValue<T, FieldPath<T>>)
                return
            }
            if (min !== undefined && parsed < min) {
                field.onChange(min as PathValue<T, FieldPath<T>>)
                return
            }
        }

        field.onChange(
            (isNaN(parsed) ? '' : parsed) as PathValue<T, FieldPath<T>>
        )
    }

    return (
        <Input
            type="number"
            label={label}
            value={field.value ?? ''}
            onChange={handleChange}
            onBlur={field.onBlur}
            name={field.name}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            min={min}
            max={max}
            step={step}
            size={size}
            helperText={helperText}
            error={error?.message}
        />
    )
}
