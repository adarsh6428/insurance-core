import type { ComponentType } from 'react'
import type { UserRole } from '@/types'

/**
 * Login component props for client customization.
 * When selectors are hidden, values come from CLIENT_CONFIG and DEFAULT_ENVIRONMENT_ID.
 */
export interface LoginProps {
    /** Show demo login (select role) button - default: true */
    showDemoLogin?: boolean
    /** Show environment selector - default: true */
    showEnvSelector?: boolean
    /** Show registered user (regcode) selector - default: true */
    showRegCodeSelector?: boolean
    /** Show internal (Microsoft SSO) login option - default: true */
    showInternalLogin?: boolean
}

// LoginForm type is now derived from Zod schema — re-exported for backward compatibility
export type { LoginFormData as LoginForm } from './schema'

export interface JwtPayload {
    id: string
    name: string
    rolecode: string
    RegCode: string
    appcode: string
    journeyfilter: string
    nbf: number
    exp: number
    iat: number
}

export interface DemoUser {
    name: string
    email: string
    role: UserRole
    displayName: string
    description: string
    icon: ComponentType<{ className?: string }>
}
