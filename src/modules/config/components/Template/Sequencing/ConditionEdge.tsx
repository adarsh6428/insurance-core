import {
    BaseEdge,
    EdgeLabelRenderer,
    getBezierPath,
    type EdgeProps,
} from '@xyflow/react'
import { ExternalLink } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useLanguage } from '@/context/LanguageContext'

import type { ConditionEdgeType } from './types'

export const ConditionEdge: React.FC<EdgeProps<ConditionEdgeType>> = ({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style,
    markerEnd,
    animated,
    selected,
    data,
}) => {
    const { t } = useLanguage()
    const isDisabled = data?.isDisabled === true
    const conditionCount = data?.conditionCount ?? 0

    const buttonText =
        conditionCount > 0
            ? `${conditionCount} ${conditionCount === 1 ? t('config.template.sequencing.condition', 'Condition') : t('config.template.sequencing.conditions', 'Conditions')}`
            : t('config.template.sequencing.addCondition', 'Add condition')

    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
    })

    return (
        <>
            {/* Invisible wider path for easier selection */}
            <path
                d={edgePath}
                fill="none"
                strokeWidth={20}
                stroke="transparent"
                className="react-flow__edge-interaction"
            />
            <BaseEdge
                path={edgePath}
                markerEnd={markerEnd}
                style={{
                    ...style,
                    ...(isDisabled && {
                        opacity: 0.4,
                    }),
                    ...(selected &&
                        !isDisabled && {
                            stroke: '#2563eb',
                            strokeWidth: 3,
                            filter: 'drop-shadow(0 0 4px rgba(37, 99, 235, 0.3))',
                        }),
                }}
                className={
                    animated && !isDisabled
                        ? 'react-flow__edge-path-animated'
                        : ''
                }
            />
            <EdgeLabelRenderer>
                <div
                    className="nodrag nopan pointer-events-auto absolute"
                    style={{
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                    }}
                >
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isDisabled}
                        className={
                            isDisabled
                                ? 'text-[10px]! px-2.5! py-1! h-auto! min-h-0! gap-1.5! font-semibold! tracking-wide! uppercase! rounded-full! shadow-sm! active:scale-95! transition-all! text-slate-400! dark:text-slate-500! bg-slate-50! dark:bg-slate-800/50! border-slate-200! dark:border-slate-600! cursor-not-allowed! opacity-50!'
                                : conditionCount > 0
                                  ? 'text-[10px]! px-2.5! py-1! h-auto! min-h-0! gap-1.5! font-semibold! tracking-wide! uppercase! rounded-full! shadow-sm! active:scale-95! transition-all! text-emerald-600! dark:text-emerald-400! bg-emerald-50! dark:bg-emerald-900/30! border-emerald-200! dark:border-emerald-700/50! hover:bg-emerald-100! dark:hover:bg-emerald-900/50!'
                                  : 'text-[10px]! px-2.5! py-1! h-auto! min-h-0! gap-1.5! font-semibold! tracking-wide! uppercase! rounded-full! shadow-sm! active:scale-95! transition-all! text-primary-600! dark:text-primary-400! bg-white! dark:bg-slate-800! border-primary-200/80! dark:border-primary-700/50! hover:bg-primary-50! dark:hover:bg-primary-900/30! hover:scale-105!'
                        }
                        data-action="add-condition"
                        data-edge-id={id}
                    >
                        <span
                            className={
                                isDisabled
                                    ? 'w-1 h-1 rounded-full bg-slate-400'
                                    : conditionCount > 0
                                      ? 'w-1 h-1 rounded-full bg-emerald-400'
                                      : 'w-1 h-1 rounded-full bg-primary-400'
                            }
                        />
                        {buttonText}
                        <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                    </Button>
                </div>
            </EdgeLabelRenderer>
        </>
    )
}
