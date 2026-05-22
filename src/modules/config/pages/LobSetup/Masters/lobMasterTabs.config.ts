import {
    Calendar,
    Globe,
    MapPin,
    Landmark,
    Settings,
    FileInput,
    Car,
    Boxes,
    MapPinned,
    Navigation,
    Layers,
    Truck,
} from 'lucide-react'
import { MasterSidebarGroup, MasterTabId } from './types'

// ─── All available master tab definitions

export const ALL_MASTER_TABS = [
    {
        id: 'mode',
        labelKey: 'config.masters.tabs.mode',
        labelDefault: 'Mode Master',
        icon: Calendar,
    },
    {
        id: 'country',
        labelKey: 'config.masters.tabs.country',
        labelDefault: 'Country Master',
        icon: Globe,
    },
    {
        id: 'state',
        labelKey: 'config.masters.tabs.state',
        labelDefault: 'State Master',
        icon: MapPin,
    },
    {
        id: 'fund',
        labelKey: 'config.masters.tabs.fund',
        labelDefault: 'Fund Master',
        icon: Landmark,
    },
    {
        id: 'custom',
        labelKey: 'config.masters.tabs.custom',
        labelDefault: 'Custom Master',
        icon: Settings,
    },
    {
        id: 'input',
        labelKey: 'config.masters.tabs.input',
        labelDefault: 'Input Masters',
        icon: FileInput,
    },
    {
        id: 'make',
        labelKey: 'config.masters.tabs.make',
        labelDefault: 'Make Master',
        icon: Car,
    },
    {
        id: 'model',
        labelKey: 'config.masters.tabs.model',
        labelDefault: 'Model Master',
        icon: Boxes,
    },
    {
        id: 'rtoCluster',
        labelKey: 'config.masters.tabs.rtoCluster',
        labelDefault: 'RTO Cluster Master',
        icon: MapPinned,
    },
    {
        id: 'rto',
        labelKey: 'config.masters.tabs.rto',
        labelDefault: 'RTO Master',
        icon: Navigation,
    },
    {
        id: 'subLobCategory',
        labelKey: 'config.masters.tabs.subLobCategory',
        labelDefault: 'Sub-LOB Category Map',
        icon: Layers,
    },
    {
        id: 'vehicle',
        labelKey: 'config.masters.tabs.vehicle',
        labelDefault: 'Vehicle Master',
        icon: Truck,
    },
] as const

// ─── LOB → allowed master tabs mapping
// Keys are LOB codes (uppercase). Add new LOBs here as needed.

const ALL_TABS: MasterTabId[] = [
    'mode',
    'country',
    'state',
    'fund',
    'custom',
    'input',
]

const LOB_MASTER_TABS: Record<string, MasterTabId[]> = {
    // Life — limited set
    LIFE: ['mode', 'country', 'state', 'fund', 'custom', 'input'],

    // Motor — common + vehicle-specific masters
    MOTO: [
        'mode',
        'country',
        'state',
        'custom',
        'input',
        'make',
        'model',
        'rtoCluster',
        'rto',
        'subLobCategory',
        'vehicle',
    ],

    // These LOBs get all master tabs
    PCKG: ALL_TABS, // Package
    GHI: ALL_TABS, // Group Health Insurance
    OTHR: ALL_TABS, // Other
    MARI: ALL_TABS, // Marine
    ENGR: ALL_TABS, // Engineering
    FIRE: ALL_TABS, // Fire
    HLTH: ['mode', 'country', 'state', 'custom', 'input'], // Health
}

// Default: show all tabs for unknown LOBs
const DEFAULT_TABS: MasterTabId[] = [
    'mode',
    'country',
    'state',
    'fund',
    'custom',
    'input',
]

// ─── Tab ID → API keyword name mapping

// ─── Sidebar accordion groups
// Each group has a label and the tab IDs it contains.
// Tabs not in any group are shown ungrouped at the bottom.

export const MASTER_SIDEBAR_GROUPS: MasterSidebarGroup[] = [
    {
        id: 'product',
        labelKey: 'config.masters.groups.product',
        labelDefault: 'Product',
        tabIds: ['mode'],
    },
    {
        id: 'geography',
        labelKey: 'config.masters.groups.geography',
        labelDefault: 'Geography',
        tabIds: ['country', 'state'],
    },
    {
        id: 'motor',
        labelKey: 'config.masters.groups.motor',
        labelDefault: 'Motor',
        tabIds: [
            'make',
            'model',
            'vehicle',
            'rto',
            'rtoCluster',
            'subLobCategory',
        ],
    },
    {
        id: 'fund',
        labelKey: 'config.masters.groups.fund',
        labelDefault: 'Fund',
        tabIds: ['fund'],
    },
    {
        id: 'custom',
        labelKey: 'config.masters.groups.custom',
        labelDefault: 'Custom',
        tabIds: ['custom'],
    },
    {
        id: 'input',
        labelKey: 'config.masters.groups.input',
        labelDefault: 'Input',
        tabIds: ['input'],
    },
]

// ─── Tab ID → API keyword name mapping

export const MASTER_TAB_KEYWORDS: Partial<Record<MasterTabId, string>> = {
    mode: 'INPUTMODE',
    country: 'COUNTRY',
    state: 'STATE',
    fund: 'FUND',
    custom: 'CUSTOM',
    input: 'INPUT',
}

/**
 * Get the master tabs to show for a given LOB code.
 */
export function getMasterTabsForLob(lobCode: string | null | undefined) {
    if (!lobCode) return ALL_MASTER_TABS

    const allowedIds = LOB_MASTER_TABS[lobCode.toUpperCase()] ?? DEFAULT_TABS
    return ALL_MASTER_TABS.filter((tab) => allowedIds.includes(tab.id))
}
