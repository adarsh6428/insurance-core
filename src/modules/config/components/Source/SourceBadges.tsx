import { clsx } from 'clsx'
import {
    Link2,
    Edit2,
    Trash2,
    FileText,
    GitBranchPlus,
    KeyRound,
} from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IActBtnsProps,
    IActionBtnConfig,
    ITmplPillProps,
} from '../../types/Source/sourceComponent.types'

/** Active / Inactive status indicator badge */
export const StatusDot: React.FC<{ s: string }> = ({ s }) => {
    const { t } = useTranslation()
    const active = s === 'active'
    return (
        <Badge size="xs" variant={active ? 'success' : 'danger'}>
            <span className={clsx('w-1 h-1 rounded-full mr-1')} />
            {active
                ? t('common.active', 'Active')
                : t('common.inactive', 'Inactive')}
        </Badge>
    )
}

/** Action button config — add/remove/reorder entries here to change the action buttons */
const ACTION_BUTTONS: Omit<IActionBtnConfig, 'onClick'>[] = [
    {
        key: 'edit',
        title: 'common.edit',
        icon: Edit2,
        hoverClass: 'hover:bg-emerald-50 hover:text-emerald-600',
    },
    {
        key: 'subSource',
        title: 'config.source.subSources',
        icon: GitBranchPlus,
        hoverClass: 'hover:bg-violet-50 hover:text-violet-600',
    },
    {
        key: 'generateKeys',
        title: 'config.source.generateKeys',
        icon: KeyRound,
        hoverClass: 'hover:bg-amber-50 hover:text-amber-600',
    },
    {
        key: 'map',
        title: 'config.source.mapTemplate',
        icon: Link2,
        hoverClass: 'hover:bg-primary-50 hover:text-primary-600',
    },
    {
        key: 'delete',
        title: 'common.delete',
        icon: Trash2,
        hoverClass: 'hover:bg-red-50 hover:text-red-600',
    },
]

/** Row-level action buttons: renders from ACTION_BUTTONS config */
export const ActBtns: React.FC<IActBtnsProps> = ({
    onMap,
    onSubSource,
    onEdit,
    onDelete,
    onGenerateKeys,
}) => {
    const { t } = useTranslation()
    const handlers: Record<string, (() => void) | undefined> = {
        edit: onEdit,
        subSource: onSubSource,
        generateKeys: onGenerateKeys,
        map: onMap,
        delete: onDelete,
    }

    return (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            {ACTION_BUTTONS.map((btn) => {
                const handler = handlers[btn.key]
                if (!handler) return null
                const Icon = btn.icon
                return (
                    <TooltipIconButton
                        key={btn.key}
                        tooltip={t(btn.title, btn.key)}
                        icon={<Icon className="w-4 h-4" />}
                        onClick={handler}
                        className={clsx('p-1! text-slate-400', btn.hoverClass)}
                    />
                )
            })}
        </div>
    )
}

/** Template display pill with inheritance info */
export const TmplPill: React.FC<ITmplPillProps> = ({
    name,
    override,
    parent,
}) => {
    const { t } = useTranslation()
    if (!name)
        return (
            <span className="text-xs text-slate-400 italic">
                {parent
                    ? `${t('config.source.inherits', 'Inherits')}: ${parent}`
                    : t('config.source.noTemplate', 'No template')}
            </span>
        )
    return (
        <div>
            <span
                className={clsx(
                    'inline-flex items-center gap-1 text-xs font-semibold',
                    override ? 'text-violet-600' : 'text-emerald-600'
                )}
            >
                <FileText className="w-4 h-4" /> {name}
            </span>
            {override && (
                <div className="text-2xs text-violet-400 mt-0.5">
                    {t('config.source.overridesSource', 'Overrides source')}
                </div>
            )}
        </div>
    )
}
