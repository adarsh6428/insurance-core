/**
 * Environment Configuration
 * Configurable API environments that can be selected at runtime
 *
 * This module is overridable. Client apps can call setEnvironments()
 * in their env-setup.ts to provide custom environment configurations.
 *
 * IMPORTANT: All exports are functions (not const values) so that Rollup
 * cannot inline them at build time. This ensures runtime overrides via
 * setEnvironments() work correctly in production builds.
 */

export interface Environment {
    id: string
    name: string
    shortName: string
    apiUrl: string
    description?: string
    /**
     * Comma-separated list of group/client names this environment belongs to.
     * e.g. 'nvest, kiwi, default'
     * Used by client apps to filter which environments appear in the login dropdown.
     */
    groupname?: string
}

/**
 * Default environments (Core app)
 */
const DEFAULT_ENVIRONMENTS: Environment[] = [
    {
        id: 'local',
        name: 'Local',
        shortName: 'LOCAL',
        apiUrl: 'http://localhost:45900',
        description: 'Local development server',
        groupname: 'default',
    },
    {
        id: 'dev',
        name: 'Development',
        shortName: 'DEV',
        apiUrl: 'https://devlin.nvest.in',
        description: 'Development server',
        groupname: 'default, nvest',
    },
    {
        id: 'staging',
        name: 'Staging',
        shortName: 'STAGING',
        apiUrl: 'https://devlin.nvest.in:46000',
        description: 'Demo server',
        groupname: 'default',
    },
    {
        id: 'demo',
        name: 'Demo',
        shortName: 'DEMO',
        apiUrl: 'https://demo.nvest.in:54000',
        description: 'Demo server',
        groupname: 'nvest, default',
    },
    {
        id: 'training',
        name: 'Training',
        shortName: 'TRAINING',
        apiUrl: 'https://devlin.nvest.in:47000',
        description: 'Training server',
        groupname: 'default',
    },
]

/** Mutable store — overridden by client via setEnvironments() */
let _environments: Environment[] = DEFAULT_ENVIRONMENTS

/** Mutable default ID — reads from VITE_DEFAULT_ENVIRONMENT, overridable via setEnvironments() */
let _defaultEnvironmentId = import.meta.env.VITE_DEFAULT_ENVIRONMENT || 'dev'

/**
 * Override environments.
 *
 * - Default (replaceAll=false): merges with core defaults — matching IDs are
 *   overwritten, non-matching defaults are kept.
 * - replaceAll=true: replaces the entire list with only the provided environments.
 *   Use this in client apps to show only the environments relevant to that app.
 *
 * Optionally set the default environment ID.
 * Call this from the client app's env-setup.ts before the app renders.
 */
export function setEnvironments(
    environments: Environment[],
    defaultId?: string,
    replaceAll = false
): void {
    if (replaceAll) {
        _environments = [...environments]
    } else {
        const overrideMap = new Map(environments.map((e) => [e.id, e]))
        _environments = DEFAULT_ENVIRONMENTS.map(
            (def) => overrideMap.get(def.id) || def
        )
        // Add any new environments not in defaults
        for (const env of environments) {
            if (!DEFAULT_ENVIRONMENTS.some((def) => def.id === env.id)) {
                _environments.push(env)
            }
        }
    }
    if (defaultId) {
        _defaultEnvironmentId = defaultId
    }
}

/**
 * Get the current environments list (respects overrides)
 */
export function getEnvironments(): Environment[] {
    return _environments
}

/**
 * Get the current default environment ID (respects runtime overrides)
 */
export function getDefaultEnvironmentId(): string {
    return _defaultEnvironmentId
}

/**
 * Get environment by ID
 */
export function getEnvironmentById(id: string): Environment | undefined {
    return _environments.find((env) => env.id === id)
}

/**
 * Get default environment
 */
export function getDefaultEnvironment(): Environment {
    return getEnvironmentById(_defaultEnvironmentId) || _environments[0]
}

/**
 * Get the core default environments list (before any client overrides).
 * Use this in client apps to resolve URLs for known environment IDs
 * without repeating them in the client config.
 */
export function getDefaultEnvironments(): readonly Environment[] {
    return DEFAULT_ENVIRONMENTS
}

/**
 * Get environments filtered by VITE_ENV_PROFILE groupname.
 * If VITE_ENV_PROFILE is not set, returns all registered environments.
 * Use this in login dropdowns so the list is scoped to the active build profile.
 */
export function getActiveEnvironments(): Environment[] {
    const profile = import.meta.env.VITE_ENV_PROFILE
    if (profile) return getEnvironmentsByGroup(profile)
    return getEnvironments()
}

/**
 * Get all environments belonging to a group.
 * Matches against the comma-separated groupname field (case-insensitive).
 * e.g. getEnvironmentsByGroup('kiwi') returns all envs whose groupname includes 'kiwi'
 */
export function getEnvironmentsByGroup(group: string): Environment[] {
    const target = group.toLowerCase().trim()
    return _environments.filter((env) => {
        if (!env.groupname) return false
        return env.groupname
            .split(',')
            .map((g) => g.trim().toLowerCase())
            .includes(target)
    })
}
