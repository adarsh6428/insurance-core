import type { IDropdownOption, IPropertyDef } from './types'

// ─── Dropdown options ────────────────────────────────────────────────────────

export const EDITABLE_OPTIONS: IDropdownOption[] = [
    { label: 'Display As Text', value: 'Display As Text' },
    { label: 'Editable', value: 'Editable' },
    { label: 'Read Only', value: 'Read Only' },
    { label: 'Hidden', value: 'Hidden' },
]

export const VISIBLE_OPTIONS: IDropdownOption[] = [
    { label: 'Show', value: 'Show' },
    { label: 'Hide', value: 'Hide' },
]

export const UI_BEHAVIOR_OPTIONS: IDropdownOption[] = [
    { label: 'Show', value: 'SHOW' },
    { label: 'Hide', value: 'HIDE' },
]

export const YES_NO_OPTIONS: IDropdownOption[] = [
    { label: '', value: '' },
    { label: 'Yes', value: 'Yes' },
    { label: 'No', value: 'No' },
]

export const TRUE_FALSE_OPTIONS: IDropdownOption[] = [
    { label: '', value: '' },
    { label: 'True', value: 'True' },
    { label: 'False', value: 'False' },
]

export const FUND_EDITABLE_OPTIONS: IDropdownOption[] = [
    { label: 'Editable', value: 'Editable' },
    { label: 'Enabled', value: 'Enabled' },
    { label: 'Disabled', value: 'Disabled' },
]

// ─── Fixed property rows (order matches the reference UI) ────────────────────

export const FIXED_PROPERTIES: IPropertyDef[] = [
    {
        key: 'minimumvalue',
        label: 'Minimum Value',
        inputType: 'text',
        defaultValue: '0',
    },
    {
        key: 'maximumvalue',
        label: 'Maximum Value',
        inputType: 'text',
        defaultValue: '0',
    },
    {
        key: 'maxlength',
        label: 'Max Length',
        inputType: 'text',
        defaultValue: '0',
    },
    {
        key: 'minlength',
        label: 'Min Length',
        inputType: 'text',
        defaultValue: '0',
    },
    {
        key: 'defaultvalue',
        label: 'Default Value',
        inputType: 'text',
        defaultValue: '',
    },
    {
        key: 'editable',
        label: 'Editable',
        inputType: 'dropdown',
        defaultValue: 'Display As Text',
        options: EDITABLE_OPTIONS,
    },
    {
        key: 'visible',
        label: 'Visible',
        inputType: 'dropdown',
        defaultValue: 'Show',
        options: VISIBLE_OPTIONS,
    },
    { key: 'regex', label: 'Regex', inputType: 'text', defaultValue: '' },
    {
        key: 'mandatory',
        label: 'Mandatory',
        inputType: 'dropdown',
        defaultValue: '',
        options: YES_NO_OPTIONS,
    },
    {
        key: 'hiddenoption',
        label: 'Hidden Option',
        inputType: 'text',
        defaultValue: '',
    },
    { key: 'caption', label: 'Caption', inputType: 'text', defaultValue: '' },
    { key: 'metadata', label: 'Metadata', inputType: 'text', defaultValue: '' },
]

/** Set of fixed keys for quick lookup */
export const FIXED_KEYS = new Set(FIXED_PROPERTIES.map((p) => p.key))

// ─── Fund-specific fixed properties (shown when editing individual fund rows) ─

export const FUND_FIXED_PROPERTIES: IPropertyDef[] = [
    {
        key: 'defaultvalue',
        label: 'Default Value',
        inputType: 'text',
        defaultValue: '',
    },
    {
        key: 'editable',
        label: 'Editable',
        inputType: 'dropdown',
        defaultValue: 'Enabled',
        options: FUND_EDITABLE_OPTIONS,
    },
    {
        key: 'defaultuibehavior',
        label: 'Visible',
        inputType: 'dropdown',
        defaultValue: 'SHOW',
        options: UI_BEHAVIOR_OPTIONS,
    },
    { key: 'regex', label: 'Regex', inputType: 'text', defaultValue: '' },
    {
        key: 'mandatory',
        label: 'Mandatory',
        inputType: 'dropdown',
        defaultValue: '',
        options: TRUE_FALSE_OPTIONS,
    },
    {
        key: 'hiddenoption',
        label: 'Hidden Option',
        inputType: 'dropdown',
        defaultValue: '',
        options: YES_NO_OPTIONS,
    },
    { key: 'caption', label: 'Caption', inputType: 'text', defaultValue: '' },
    { key: 'metadata', label: 'Metadata', inputType: 'text', defaultValue: '' },
]
