/**
 * Core Library Exports
 */

// Overridable component system
export {
    overridable,
    override,
    hasOverride,
    getOverrides,
    getRegisteredComponents,
    clearOverrides,
    debugRegistry,
} from './overridable'

// Component Registry - Dynamic runtime component override system
// Note: registry's hasOverride excluded to avoid collision with overridable's hasOverride.
// Import from '@/lib/registry' directly if you need the registry-specific hasOverride.
export {
    registry,
    ComponentProvider,
    useComponent,
    useRegisteredComponent,
    useRegistry,
    registerDefault,
    register,
    getComponent,
    type BankDetailFormItem,
    type BankDetailsSectionProps,
    type BankHeaderSlotProps,
    type BankFieldsSlotProps,
    type BankFooterSlotProps,
} from './registry'
