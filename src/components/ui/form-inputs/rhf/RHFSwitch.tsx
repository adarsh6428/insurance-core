import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'
import { Switch } from '../Switch'

type SwitchComponentProps = React.ComponentProps<typeof Switch>

export interface RHFSwitchProps<
    T extends FieldValues = FieldValues,
> extends Omit<SwitchComponentProps, 'checked' | 'onChange' | 'name'> {
    /** Field name — must match a key in the form schema */
    name: FieldPath<T>
    /** Validation rules (alternative to schema-level validation via Zod resolver) */
    rules?: RegisterOptions<T>
    /** Default value for the field */
    defaultValue?: PathValue<T, FieldPath<T>>
}

/**
 * RHF-controlled switch that auto-connects to the nearest `<FormProvider>`.
 * Wraps the app's custom Switch component.
 *
 * Must be rendered inside a `<FormProvider {...form}>` wrapper.
 *
 * @example
 * ```tsx
 * <FormProvider {...form}>
 *   <RHFSwitch name="isActive" label="Active" />
 * </FormProvider>
 * ```
 */
export function RHFSwitch<T extends FieldValues = FieldValues>({
    name,
    rules,
    defaultValue,
    ...switchProps
}: RHFSwitchProps<T>) {
    const { control } = useFormContext<T>()

    const { field } = useController({
        name,
        control,
        rules: rules as RegisterOptions<T, FieldPath<T>>,
        defaultValue,
    })

    return (
        <Switch
            {...switchProps}
            name={field.name}
            checked={!!field.value}
            onChange={(checked) => {
                field.onChange(checked)
                field.onBlur()
            }}
        />
    )
}
