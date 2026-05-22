import { useState } from 'react'
import { Car, Boxes, MapPinned, Navigation, Layers, Truck } from 'lucide-react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import type { MasterTabProps, SubMasterId } from '../types'
import { MakeMasterTab } from './MakeMasterTab'
import { ModelMasterTab } from './ModelMasterTab'
import { RtoClusterMasterTab } from './RtoClusterMasterTab'
import { RtoMasterTab } from './RtoMasterTab'
import { SubLobCategoryMapTab } from './SubLobCategoryMapTab'
import { VehicleMasterTab } from './VehicleMasterTab'
import { Button } from '@nvest-solutions/common-react-components'

// ============ SUB-MASTER DEFINITIONS ============

const MOTOR_SUB_MASTERS: {
    id: SubMasterId
    labelKey: string
    labelDefault: string
    icon: typeof Car
    Component: React.FC<MasterTabProps>
}[] = [
    {
        id: 'make',
        labelKey: 'config.masters.tabs.make',
        labelDefault: 'Make',
        icon: Car,
        Component: MakeMasterTab,
    },
    {
        id: 'model',
        labelKey: 'config.masters.tabs.model',
        labelDefault: 'Model',
        icon: Boxes,
        Component: ModelMasterTab,
    },
    {
        id: 'rtoCluster',
        labelKey: 'config.masters.tabs.rtoCluster',
        labelDefault: 'RTO Cluster',
        icon: MapPinned,
        Component: RtoClusterMasterTab,
    },
    {
        id: 'rto',
        labelKey: 'config.masters.tabs.rto',
        labelDefault: 'RTO',
        icon: Navigation,
        Component: RtoMasterTab,
    },
    {
        id: 'subLobCategory',
        labelKey: 'config.masters.tabs.subLobCategory',
        labelDefault: 'Sub-LOB Category',
        icon: Layers,
        Component: SubLobCategoryMapTab,
    },
    {
        id: 'vehicle',
        labelKey: 'config.masters.tabs.vehicle',
        labelDefault: 'Vehicle',
        icon: Truck,
        Component: VehicleMasterTab,
    },
]

// ============ COMPONENT ============

export function MotorMastersTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const [activeSubMaster, setActiveSubMaster] = useState<SubMasterId>('make')

    const activeDef =
        MOTOR_SUB_MASTERS.find((m) => m.id === activeSubMaster) ??
        MOTOR_SUB_MASTERS[0]
    const ActiveComponent = activeDef.Component

    return (
        <div className="flex gap-4 min-h-[500px]">
            {/* ─── Sidebar ─── */}
            <nav className="w-56 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 shadow-sm overflow-hidden self-start sticky top-4">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t(
                            'config.masters.motorMasters.title',
                            'Motor Masters'
                        )}
                    </h4>
                </div>
                <ul className="py-1.5">
                    {MOTOR_SUB_MASTERS.map((master) => {
                        const Icon = master.icon
                        const isActive = activeSubMaster === master.id
                        return (
                            <li key={master.id}>
                                <Button
                                    type="button"
                                    onClick={() =>
                                        setActiveSubMaster(master.id)
                                    }
                                    className={clsx(
                                        'w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-150 text-left',
                                        'hover:bg-primary-50 dark:hover:bg-primary-900/20',
                                        isActive
                                            ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-r-[3px] border-primary-600 dark:border-primary-400'
                                            : 'text-slate-600 dark:text-slate-400'
                                    )}
                                >
                                    <Icon
                                        className={clsx(
                                            'w-4 h-4 shrink-0 transition-colors',
                                            isActive
                                                ? 'text-primary-600 dark:text-primary-400'
                                                : 'text-slate-400 dark:text-slate-500'
                                        )}
                                    />
                                    {t(master.labelKey, master.labelDefault)}
                                </Button>
                            </li>
                        )
                    })}
                </ul>
            </nav>

            {/* ─── Content Area ─── */}
            <div className="flex-1 min-w-0">
                <ActiveComponent searchTerm={searchTerm} />
            </div>
        </div>
    )
}
