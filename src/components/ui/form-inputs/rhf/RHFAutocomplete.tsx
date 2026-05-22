import type {
    FormControlProps,
    AutocompleteProps,
} from '@nvest-solutions/common-react-components'
import {
    FormControl,
    Autocomplete,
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

export interface RHFAutocompleteProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    AutocompleteProps,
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
    /** Label text displayed above the autocomplete */
    label?: FormControlProps['label']
    /** Helper text displayed below the autocomplete */
    helperText?: FormControlProps['helperText']
    /** Show required asterisk on label */
    required?: FormControlProps['required']
    /** Full width of parent container */
    fullWidth?: FormControlProps['fullWidth']
    /** Size variant for label and autocomplete */
    size?: FormControlProps['size']
    /** CSS classes for the outer wrapper (FormControl) */
    className?: string
    /** CSS classes for the inner autocomplete element */
    inputClassName?: string
}

/**
 * RHF-controlled autocomplete that auto-connects to the nearest `<FormProvider>`.
 * Renders CRC FormControl + CRC Autocomplete with consistent styling overrides.
 *
 * For **static option lists** with client-side filtering.
 * For paginated/server-side search, use `GenericAutocomplete` instead.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFAutocomplete
 *     name="currency"
 *     label="Currency"
 *     options={currencyOptions}
 *     placeholder="Search currency..."
 *     noResultsText="No currencies found"
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFAutocomplete<T extends FieldValues = FieldValues>({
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
    // Autocomplete-only props
    inputClassName,
    ...autocompleteProps
}: RHFAutocompleteProps<T>) {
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
            <Autocomplete
                {...autocompleteProps}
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
