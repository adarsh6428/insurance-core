import React from 'react'

import type { ButtonSize, ButtonVariant } from './Button'
import { Button } from './Button'

export interface IPanelFooterAction {
    key: string
    label: string
    onClick: () => void
    variant?: ButtonVariant
    icon?: React.ReactNode
    loading?: boolean
    disabled?: boolean
}

export interface IPanelFooterActionsProps {
    actions: IPanelFooterAction[]
    size?: ButtonSize
}

export const PanelFooterActions: React.FC<IPanelFooterActionsProps> = ({
    actions,
    size = 'sm',
}) => {
    return (
        <div className="flex justify-end gap-3">
            {actions.map((action) => (
                <Button
                    key={action.key}
                    variant={action.variant ?? 'outline'}
                    size={size}
                    icon={action.icon}
                    onClick={action.onClick}
                    loading={action.loading}
                    disabled={action.disabled}
                >
                    {action.label}
                </Button>
            ))}
        </div>
    )
}
