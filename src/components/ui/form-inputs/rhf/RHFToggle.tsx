import type { ToggleProps } from '@nvest-solutions/common-react-components'
import { Toggle } from '@nvest-solutions/common-react-components'
import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

export interface RHFToggleProps<
    T extends FieldValues = FieldValues,
> extends Omit<
    ToggleProps,
    'checked' | 'defaultChecked' | 'onChange' | 'onBlur' | 'name' | 'error'
> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
}

/**
 * RHF-controlled toggle switch that auto-connects to the nearest `<FormProvider>`.
 * Wraps CRC `Toggle` directly (has built-in label + error display).
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFToggle name="enableNotifications" label="Enable email notifications" />
 *   <RHFToggle name="isActive" label="Active" description="Toggle to activate" />
 * </FormProvider>
 * ```
 */
export function RHFToggle<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    ...toggleProps
}: RHFToggleProps<T>) {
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
        <Toggle
            {...toggleProps}
            name={field.name}
            checked={!!field.value}
            onChange={(checked) => {
                field.onChange(checked)
                field.onBlur()
            }}
            error={error?.message}
        />
    )
}
