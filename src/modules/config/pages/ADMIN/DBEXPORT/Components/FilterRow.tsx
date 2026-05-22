import React from 'react'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import type { IDropdownOption, IFilterField } from './types'

interface IFilterRowProps {
    leftLabel: string
    leftField: IFilterField
    leftOptions: IDropdownOption[]
    leftRequired?: boolean
    /** Validation error shown below the left dropdown */
    leftError?: string
    onLeftValueChange: (value: string | string[]) => void
    onLeftNullChange: (checked: boolean) => void
    rightLabel?: string
    rightField?: IFilterField
    rightOptions?: IDropdownOption[]
    onRightValueChange?: (value: string | string[]) => void
    onRightNullChange?: (checked: boolean) => void
    /** Optional third column — when provided the row uses a 3-column grid */
    thirdLabel?: string
    thirdField?: IFilterField
    thirdOptions?: IDropdownOption[]
    onThirdValueChange?: (value: string | string[]) => void
    onThirdNullChange?: (checked: boolean) => void
}

const toStringValue = (v: SelectValue | SelectValue[]): string | string[] => {
    if (Array.isArray(v)) return v.map(String)
    return v != null ? String(v) : ''
}

const AllowNullCheckbox = ({
    label,
    checked,
    onChange,
}: {
    label: string
    checked: boolean
    onChange: (v: boolean) => void
}) => (
    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none self-end pb-2 shrink-0">
        <Checkbox
            size="sm"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
        />
        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {label}
        </span>
    </label>
)

const FilterField = ({
    label,
    field,
    options,
    required,
    error,
    onValueChange,
    onNullChange,
}: {
    label: string
    field: IFilterField
    options: IDropdownOption[]
    required?: boolean
    error?: string
    onValueChange: (value: string | string[]) => void
    onNullChange: (checked: boolean) => void
}) => (
    <div className="flex flex-col gap-0">
        <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
                <Select
                    label={required ? `${label}*` : label}
                    value={field.value as SelectValue | SelectValue[]}
                    onChange={(v) => onValueChange(toStringValue(v))}
                    options={options}
                    placeholder="Select..."
                    multiSelect
                    clearable
                    error={error}
                />
            </div>
            <AllowNullCheckbox
                label="null"
                checked={field.allowNull}
                onChange={onNullChange}
            />
        </div>
    </div>
)

const FilterRow: React.FC<IFilterRowProps> = ({
    leftLabel,
    leftField,
    leftOptions,
    leftRequired,
    leftError,
    onLeftValueChange,
    onLeftNullChange,
    rightLabel,
    rightField,
    rightOptions,
    onRightValueChange,
    onRightNullChange,
    thirdLabel,
    thirdField,
    thirdOptions,
    onThirdValueChange,
    onThirdNullChange,
}) => {
    const hasRight =
        rightLabel &&
        rightField &&
        rightOptions &&
        onRightValueChange &&
        onRightNullChange

    const hasThird =
        thirdLabel &&
        thirdField &&
        thirdOptions &&
        onThirdValueChange &&
        onThirdNullChange

    if (!hasRight) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Single-field row — occupies only one column on md+ screens */}
                <FilterField
                    label={leftLabel}
                    field={leftField}
                    options={leftOptions}
                    required={leftRequired}
                    error={leftError}
                    onValueChange={onLeftValueChange}
                    onNullChange={onLeftNullChange}
                />
            </div>
        )
    }

    if (hasThird) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FilterField
                    label={leftLabel}
                    field={leftField}
                    options={leftOptions}
                    required={leftRequired}
                    error={leftError}
                    onValueChange={onLeftValueChange}
                    onNullChange={onLeftNullChange}
                />
                <FilterField
                    label={rightLabel!}
                    field={rightField!}
                    options={rightOptions!}
                    onValueChange={onRightValueChange!}
                    onNullChange={onRightNullChange!}
                />
                <FilterField
                    label={thirdLabel!}
                    field={thirdField!}
                    options={thirdOptions!}
                    onValueChange={onThirdValueChange!}
                    onNullChange={onThirdNullChange!}
                />
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FilterField
                label={leftLabel}
                field={leftField}
                options={leftOptions}
                required={leftRequired}
                error={leftError}
                onValueChange={onLeftValueChange}
                onNullChange={onLeftNullChange}
            />
            <FilterField
                label={rightLabel!}
                field={rightField!}
                options={rightOptions!}
                onValueChange={onRightValueChange!}
                onNullChange={onRightNullChange!}
            />
        </div>
    )
}

export { FilterRow }
