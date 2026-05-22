import React, { useId } from 'react'

import { Info } from 'lucide-react'

import { Tooltip } from '@/components/ui/Tooltip'

interface FieldInfoProps {
    /** Label text displayed above the child input */
    label: string
    /** Tooltip content shown on hover of the info icon */
    info: string
    /** Show required asterisk after the label */
    required?: boolean
    /** The form input element (rendered without its own label) */
    children: React.ReactNode
}

// Styled tooltip content with icon header and description
const InfoContent: React.FC<{ label: string; info: string }> = ({
    label,
    info,
}) => (
    <div className="flex gap-2 items-start py-0.5">
        <div className="shrink-0 mt-px rounded-full bg-primary-100 dark:bg-primary-800 p-1">
            <Info className="w-3 h-3 text-primary-600 dark:text-primary-300" />
        </div>
        <div className="space-y-0.5 min-w-0">
            <div className="font-semibold text-[11px] leading-tight text-primary-800 dark:text-primary-200">
                {label}
            </div>
            <div className="text-[11px] leading-relaxed text-primary-700/80 dark:text-primary-300/80">
                {info}
            </div>
        </div>
    </div>
)

/**
 * Wraps a form field with a custom label row that includes an inline info tooltip icon.
 *
 * Pass the RHF component **without** its `label` / `required` props — FieldInfo renders those.
 *
 * @example
 * ```tsx
 * <FieldInfo label="Policy Term" info="Duration of the policy in months." required>
 *     <RHFTextInput name="policyTerm" size="sm" />
 * </FieldInfo>
 * ```
 */
export const FieldInfo: React.FC<FieldInfoProps> = ({
    label,
    info,
    required,
    children,
}) => {
    const id = useId()

    return (
        <div className="space-y-1" role="group" aria-labelledby={`${id}-label`}>
            <div className="flex items-center gap-1">
                <label
                    id={`${id}-label`}
                    className="text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                    {label}
                    {required ? (
                        <span
                            className="text-red-500 ml-0.5"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    ) : null}
                </label>
                <Tooltip
                    content={<InfoContent label={label} info={info} />}
                    position="top"
                    maxWidth={280}
                    variant="info"
                    delay={200}
                >
                    <span
                        className="cursor-help text-slate-400 hover:text-primary-500 transition-colors"
                        role="img"
                        aria-label={info}
                    >
                        <Info className="w-3 h-3" />
                    </span>
                </Tooltip>
            </div>
            {required ? <div aria-required="true">{children}</div> : children}
        </div>
    )
}
