import type {
    FormControlProps,
    TextareaProps,
} from '@nvest-solutions/common-react-components'
import { FormControl, Textarea } from '@nvest-solutions/common-react-components'
import { clsx } from 'clsx'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

export interface RHFTextareaProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    TextareaProps,
    | 'value'
    | 'onChange'
    | 'onBlur'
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
    /**
     * Transform input value on every change.
     * Receives the raw string from the textarea, returns the transformed value to store.
     */
    transform?: (value: string) => string
    /** Label text displayed above the textarea */
    label?: FormControlProps['label']
    /** Helper text displayed below the textarea */
    helperText?: FormControlProps['helperText']
    /** Show required asterisk on label */
    required?: FormControlProps['required']
    /** Full width of parent container */
    fullWidth?: FormControlProps['fullWidth']
    /** Size variant for label and textarea */
    size?: FormControlProps['size']
    /** CSS classes for the outer wrapper (FormControl) */
    className?: string
    /** CSS classes for the inner textarea element */
    inputClassName?: string
}

/**
 * RHF-controlled textarea that auto-connects to the nearest `<FormProvider>`.
 * Renders CRC FormControl + CRC Textarea with consistent styling overrides.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFTextarea
 *     name="description"
 *     label="Description"
 *     rows={4}
 *     autoResize
 *     showCount
 *     maxLength={500}
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFTextarea<T extends FieldValues = FieldValues>({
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
    // Textarea-only props
    inputClassName,
    ...textareaProps
}: RHFTextareaProps<T>) {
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

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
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
            <Textarea
                {...textareaProps}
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
                    // Hover border
                    'hover:border-primary-300! dark:hover:border-primary-500!',
                    // Focus — kill library ring, use border color change only
                    'focus-within:ring-0! focus-within:ring-offset-0!',
                    'focus-within:outline-hidden!',
                    'focus-within:border-primary-400! dark:focus-within:border-primary-500!',
                    // Placeholder
                    '[&_textarea]:placeholder:text-slate-400! dark:[&_textarea]:placeholder:text-slate-500!',
                    // Consumer overrides
                    inputClassName
                )}
                aria-invalid={error ? true : undefined}
            />
        </FormControl>
    )
}
