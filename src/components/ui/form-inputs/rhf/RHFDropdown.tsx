import type {
    FormControlProps,
    DropdownProps,
} from '@nvest-solutions/common-react-components'
import { FormControl, Dropdown } from '@nvest-solutions/common-react-components'
import { clsx } from 'clsx'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

export interface RHFDropdownProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    DropdownProps,
    | 'value'
    | 'onChange'
    | 'error'
    | 'name'
    | 'defaultValue'
    | 'className'
    | 'size'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /** Label text displayed above the dropdown */
    label?: FormControlProps['label']
    /** Helper text displayed below the dropdown */
    helperText?: FormControlProps['helperText']
    /** Show required asterisk on label */
    required?: FormControlProps['required']
    /** Full width of parent container */
    fullWidth?: FormControlProps['fullWidth']
    /** Size variant for label and dropdown */
    size?: FormControlProps['size']
    /** CSS classes for the outer wrapper (FormControl) */
    className?: string
    /** CSS classes for the inner dropdown element */
    inputClassName?: string
}

/**
 * RHF-controlled dropdown that auto-connects to the nearest `<FormProvider>`.
 * Renders CRC FormControl + CRC Dropdown with consistent styling overrides.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFDropdown
 *     name="payoutsource"
 *     label="Payout Source"
 *     options={sourceOptions}
 *     placeholder="Select source"
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFDropdown<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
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
    // Dropdown-only props
    inputClassName,
    ...dropdownProps
}: RHFDropdownProps<T>) {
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
            <Dropdown
                {...dropdownProps}
                value={field.value ?? ''}
                onChange={(value) => {
                    field.onChange(value)
                    field.onBlur() // trigger validation immediately on selection
                }}
                size={size}
                disabled={disabled}
                className={clsx(
                    // Structure
                    'shadow-xs rounded-lg!',
                    // Border
                    'border-slate-200! dark:border-slate-600!',
                    // Background
                    'bg-white/80! dark:bg-slate-800!',
                    // Hover border
                    'hover:border-primary-300! dark:hover:border-primary-500!',
                    // Focus — kill library ring, use border color change only
                    'focus-within:ring-0! focus-within:ring-offset-0!',
                    'focus-within:outline-hidden!',
                    'focus-within:border-primary-400! dark:focus-within:border-primary-500!',
                    // Consumer overrides
                    inputClassName
                )}
                aria-invalid={error ? true : undefined}
            />
        </FormControl>
    )
}
