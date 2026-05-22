/**
 * @nvest/insurance-core
 *
 * Core package for Insurance Application UI
 * Provides base components, registry, and styles that clients can override
 */

// Overridable component system - Simple runtime overrides
export {
    overridable,
    override,
    hasOverride,
    getOverrides,
    getRegisteredComponents,
    clearOverrides,
    debugRegistry,
} from './lib'

// Registry - Component DI system (legacy, for slot-based components)
export {
    registry,
    ComponentProvider,
    useComponent,
    useRegisteredComponent,
    useRegistry,
    registerDefault,
    register,
    getComponent,
} from './lib/registry'

// Components - BankDetailsSection moved to src/modules/banking/components/BankDetailsSection

// Client Configuration - Runtime initialization for client apps
export {
    initializeClientConfig,
    getClientConfig,
    getDefaultClientConfig,
    getAssetPath,
    type ClientConfig,
} from './config/client'

// Theme - Must be initialized after client config
export { initializeTheme } from './components/ui/ThemeSwitcher'
