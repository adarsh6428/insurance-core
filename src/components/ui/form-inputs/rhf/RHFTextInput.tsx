import type {
    FormControlProps,
    TextFieldProps,
} from '@nvest-solutions/common-react-components'
import {
    FormControl,
    TextField,
} from '@nvest-solutions/common-react-components'
import { clsx } from 'clsx'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

export interface RHFTextInputProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    TextFieldProps,
    'value' | 'onChange' | 'onBlur' | 'error' | 'name' | 'className' | 'size'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /**
     * Transform input value on every change.
     * Receives the raw string from the input, returns the transformed value to store.
     *
     * @example
     * // Uppercase
     * transform={(v) => v.toUpperCase()}
     *
     * // Alpha-numeric only
     * transform={(v) => v.replace(/[^a-zA-Z0-9]/g, '')}
     *
     * // PAN format: uppercase alphanumeric, max 10 chars
     * transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}
     */
    transform?: (value: string) => string
    /** Label text displayed above the input */
    label?: FormControlProps['label']
    /** Helper text displayed below the input */
    helperText?: FormControlProps['helperText']
    /** Show required asterisk on label */
    required?: FormControlProps['required']
    /** Full width of parent container */
    fullWidth?: FormControlProps['fullWidth']
    /** Size variant for label and input */
    size?: FormControlProps['size']
    /** CSS classes for the outer wrapper (FormControl) */
    className?: string
    /** CSS classes for the inner input element (TextField) */
    inputClassName?: string
}

/**
 * RHF-controlled text input that auto-connects to the nearest `<FormProvider>`.
 * Renders CRC FormControl + CRC TextField with consistent styling overrides.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFTextInput name="firstName" label="First Name" required />
 *   <RHFTextInput name="email" label="Email" fieldType="email" required />
 *   <RHFTextInput
 *     name="pan"
 *     label="PAN Number"
 *     transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFTextInput<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    transform,
    // FormControl props
    label,
    helperText,
    required,
    fullWidth,
    className,
    // Shared props
    size = 'md',
    disabled,
    id,
    // TextField-only props
    inputClassName,
    ...textFieldProps
}: RHFTextInputProps<T>) {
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
        field.onChange(transform ? transform(raw) : raw)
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
            id={id}
            className={className}
        >
            <TextField
                {...textFieldProps}
                name={field.name}
                value={field.value ?? ''}
                onChange={handleChange}
                onBlur={field.onBlur}
                size={size}
                disabled={disabled}
                className={clsx(
                    // Structure
                    'shadow-xs rounded-lg!',
                    // Border
                    'border-slate-200! dark:border-slate-600!',
                    // Background
                    'bg-white/80! dark:bg-slate-800!',
                    // Text color
                    '[&_input]:text-slate-900! dark:[&_input]:text-slate-100!',
                    // Hover border
                    'hover:border-primary-300! dark:hover:border-primary-500!',
                    // Focus — kill library ring, use border color change only
                    'focus-within:ring-0! focus-within:ring-offset-0!',
                    'focus-within:outline-hidden!',
                    'focus-within:border-primary-400! dark:focus-within:border-primary-500!',
                    // Icon/adornment color
                    '[&>span]:text-slate-400 [&:focus-within>span]:text-primary-500',
                    // Placeholder
                    '[&_input]:placeholder:text-slate-400! dark:[&_input]:placeholder:text-slate-500!',
                    // Consumer overrides
                    inputClassName
                )}
                aria-invalid={error ? true : undefined}
            />
        </FormControl>
    )
}
