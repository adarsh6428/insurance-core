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
import {
    SearchableSelect,
    type SearchableSelectOption,
} from '../SearchableSelect'

export interface RHFSearchableSelectProps<T extends FieldValues = FieldValues> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
    /** Options to display in the dropdown */
    options: SearchableSelectOption[]
    /** Label text displayed above the select */
    label?: FormControlProps['label']
    /** Helper text displayed below the select */
    helperText?: FormControlProps['helperText']
    /** Show required asterisk on label */
    required?: FormControlProps['required']
    /** Full width of parent container */
    fullWidth?: FormControlProps['fullWidth']
    /** Size variant for label and select */
    size?: FormControlProps['size']
    /** CSS classes for the outer wrapper (FormControl) */
    className?: string
    /** Placeholder text */
    placeholder?: string
    /** Search placeholder text */
    searchPlaceholder?: string
    /** Whether the select is disabled */
    disabled?: boolean
    /** Whether the data is loading */
    isLoading?: boolean
    /** Whether there are more items to load */
    hasMore?: boolean
    /** Callback when more items should be loaded */
    onLoadMore?: () => void
    /** Callback when search term changes */
    onSearch?: (search: string) => void
    /** When true, allows free-text entry not in the options list */
    creatable?: boolean
}

/**
 * RHF-controlled searchable select that auto-connects to the nearest `<FormProvider>`.
 * Renders CRC FormControl + local SearchableSelect with consistent label/error handling.
 *
 * For searchable dropdowns with optional infinite scroll and async search.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFSearchableSelect
 *     name="keywordsection"
 *     label="Keyword Section"
 *     options={sectionOptions}
 *     placeholder="Select keyword section"
 *     onSearch={handleSearch}
 *     required
 *   />
 * </FormProvider>
 * ```
 */
export function RHFSearchableSelect<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    options,
    // FormControl props
    label,
    helperText,
    required,
    fullWidth,
    className,
    // Shared props
    size = 'md',
    disabled,
    // SearchableSelect-only props
    placeholder,
    searchPlaceholder,
    isLoading,
    hasMore,
    onLoadMore,
    onSearch,
    creatable,
}: RHFSearchableSelectProps<T>) {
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
            className={className}
        >
            <SearchableSelect
                value={field.value ?? ''}
                onChange={(value) => {
                    field.onChange(value)
                    field.onBlur()
                }}
                options={options}
                placeholder={placeholder}
                searchPlaceholder={searchPlaceholder}
                size={size}
                disabled={disabled}
                isLoading={isLoading}
                hasMore={hasMore}
                onLoadMore={onLoadMore}
                onSearch={onSearch}
                creatable={creatable}
            />
        </FormControl>
    )
}
