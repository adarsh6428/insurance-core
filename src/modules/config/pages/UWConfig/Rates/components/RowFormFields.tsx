import type { DynamicField } from '../../../../types/UW/UWAddRow.types'
import { DynamicFieldInput } from './DynamicFieldInput'

export function RowFormFields({
    dynamicFields,
    formFields,
    isSaving,
}: {
    dynamicFields: DynamicField[]
    formFields: { id: string }[]
    isSaving: boolean
}) {
    const visibleFields = dynamicFields.filter((f) => f.isVisible)

    return (
        <div className="space-y-4">
            {formFields.map((formField, rowIndex) => (
                <div
                    key={formField.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 overflow-hidden"
                >
                    {/* Fields grid — 3 cols matching fieldSize=4 (12/4=3) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
                        {visibleFields.map((dynField) => (
                            <DynamicFieldInput
                                key={dynField.controlId}
                                field={dynField}
                                name={`rows.${rowIndex}.${dynField.controlId}`}
                                disabled={isSaving}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}
