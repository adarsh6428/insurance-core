/**
 * Overridable Component System
 *
 * Provides a simple way to make components overridable by clients.
 *
 * Usage in Core:
 * ```tsx
 * import { overridable } from '@/lib/overridable';
 *
 * const MyComponent = overridable('MyComponent', (props) => {
 *   return <div>Default implementation</div>;
 * });
 * ```
 *
 * Usage in Client (src/overrides.tsx):
 * ```tsx
 * import { override } from '@/lib/overridable';
 *
 * override('MyComponent', (props) => {
 *   return <div>Client implementation</div>;
 * });
 * ```
 *
 * That's it! No Babel plugin needed - just a simple runtime solution.
 */
import React, { ComponentType, forwardRef, memo } from 'react'

// ============================================================================
// Registry
// ============================================================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>

const defaultRegistry = new Map<string, AnyComponent>()
const overrideRegistry = new Map<string, AnyComponent>()

// Track if we're in development for helpful warnings
const isDev = typeof window !== 'undefined' && import.meta.env?.DEV

/**
 * Register a default component (called internally by overridable())
 */
function registerDefault(name: string, component: AnyComponent): void {
    if (isDev && defaultRegistry.has(name)) {
        console.warn(
            `[overridable] Component "${name}" is being registered twice. This may cause issues.`
        )
    }
    defaultRegistry.set(name, component)
}

/**
 * Register an override (called by client)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function override<P = any>(
    name: string,
    component: ComponentType<P>
): void {
    overrideRegistry.set(name, component as AnyComponent)

    if (isDev) {
        console.log(`[override] Registered override for "${name}"`)
    }
}

/**
 * Get the resolved component (override > default)
 */
function getComponent(name: string): AnyComponent | undefined {
    return overrideRegistry.get(name) ?? defaultRegistry.get(name)
}

/**
 * Check if a component has an override
 */
export function hasOverride(name: string): boolean {
    return overrideRegistry.has(name)
}

/**
 * Get all registered component names (for debugging)
 */
export function getRegisteredComponents(): string[] {
    return Array.from(
        new Set([...defaultRegistry.keys(), ...overrideRegistry.keys()])
    )
}

/**
 * Get all override names (for debugging)
 */
export function getOverrides(): string[] {
    return Array.from(overrideRegistry.keys())
}

/**
 * Clear all overrides (useful for testing)
 */
export function clearOverrides(): void {
    overrideRegistry.clear()
}

/**
 * Debug: Log registry state
 */
export function debugRegistry(): void {
    console.log('[overridable] Defaults:', Array.from(defaultRegistry.keys()))
    console.log('[overridable] Overrides:', Array.from(overrideRegistry.keys()))
}

// ============================================================================
// Main API: overridable()
// ============================================================================

/**
 * Make a component overridable by clients.
 *
 * @param name - Unique identifier for the component
 * @param DefaultComponent - The default implementation
 * @returns A component that resolves to override or default at render time
 *
 * @example
 * ```tsx
 * // Simple component
 * export const MyButton = overridable('MyButton', (props: ButtonProps) => (
 *   <button {...props} />
 * ));
 *
 * // With memo
 * export const MyList = overridable('MyList', memo((props: ListProps) => (
 *   <ul>{props.items.map(...)}</ul>
 * )));
 *
 * // With forwardRef
 * export const MyInput = overridable('MyInput', forwardRef<HTMLInputElement, InputProps>(
 *   (props, ref) => <input ref={ref} {...props} />
 * ));
 * ```
 */
export function overridable<P extends object>(
    name: string,
    DefaultComponent: ComponentType<P>
): ComponentType<P> {
    // Register the default
    registerDefault(name, DefaultComponent)

    // Create wrapper that resolves at render time
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const OverridableComponent = forwardRef<unknown, P>((props, ref) => {
        const Component = getComponent(name) || DefaultComponent

        // Pass ref if the component supports it
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const componentProps = ref ? { ...props, ref } : props
        return <Component {...(componentProps as any)} />
    })

    // Preserve display name for DevTools
    OverridableComponent.displayName = `Overridable(${name})`

    // Return as the expected type
    return OverridableComponent as unknown as ComponentType<P>
}

// ============================================================================
// Alternative API: createOverridable (for class components or complex cases)
// ============================================================================

/**
 * Create an overridable component with more control.
 * Useful when you need to access the resolved component directly.
 *
 * @example
 * ```tsx
 * const { Component, useResolved } = createOverridable('MyComponent', DefaultImpl);
 *
 * // Use Component directly
 * <Component {...props} />
 *
 * // Or get resolved component
 * const Resolved = useResolved();
 * ```
 */
// export function createOverridable<P extends object>(
//   name: string,
//   DefaultComponent: ComponentType<P>
// ) {
//   registerDefault(name, DefaultComponent);

//   const Component = overridable(name, DefaultComponent);

//   const useResolved = (): ComponentType<P> => {
//     return useMemo(() => {
//       return (getComponent(name) || DefaultComponent) as ComponentType<P>;
//     }, []);
//   };

//   return { Component, useResolved, name };
// }

// ============================================================================
// Convenience: overridable.memo, overridable.forwardRef
// ============================================================================

overridable.memo = function <P extends object>(
    name: string,
    component: ComponentType<P>
): ComponentType<P> {
    return overridable(
        name,
        memo(component as React.ComponentType<P>) as unknown as ComponentType<P>
    )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
overridable.forwardRef = function <T, P extends object>(
    name: string,
    component: React.ForwardRefRenderFunction<T, P>
): React.ForwardRefExoticComponent<
    React.PropsWithoutRef<P> & React.RefAttributes<T>
> {
    // Cast to any to avoid complex generic type issues with forwardRef
    const ForwardedComponent = forwardRef(component as any)
    return overridable(name, ForwardedComponent as any) as any
}

// ============================================================================
// Export everything
// ============================================================================

export default overridable
