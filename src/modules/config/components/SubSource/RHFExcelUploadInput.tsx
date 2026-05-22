import {
    useController,
    useFormContext,
    type FieldPath,
    type FieldValues,
    type PathValue,
    type RegisterOptions,
} from 'react-hook-form'

import { ExcelUploadInput } from './ExcelUploadInput'

interface RHFExcelUploadInputProps<T extends FieldValues = FieldValues> {
    name: FieldPath<T>
    displayLabel: string
    rules?: RegisterOptions<T>
    defaultValue?: PathValue<T, FieldPath<T>>
}

export function RHFExcelUploadInput<T extends FieldValues = FieldValues>({
    name,
    displayLabel,
    rules,
    defaultValue,
}: RHFExcelUploadInputProps<T>) {
    const { control } = useFormContext<T>()

    const { field } = useController({
        name,
        control,
        rules: rules as RegisterOptions<T, FieldPath<T>>,
        defaultValue,
    })

    return (
        <ExcelUploadInput
            name={name}
            displayLabel={displayLabel}
            value={field.value ?? ''}
            onChange={(val) => {
                field.onChange(val)
                field.onBlur()
            }}
        />
    )
}
