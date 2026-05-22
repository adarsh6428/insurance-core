import { forwardRef } from 'react'
import {
    Button as CRCButton,
    ButtonGroup,
    IconButton as CRCIconButton,
} from '@nvest-solutions/common-react-components'
import type {
    ButtonProps,
    ButtonGroupProps,
    ButtonSize,
    ButtonVariant,
    IconButtonProps,
} from '@nvest-solutions/common-react-components'
import { clsx } from 'clsx'

/**
 * Button — Thin wrapper over CRC Button.
 * Centralizes any future style overrides in one place.
 * All existing imports (`@/components/ui/Button`) continue to work unchanged.
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => (
    <CRCButton ref={ref} {...props} />
))
Button.displayName = 'Button'

/**
 * IconButton — Wrapper over CRC IconButton that normalizes defaults
 * to match our design system.
 *
 * CRC applies internally: rounded-xl, active:scale-[0.98], p-0!
 * We override to: rounded-lg, active:scale-95
 *
 * Usage: <IconButton icon={<Menu />} aria-label="Menu" />
 * Note: Uses `icon` prop, NOT children.
 */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
    ({ className, ...props }, ref) => (
        <CRCIconButton
            ref={ref}
            className={clsx('!rounded-lg', 'active:!scale-95', className)}
            {...props}
        />
    )
)
IconButton.displayName = 'IconButton'

export { Button, ButtonGroup, IconButton }
export type {
    ButtonProps,
    ButtonGroupProps,
    ButtonSize,
    ButtonVariant,
    IconButtonProps,
}
