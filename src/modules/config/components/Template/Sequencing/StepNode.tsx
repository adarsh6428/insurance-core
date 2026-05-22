import { Handle, Position, type NodeProps } from '@xyflow/react'
import { ExternalLink, GripVertical } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useLanguage } from '@/context/LanguageContext'

import type { StepNodeType } from './types'

const HANDLE_CLASS =
    'w-3! h-3! bg-primary-400! border-2! border-white! dark:border-slate-900! hover:bg-primary-600! hover:scale-150! hover:shadow-[0_0_8px_rgba(37,99,235,0.5)]! transition-all! duration-200!'

export const StepNode: React.FC<NodeProps<StepNodeType>> = ({
    data,
    selected,
}) => {
    const { t } = useLanguage()
    const isDisabled = data?.isApplicable === false
    const conditionCount = data?.conditionCount ?? 0

    const buttonText =
        conditionCount > 0
            ? `${conditionCount} ${conditionCount === 1 ? t('config.template.sequencing.condition', 'Condition') : t('config.template.sequencing.conditions', 'Conditions')}`
            : t('config.template.sequencing.addConditions', 'Add Conditions')

    const containerClass = isDisabled
        ? 'group relative min-w-35 max-w-50 rounded-xl border-2 transition-all duration-200 bg-slate-100 dark:bg-slate-800/50 border-slate-300 dark:border-slate-600 opacity-50'
        : selected
          ? 'group relative min-w-35 max-w-50 rounded-xl border-2 transition-all duration-200 bg-white dark:bg-slate-800 shadow-sm hover:shadow-lg border-primary-500 shadow-[0_0_0_3px_rgba(59,130,246,0.15)] dark:shadow-[0_0_0_3px_rgba(59,130,246,0.25)]'
          : 'group relative min-w-35 max-w-50 rounded-xl border-2 transition-all duration-200 bg-white dark:bg-slate-800 shadow-sm hover:shadow-lg border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600'

    const accentBarClass = isDisabled
        ? 'absolute top-0 left-3 right-3 h-0.75 rounded-b-full bg-linear-to-r opacity-80 from-slate-300 via-slate-400 to-slate-300 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600'
        : 'absolute top-0 left-3 right-3 h-0.75 rounded-b-full bg-linear-to-r opacity-80 from-primary-400 via-primary-500 to-primary-600'

    const labelClass = isDisabled
        ? 'text-[13px] font-semibold leading-tight mb-2.5 text-slate-400 dark:text-slate-500 line-through'
        : 'text-[13px] font-semibold leading-tight mb-2.5 text-slate-800 dark:text-slate-100'

    const buttonClass = isDisabled
        ? 'text-[10px]! px-2.5! py-1! h-auto! min-h-0! gap-1! font-semibold! tracking-wide! uppercase! rounded-md! active:scale-95! transition-all! text-slate-400! dark:text-slate-500! bg-slate-50! dark:bg-slate-800/30! border-slate-200! dark:border-slate-600! cursor-not-allowed!'
        : conditionCount > 0
          ? 'text-[10px]! px-2.5! py-1! h-auto! min-h-0! gap-1! font-semibold! tracking-wide! uppercase! rounded-md! active:scale-95! transition-all! text-emerald-600! dark:text-emerald-400! bg-emerald-50! dark:bg-emerald-900/30! border-emerald-200! dark:border-emerald-700/50! hover:bg-emerald-100! dark:hover:bg-emerald-900/50!'
          : 'text-[10px]! px-2.5! py-1! h-auto! min-h-0! gap-1! font-semibold! tracking-wide! uppercase! rounded-md! active:scale-95! transition-all! text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/30! border-primary-200! dark:border-primary-700/50! hover:bg-primary-100! dark:hover:bg-primary-900/50!'

    return (
        <div className={containerClass}>
            {/* Top accent bar */}
            <div className={accentBarClass} />

            {/* Drag grip indicator */}
            <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-40 transition-opacity">
                <GripVertical className="w-3.5 h-3.5 text-slate-400" />
            </div>

            {/* Handles */}
            <Handle
                type="target"
                position={Position.Left}
                className={HANDLE_CLASS}
            />
            <Handle
                type="source"
                position={Position.Right}
                className={HANDLE_CLASS}
            />
            <Handle
                type="target"
                position={Position.Top}
                id="top"
                className={HANDLE_CLASS}
            />
            <Handle
                type="source"
                position={Position.Bottom}
                id="bottom"
                className={HANDLE_CLASS}
            />

            {/* Content */}
            <div className="px-4 pt-4 pb-3 text-center">
                <div className={labelClass}>{data?.label ?? ''}</div>

                <Button
                    variant="outline"
                    size="sm"
                    disabled={isDisabled}
                    className={buttonClass}
                    data-action="add-condition"
                >
                    {buttonText}
                    <ExternalLink className="w-2.5 h-2.5" />
                </Button>
            </div>
        </div>
    )
}
