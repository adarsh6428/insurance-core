/**
 * Component Registry - Dynamic runtime component override system
 *
 * Allows clients to override ANY registered component without:
 * 1. Creating files at matching paths
 * 2. Adding to a type interface
 *
 * Usage in Core (register default):
 * ```tsx
 * registry.registerDefault('ReceiptBankDetailsFields', MyComponent);
 * ```
 *
 * Usage in Client (override in src/overrides.tsx):
 * ```tsx
 * import { registry } from '@/lib/registry';
 * import { KiwiBankDetails } from './components/KiwiBankDetails';
 *
 * registry.register('ReceiptBankDetailsFields', KiwiBankDetails);
 * ```
 *
 * Usage in any component (get with fallback):
 * ```tsx
 * const BankDetails = registry.get('ReceiptBankDetailsFields') || DefaultBankDetails;
 * // or
 * const BankDetails = useComponent('ReceiptBankDetailsFields', DefaultBankDetails);
 * ```
 */
import React, {
    createContext,
    useContext,
    ComponentType,
    ReactNode,
} from 'react'

// ============================================================================
// Type Definitions for Slot Components
// ============================================================================

/**
 * Bank detail form item
 */
export interface BankDetailFormItem {
    id: string
    accountnumber: string
    ifsccode: string
    micrno: string
    branchname: string
    bankname: string
    isprimary: boolean
    pennydropstatus: string
    pennydropdate: string
}

/**
 * Props for BankDetailsSection
 */
export interface BankDetailsSectionProps {
    bankDetails: BankDetailFormItem[]
    onAddBank: () => void
    onRemoveBank: (id: string) => void
    onUpdateBank: (
        id: string,
        field: keyof BankDetailFormItem,
        value: string | boolean
    ) => void
    onSetPrimaryBank: (id: string) => void
    errors?: Record<string, string>
}

/**
 * Props for BankHeaderSlot
 */
export interface BankHeaderSlotProps {
    bank: BankDetailFormItem
    index: number
    isOnlyBank: boolean
    onRemove: (id: string) => void
    onSetPrimary: (id: string) => void
}

/**
 * Props for BankFieldsSlot
 */
export interface BankFieldsSlotProps {
    bank: BankDetailFormItem
    onUpdate: (
        id: string,
        field: keyof BankDetailFormItem,
        value: string | boolean
    ) => void
    errors?: Record<string, string>
}

/**
 * Props for BankFooterSlot
 */
export interface BankFooterSlotProps {
    bank: BankDetailFormItem
    onVerify: () => void
    isVerifying: boolean
}

// ============================================================================
// Registry Implementation (Dynamic - no interface needed)
// ============================================================================

class ComponentRegistryImpl {
    private defaults: Map<string, ComponentType<any>> = new Map()
    private overrides: Map<string, ComponentType<any>> = new Map()

    /**
     * Register a default implementation (called by core)
     */
    registerDefault<P = any>(name: string, component: ComponentType<P>): void {
        this.defaults.set(name, component)
    }

    /**
     * Register an override (called by client)
     * Takes precedence over default
     */
    register<P = any>(name: string, component: ComponentType<P>): void {
        this.overrides.set(name, component)
    }

    /**
     * Clear an override (revert to default)
     */
    unregister(name: string): void {
        this.overrides.delete(name)
    }

    /**
     * Get resolved component (override > default)
     * Returns undefined if not found
     */
    get<P = any>(name: string): ComponentType<P> | undefined {
        return (this.overrides.get(name) ?? this.defaults.get(name)) as
            | ComponentType<P>
            | undefined
    }

    /**
     * Check if a component has an override
     */
    hasOverride(name: string): boolean {
        return this.overrides.has(name)
    }

    /**
     * Check if a component is registered (default or override)
     */
    has(name: string): boolean {
        return this.defaults.has(name) || this.overrides.has(name)
    }

    /**
     * Get all registered component names (for debugging)
     */
    getRegisteredNames(): string[] {
        return Array.from(
            new Set([...this.defaults.keys(), ...this.overrides.keys()])
        )
    }

    /**
     * Get all override names (for debugging)
     */
    getOverrideNames(): string[] {
        return Array.from(this.overrides.keys())
    }

    /**
     * Clear all overrides (useful for testing)
     */
    clearOverrides(): void {
        this.overrides.clear()
    }

    /**
     * Log registry state (for debugging)
     */
    debug(): void {
        console.log(
            '[ComponentRegistry] Defaults:',
            Array.from(this.defaults.keys())
        )
        console.log(
            '[ComponentRegistry] Overrides:',
            Array.from(this.overrides.keys())
        )
    }
}

// Singleton instance
export const registry = new ComponentRegistryImpl()

// ============================================================================
// React Hooks
// ============================================================================

/**
 * Hook to get a component with fallback
 *
 * @param name - Component name in registry
 * @param fallback - Default component if not found in registry
 *
 * @example
 * const BankDetails = useComponent('ReceiptBankDetailsFields', DefaultBankDetails);
 * return <BankDetails {...props} />;
 */
export function useComponent<P = any>(
    name: string,
    fallback: ComponentType<P>
): ComponentType<P> {
    return registry.get<P>(name) ?? fallback
}

/**
 * Hook to get a component (throws if not found)
 *
 * @example
 * const BankDetails = useRegisteredComponent('ReceiptBankDetailsFields');
 */
export function useRegisteredComponent<P = any>(
    name: string
): ComponentType<P> {
    const component = registry.get<P>(name)
    if (!component) {
        throw new Error(
            `[ComponentRegistry] Component "${name}" not found. ` +
                `Did you forget to register it with registry.registerDefault()?`
        )
    }
    return component
}

// ============================================================================
// Provider (Optional - for SSR/testing scenarios)
// ============================================================================

const RegistryContext = createContext<ComponentRegistryImpl>(registry)

interface ComponentProviderProps {
    children: ReactNode
}

/**
 * Optional provider - only needed for SSR or isolated testing
 * For normal usage, just use the singleton `registry` directly
 */
export const ComponentProvider: React.FC<ComponentProviderProps> = ({
    children,
}) => {
    return (
        <RegistryContext.Provider value={registry}>
            {children}
        </RegistryContext.Provider>
    )
}

/**
 * Get registry from context (for SSR scenarios)
 */
export function useRegistry(): ComponentRegistryImpl {
    return useContext(RegistryContext)
}

// ============================================================================
// Convenience exports
// ============================================================================

export const registerDefault = registry.registerDefault.bind(registry)
export const register = registry.register.bind(registry)
export const getComponent = registry.get.bind(registry)
export const hasOverride = registry.hasOverride.bind(registry)

export default registry
