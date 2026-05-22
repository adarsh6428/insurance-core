import type {
    ApiMappingRow,
    MapPropertyRow,
    MappingColumnDef,
    TabConfig,
} from '../../../types/apiConfig/apiConfig.types'

// ============================================================================
// Constants
// ============================================================================

export const KEY_VALUE_OPTIONS_FALLBACK = [{ value: 'null', label: 'null' }]

/** Check if an id is a database-saved numeric id (not a client-generated UUID) */
export const isPersistedId = (id: string) => /^\d+$/.test(id)

// ============================================================================
// Column Config (drives all tab tables from a single definition)
// ============================================================================

const SHARED_COLUMNS: MappingColumnDef[] = [
    {
        key: 'keyname',
        header: 'Key Name',
        cellType: 'input',
        placeholder: 'Key Name',
        minWidth: '180px',
    },
    {
        key: 'keyvalue',
        header: 'Key Value',
        cellType: 'creatable-select',
        optionsKey: 'keyValueOptions',
        placeholder: 'Key Value',
        minWidth: '180px',
    },
]

export const TAB_COLUMNS_CONFIG: Record<string, TabConfig> = {
    header: {
        columns: [
            ...SHARED_COLUMNS,
            {
                key: 'keydatatype',
                header: 'Data Type',
                cellType: 'select',
                optionsKey: 'dataTypeOptions',
                minWidth: '180px',
            },
            {
                key: 'condition',
                header: 'Condition',
                cellType: 'input',
                placeholder: 'Condition',
                minWidth: '180px',
            },
            {
                key: 'isapplicable',
                header: 'isApplicable',
                cellType: 'switch',
                width: '100px',
            },
        ],
        enableDragDrop: true,
        actionsType: 'default',
    },
    'body-map-list': {
        columns: [
            ...SHARED_COLUMNS,
            {
                key: 'jsontype',
                header: 'Json Type',
                cellType: 'select',
                optionsKey: 'jsonTypeOptions',
                minWidth: '180px',
                dropdownMinWidth: 280,
            },
            {
                key: 'condition',
                header: 'Condition',
                cellType: 'input',
                placeholder: 'Condition',
                minWidth: '180px',
            },
            {
                key: 'isapplicable',
                header: 'isApplicable',
                cellType: 'switch',
                width: '100px',
            },
        ],
        enableDragDrop: true,
        actionsType: 'default',
    },
    'body-map-property': {
        columns: [
            ...SHARED_COLUMNS,
            {
                key: 'replacetype',
                header: 'Replace Type',
                cellType: 'select',
                optionsKey: 'replaceTypeOptions',
                minWidth: '180px',
            },
            {
                key: 'keydatatype',
                header: 'Data Type',
                cellType: 'select',
                optionsKey: 'dataTypeOptions',
                minWidth: '180px',
            },
            {
                key: 'condition',
                header: 'Condition',
                cellType: 'input',
                placeholder: 'null',
                minWidth: '180px',
            },
            {
                key: 'appendtype',
                header: 'Append Type',
                cellType: 'select',
                optionsKey: 'appendTypeOptions',
                minWidth: '180px',
            },
            {
                key: 'isapplicable',
                header: 'isApplicable',
                cellType: 'switch',
                width: '100px',
            },
        ],
        enableDragDrop: true,
        actionsType: 'property',
    },
    output: {
        columns: [
            ...SHARED_COLUMNS,
            {
                key: 'keydatatype',
                header: 'Data Type',
                cellType: 'select',
                optionsKey: 'dataTypeOptions',
                minWidth: '180px',
            },
            {
                key: 'condition',
                header: 'Condition',
                cellType: 'input',
                placeholder: 'Condition',
                minWidth: '180px',
            },
            {
                key: 'isapplicable',
                header: 'isApplicable',
                cellType: 'switch',
                width: '100px',
            },
            {
                key: 'skipsaving',
                header: 'Skip Saving',
                cellType: 'switch',
                width: '100px',
            },
        ],
        enableDragDrop: true,
        actionsType: 'default',
    },
}

// ============================================================================
// Row Factories
// ============================================================================

export function createEmptyRow(sequenceno: number): ApiMappingRow {
    return {
        id: crypto.randomUUID(),
        keyname: '',
        keyvalue: '',
        keydatatype: 'String',
        condition: '',
        isapplicable: true,
        skipsaving: false,
        sequenceno,
    }
}

export function createEmptyBodyRow(sequenceno: number): ApiMappingRow {
    return {
        id: crypto.randomUUID(),
        keyname: '',
        keyvalue: '',
        keydatatype: '',
        condition: '',
        isapplicable: true,
        skipsaving: false,
        sequenceno,
    }
}

export function createEmptyPropertyRow(sequenceno: number): MapPropertyRow {
    return {
        id: crypto.randomUUID(),
        keyname: '',
        keyvalue: '',
        replacetype: 'ONLYREPLACE',
        keydatatype: 'String',
        condition: '',
        appendtype: 'Body',
        isapplicable: true,
        sequenceno,
    }
}
