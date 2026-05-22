/**
 * Menu Management Page
 * Configure menu structure and access for reinsurance module
 */
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import {
    ChevronDown,
    ChevronRight,
    Edit2,
    Eye,
    EyeOff,
    GripVertical,
    Menu,
    Plus,
    Settings,
} from 'lucide-react'
import { useState } from 'react'
import { RiPageHeader } from '../shared'

interface MenuItem {
    id: string
    label: string
    icon?: string
    path?: string
    isVisible: boolean
    children?: MenuItem[]
    order: number
}

const menuStructure: MenuItem[] = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        icon: 'LayoutDashboard',
        path: '/reinsurance/dashboard',
        isVisible: true,
        order: 1,
    },
    {
        id: 'masters',
        label: 'Masters',
        icon: 'Database',
        isVisible: true,
        order: 2,
        children: [
            {
                id: 'countries',
                label: 'Countries',
                path: '/reinsurance/masters/countries',
                isVisible: true,
                order: 1,
            },
            {
                id: 'currencies',
                label: 'Currencies',
                path: '/reinsurance/masters/currencies',
                isVisible: true,
                order: 2,
            },
            {
                id: 'reinsurers',
                label: 'Reinsurers',
                path: '/reinsurance/masters/reinsurers',
                isVisible: true,
                order: 3,
            },
            {
                id: 'reinsurers',
                label: 'Reinsurers',
                path: '/reinsurance/masters/reinsurers',
                isVisible: true,
                order: 4,
            },
            {
                id: 'brokers',
                label: 'Brokers',
                path: '/reinsurance/masters/brokers',
                isVisible: true,
                order: 5,
            },
            {
                id: 'territories',
                label: 'Territories',
                path: '/reinsurance/masters/territories',
                isVisible: true,
                order: 5,
            },
            {
                id: 'products',
                label: 'Products',
                path: '/reinsurance/masters/products',
                isVisible: true,
                order: 6,
            },
        ],
    },
    {
        id: 'treaties',
        label: 'Treaties & Programs',
        icon: 'FileText',
        isVisible: true,
        order: 3,
        children: [
            {
                id: 'treaty-list',
                label: 'Treaty List',
                path: '/reinsurance/treaties',
                isVisible: true,
                order: 1,
            },
            {
                id: 'programs',
                label: 'Programs',
                path: '/reinsurance/programs',
                isVisible: true,
                order: 2,
            },
            {
                id: 'facultative',
                label: 'Facultative',
                path: '/reinsurance/facultative',
                isVisible: true,
                order: 3,
            },
            {
                id: 'retrocessions',
                label: 'Retrocessions',
                path: '/reinsurance/retrocessions',
                isVisible: true,
                order: 4,
            },
        ],
    },
    {
        id: 'underwriting',
        label: 'Underwriting',
        icon: 'Shield',
        isVisible: true,
        order: 4,
        children: [
            {
                id: 'proposal-override',
                label: 'Proposal Override',
                path: '/reinsurance/underwriting/proposal-override',
                isVisible: true,
                order: 1,
            },
            {
                id: 'alter-cession',
                label: 'Alter Cession',
                path: '/reinsurance/underwriting/alter-cession',
                isVisible: true,
                order: 2,
            },
        ],
    },
    {
        id: 'claims',
        label: 'Claims',
        icon: 'AlertTriangle',
        isVisible: true,
        order: 5,
        children: [
            {
                id: 'claim-details',
                label: 'Claim Details',
                path: '/reinsurance/claims/details',
                isVisible: true,
                order: 1,
            },
            {
                id: 'catastrophic',
                label: 'Catastrophic Claims',
                path: '/reinsurance/claims/catastrophic',
                isVisible: true,
                order: 2,
            },
            {
                id: 'risk-xl',
                label: 'Risk XL Recovery',
                path: '/reinsurance/claims/risk-xl-recovery',
                isVisible: true,
                order: 3,
            },
            {
                id: 'pla',
                label: 'PLA',
                path: '/reinsurance/claims/pla',
                isVisible: true,
                order: 4,
            },
            {
                id: 'cla',
                label: 'CLA',
                path: '/reinsurance/claims/cla',
                isVisible: true,
                order: 5,
            },
        ],
    },
    {
        id: 'accounting',
        label: 'Accounting',
        icon: 'Calculator',
        isVisible: true,
        order: 6,
        children: [
            {
                id: 'treaty-accounting',
                label: 'Treaty Accounting',
                path: '/reinsurance/accounting/treaty',
                isVisible: true,
                order: 1,
            },
            {
                id: 'settlements',
                label: 'Settlements',
                path: '/reinsurance/accounting/settlements',
                isVisible: true,
                order: 2,
            },
            {
                id: 'gl-entries',
                label: 'GL Entries',
                path: '/reinsurance/accounting/gl-entries',
                isVisible: true,
                order: 3,
            },
            {
                id: 'soa',
                label: 'Statements of Account',
                path: '/reinsurance/accounting/soa',
                isVisible: true,
                order: 4,
            },
            {
                id: 'cash-calls',
                label: 'Cash Calls',
                path: '/reinsurance/accounting/cash-calls',
                isVisible: true,
                order: 5,
            },
            {
                id: 'receipts',
                label: 'RI Receipts',
                path: '/reinsurance/accounting/receipts',
                isVisible: true,
                order: 6,
            },
        ],
    },
    {
        id: 'performance',
        label: 'Performance',
        icon: 'TrendingUp',
        isVisible: true,
        order: 7,
        children: [
            {
                id: 'exposure',
                label: 'Exposure Analysis',
                path: '/reinsurance/performance/exposure',
                isVisible: true,
                order: 1,
            },
            {
                id: 'treaty-perf',
                label: 'Treaty Performance',
                path: '/reinsurance/performance/treaty',
                isVisible: true,
                order: 2,
            },
            {
                id: 'non-prop',
                label: 'Non-Proportional',
                path: '/reinsurance/performance/non-proportional',
                isVisible: true,
                order: 3,
            },
        ],
    },
    {
        id: 'reports',
        label: 'Reports',
        icon: 'BarChart',
        isVisible: true,
        order: 8,
        children: [
            {
                id: 'entity-reports',
                label: 'Entity Reports',
                path: '/reinsurance/reports/entity',
                isVisible: true,
                order: 1,
            },
            {
                id: 'allocation',
                label: 'Allocation & Recovery',
                path: '/reinsurance/reports/allocation-recovery',
                isVisible: true,
                order: 2,
            },
            {
                id: 'accounting-reports',
                label: 'Accounting Reports',
                path: '/reinsurance/reports/accounting',
                isVisible: true,
                order: 3,
            },
            {
                id: 'bordereaux',
                label: 'Bordereaux',
                path: '/reinsurance/reports/bordereaux',
                isVisible: true,
                order: 4,
            },
            {
                id: 'gl-reports',
                label: 'GL Reports',
                path: '/reinsurance/reports/gl',
                isVisible: true,
                order: 5,
            },
            {
                id: 'irda',
                label: 'IRDA Reports',
                path: '/reinsurance/reports/irda',
                isVisible: true,
                order: 6,
            },
        ],
    },
]

export function MenuManagement() {
    const { t } = useTranslation()
    const [menus, setMenus] = useState<MenuItem[]>(menuStructure)
    const [expandedMenus, setExpandedMenus] = useState<Set<string>>(
        new Set(['masters', 'treaties'])
    )
    const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null)
    const [searchTerm, setSearchTerm] = useState('')

    const toggleExpand = (id: string) => {
        setExpandedMenus((prev) => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }

    const toggleVisibility = (id: string, parentId?: string) => {
        setMenus((prev) => {
            return prev.map((menu) => {
                if (parentId && menu.id === parentId && menu.children) {
                    return {
                        ...menu,
                        children: menu.children.map((child) =>
                            child.id === id
                                ? { ...child, isVisible: !child.isVisible }
                                : child
                        ),
                    }
                }
                if (menu.id === id) {
                    return { ...menu, isVisible: !menu.isVisible }
                }
                return menu
            })
        })
    }

    const renderMenuItem = (
        item: MenuItem,
        parentId?: string,
        level: number = 0
    ) => {
        const hasChildren = item.children && item.children.length > 0
        const isExpanded = expandedMenus.has(item.id)

        return (
            <div
                key={item.id}
                className="border-b border-gray-100 dark:border-slate-700 last:border-b-0"
            >
                <div
                    className={`flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors ${
                        level > 0 ? 'pl-10' : ''
                    }`}
                >
                    <GripVertical className="w-4 h-4 text-gray-400 dark:text-gray-500 cursor-grab" />

                    {hasChildren ? (
                        <button
                            onClick={() => toggleExpand(item.id)}
                            className="p-1 hover:bg-gray-100 dark:hover:bg-slate-600 rounded transition-colors"
                        >
                            {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                            ) : (
                                <ChevronRight className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                            )}
                        </button>
                    ) : (
                        <div className="w-6" />
                    )}

                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <span
                                className={`font-medium ${item.isVisible ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`}
                            >
                                {item.label}
                            </span>
                            {item.icon && (
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                    ({item.icon})
                                </span>
                            )}
                        </div>
                        {item.path && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                {item.path}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => toggleVisibility(item.id, parentId)}
                            className={`p-1.5 rounded transition-colors ${
                                item.isVisible
                                    ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                                    : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700'
                            }`}
                        >
                            {item.isVisible ? (
                                <Eye className="w-4 h-4" />
                            ) : (
                                <EyeOff className="w-4 h-4" />
                            )}
                        </button>
                        <button
                            onClick={() => setSelectedMenu(item)}
                            className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors"
                        >
                            <Edit2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {hasChildren && isExpanded && (
                    <div className="bg-gray-50/50 dark:bg-slate-800/50">
                        {item.children!.map((child) =>
                            renderMenuItem(child, item.id, level + 1)
                        )}
                    </div>
                )}
            </div>
        )
    }

    const visibleCount = menus.filter((m) => m.isVisible).length
    const totalMenus = menus.length
    const totalSubmenus = menus.reduce(
        (acc, m) => acc + (m.children?.length || 0),
        0
    )

    return (
        <div className="p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.menuManagement.title',
                    'Menu Management'
                )}
                subtitle={t(
                    'reinsurance.pages.menuManagement.subtitle',
                    'Configure navigation menu structure and visibility'
                )}
                icon={Menu}
                searchPlaceholder={t(
                    'reinsurance.pages.menuManagement.searchPlaceholder',
                    'Search menus...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
            />

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
                    <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                        {totalMenus}
                    </div>
                    <div className="text-sm text-blue-600 dark:text-blue-400">
                        {t(
                            'reinsurance.pages.menuManagement.mainMenus',
                            'Main Menus'
                        )}
                    </div>
                </div>
                <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl p-4 border border-violet-200 dark:border-violet-800">
                    <div className="text-2xl font-bold text-violet-700 dark:text-violet-300">
                        {totalSubmenus}
                    </div>
                    <div className="text-sm text-violet-600 dark:text-violet-400">
                        {t(
                            'reinsurance.pages.menuManagement.subMenus',
                            'Sub Menus'
                        )}
                    </div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                        {visibleCount}
                    </div>
                    <div className="text-sm text-emerald-600 dark:text-emerald-400">
                        {t(
                            'reinsurance.pages.menuManagement.visible',
                            'Visible'
                        )}
                    </div>
                </div>
                <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 border border-gray-200 dark:border-slate-700">
                    <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                        {totalMenus - visibleCount}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                        {t('reinsurance.pages.menuManagement.hidden', 'Hidden')}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Menu Tree */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                            <h3 className="font-medium text-gray-900 dark:text-white">
                                {t(
                                    'reinsurance.pages.menuManagement.menuStructure',
                                    'Menu Structure'
                                )}
                            </h3>
                            <Button
                                variant="ghost-primary"
                                size="sm"
                                icon={<Plus />}
                            >
                                {t(
                                    'reinsurance.pages.menuManagement.addMenu',
                                    'Add Menu'
                                )}
                            </Button>
                        </div>
                    </div>
                    <div className="max-h-[600px] overflow-y-auto">
                        {menus.map((menu) => renderMenuItem(menu))}
                    </div>
                </div>

                {/* Edit Panel */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <Settings className="w-5 h-5 text-primary-600" />
                            <h3 className="font-medium text-gray-900 dark:text-white">
                                {t(
                                    'reinsurance.pages.menuManagement.menuProperties',
                                    'Menu Properties'
                                )}
                            </h3>
                        </div>
                    </div>
                    {selectedMenu ? (
                        <div className="p-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('reinsurance.common.label', 'Label')}
                                </label>
                                <input
                                    type="text"
                                    value={selectedMenu.label}
                                    className="input-base"
                                    readOnly
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('reinsurance.common.icon', 'Icon')}
                                </label>
                                <input
                                    type="text"
                                    value={selectedMenu.icon || '-'}
                                    className="input-base"
                                    readOnly
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('reinsurance.common.path', 'Path')}
                                </label>
                                <input
                                    type="text"
                                    value={selectedMenu.path || '-'}
                                    className="input-base font-mono text-sm"
                                    readOnly
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t('reinsurance.common.order', 'Order')}
                                </label>
                                <input
                                    type="number"
                                    value={selectedMenu.order}
                                    className="input-base"
                                    readOnly
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    {t(
                                        'reinsurance.pages.menuManagement.visible',
                                        'Visible'
                                    )}
                                </label>
                                <div
                                    className={`w-10 h-6 rounded-full transition-colors cursor-pointer ${
                                        selectedMenu.isVisible
                                            ? 'bg-emerald-500'
                                            : 'bg-gray-300 dark:bg-slate-600'
                                    }`}
                                >
                                    <div
                                        className={`w-4 h-4 m-1 rounded-full bg-white transition-transform ${
                                            selectedMenu.isVisible
                                                ? 'translate-x-4'
                                                : ''
                                        }`}
                                    />
                                </div>
                            </div>
                            <div className="pt-4 border-t border-gray-200 dark:border-slate-700">
                                <Button variant="primary" fullWidth>
                                    {t(
                                        'reinsurance.common.saveChanges',
                                        'Save Changes'
                                    )}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <Menu className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                            <p className="text-gray-500 dark:text-gray-400">
                                {t(
                                    'reinsurance.pages.menuManagement.selectMenuPrompt',
                                    'Select a menu item to edit its properties'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default MenuManagement
