import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { jwtDecode } from 'jwt-decode'

import { getClientConfig } from '@/config/client'
import {
    getDefaultEnvironment,
    getEnvironments,
    type Environment,
} from '@/config/environments'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchCompanyConfigs,
    type CompanyConfig,
} from '@/services/engagementService'
import {
    loginAPi,
    fetchRoleMasterOptions,
    fetchUserRole,
    type RoleOption,
} from '@/services/loginConfigService'
import { useAuthStore } from '@/store/authStore'
import { useTemplateAccessStore } from '@/store/templateAccessStore'
import { useThemeStore } from '@/store/themeStore'
import { useDarkMode } from '@/hooks/useDarkMode'
import { logger } from '@/utils/logger'
import {
    SECURE_STORAGE_KEYS,
    setSecureSessionItem,
    getSecureSessionItem,
    removeSecureSessionItem,
} from '@/utils/secureStorage'
import { toast } from '@/utils/toast'
import type { CaptchaRef, CaptchaVerification } from '@/components/ui/Captcha'
import type { UserRole } from '@/types'
import {
    getMsalInstance,
    handleMsalRedirect,
    LOGIN_SCOPES,
    isMicrosoftSsoConfigured,
} from '@/config/msal'

import type { LoginProps, LoginForm, JwtPayload, DemoUser } from '../types'
import { loginSchema } from '../schema'
import { getDemoUsers, ROLE_IDS } from '../constants'

export function useLogin({
    showEnvSelector = true,
    showRegCodeSelector = true,
}: LoginProps) {
    const navigate = useNavigate()
    const {
        login,
        setSelectedConfig: saveConfigToStore,
        selectedEnvironment,
        setSelectedEnvironment,
    } = useAuthStore()
    const { theme } = useThemeStore()
    const { isDark } = useDarkMode()
    const { t } = useTranslation()

    /* ---- State ---- */

    const [loading, setLoading] = useState(false)
    const [showRoleSelect, setShowRoleSelect] = useState(false)
    const [availableConfigs, setAvailableConfigs] = useState<CompanyConfig[]>(
        []
    )
    const [configsLoading, setConfigsLoading] = useState(showRegCodeSelector)
    const [selectedConfig, setSelectedConfig] = useState<CompanyConfig | null>(
        !showRegCodeSelector
            ? ({
                  regCode: getClientConfig().regCode,
                  companyCode: getClientConfig().companyCode,
                  name: getClientConfig().regCode,
              } as CompanyConfig)
            : null
    )

    const defaultEnv = !showEnvSelector
        ? getDefaultEnvironment()
        : selectedEnvironment
    const [localEnv, setLocalEnv] = useState<Environment>(defaultEnv)

    const [captchaVerified, setCaptchaVerified] = useState(false)
    const [captchaToken, setCaptchaToken] = useState<string | null>(null)
    const captchaRef = useRef<CaptchaRef>(null)

    const [showForceLoginModal, setShowForceLoginModal] = useState(false)
    const [pendingCredentials, setPendingCredentials] = useState<{
        email: string
        password: string
    } | null>(null)

    const [showPassword, setShowPassword] = useState(false)
    const [roleOptions, setRoleOptions] = useState<RoleOption[]>([])

    const demoUsers = useMemo(() => {
        const allUsers = getDemoUsers(t)
        const { CONFIG: _, ...rest } = allUsers
        return rest as Partial<Record<UserRole, DemoUser>>
    }, [t])

    /* ---- Form ---- */

    const form = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
        mode: 'onBlur',
        defaultValues: { email: '', password: '' },
    })

    /* ---- Effects ---- */

    // Sync store environment on mount when selector is hidden
    useEffect(() => {
        if (!showEnvSelector) setSelectedEnvironment(localEnv)
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // Fetch available company configs on mount and when environment changes
    useEffect(() => {
        if (!showRegCodeSelector) return

        const loadConfigs = async () => {
            setConfigsLoading(true)
            const configs = await fetchCompanyConfigs()
            if (configs.length > 0) {
                setAvailableConfigs(configs)
                setSelectedConfig((prev) => {
                    // 1. If already selected in this session, keep it
                    if (prev) {
                        return (
                            configs.find((c) => c.regCode === prev.regCode) ||
                            prev
                        )
                    }
                    // 2. Restore from persisted auth store (last login's selection)
                    const persistedRegCode =
                        useAuthStore.getState().selectedConfig.regcode
                    if (persistedRegCode) {
                        const persisted = configs.find(
                            (c) => c.regCode === persistedRegCode
                        )
                        if (persisted) return persisted
                    }
                    // 3. Fall back to client config default, then first available
                    return (
                        configs.find(
                            (c) => c.regCode === getClientConfig().regCode
                        ) || configs[0]
                    )
                })
            }
            setConfigsLoading(false)
        }

        loadConfigs()
    }, [showRegCodeSelector, localEnv.id])
    // Fetch role master options when selected config changes
    useEffect(() => {
        if (!selectedConfig) return
        fetchRoleMasterOptions()
            .then((options) =>
                setRoleOptions(
                    options.filter((o) => o.value.toUpperCase() !== 'SETUP')
                )
            )
            .catch((err) => logger.error('Login', 'Failed to fetch roles', err))
    }, [selectedConfig?.regCode])

    /* ---- Shared helpers (DRY) ---- */

    const resetCaptcha = () => {
        captchaRef.current?.reset()
        setCaptchaVerified(false)
        setCaptchaToken(null)
    }

    /** Post-login: store config, set environment, fetch template access, navigate */
    const completeLoginFlow = () => {
        if (selectedConfig) {
            saveConfigToStore({
                companycode: selectedConfig.companyCode,
                regcode: selectedConfig.regCode,
                appcode: getClientConfig().appCode,
                regtype: selectedConfig.regtype,
            })
        }

        setSelectedEnvironment(localEnv)

        // Fetch template-based access (fire-and-forget, non-blocking)
        // ModulePortal waits for isLoaded before rendering modules
        const config = useAuthStore.getState().selectedConfig
        useTemplateAccessStore
            .getState()
            .fetchTemplateAccess(config.regcode, config.companycode)

        // Always go to ModulePortal — it handles single-module auto-select
        // after template access is loaded, ensuring template filtering applies
        navigate('/modules')
    }

    /* ---- Core login API ---- */

    const performLogin = async (
        email: string,
        password: string,
        isForceLogin = false,
        loginUserType: 'DEFAULTLOGIN' | 'SSOLOGIN' = 'DEFAULTLOGIN'
    ) => {
        const isSso = loginUserType === 'SSOLOGIN'
        const apiResponse = await loginAPi({
            url: `/usermanagement/api/ValidateUser`,
            payload: {
                ...(isSso
                    ? { accesstoken: email }
                    : { userid: email, password }),
                loginUserType,
                ...(!isSso && { captchaToken }),
                ...(isForceLogin && { isforcelogin: true }),
            },
        })

        // Check for ALREADYLOGGEDIN error
        if (
            apiResponse?.statusCode === 400 &&
            Array.isArray(apiResponse?.message)
        ) {
            const alreadyLoggedIn = apiResponse.message.find(
                (msg: { key?: string }) => msg.key === 'ALREADYLOGGEDIN'
            )
            if (alreadyLoggedIn) {
                return { alreadyLoggedIn: true, response: apiResponse }
            }
        }

        if (apiResponse?.statusCode !== 200) {
            let errorMsg = 'Login failed'
            if (Array.isArray(apiResponse?.message)) {
                errorMsg = apiResponse.message
                    .map((m: { value?: string }) => m.value)
                    .join(', ')
            } else if (typeof apiResponse?.message === 'string') {
                errorMsg = apiResponse.message
            }
            throw new Error(errorMsg)
        }

        return { alreadyLoggedIn: false, response: apiResponse }
    }

    const handleLoginSuccess = (apiResponse: { response?: unknown }) => {
        const responseData = apiResponse?.response as
            | {
                  userid?: string
                  userrole?: string
                  tokendetails?: {
                      accesstoken?: string
                      refreshtoken?: string
                  }
              }
            | undefined

        const accessToken = responseData?.tokendetails?.accesstoken
        const refreshToken = responseData?.tokendetails?.refreshtoken

        if (!accessToken && !refreshToken) {
            throw new Error('JWT token missing')
        }

        const decoded = jwtDecode<JwtPayload>(accessToken || '')
        const userRole = (responseData?.userrole ||
            decoded.rolecode ||
            'SALES') as UserRole

        login({
            id: responseData?.userid || '',
            name: decoded.name || responseData?.userid || '',
            email: responseData?.userid || '',
            role: userRole,
        })

        setSecureSessionItem(
            SECURE_STORAGE_KEYS.REFRESH_TOKEN,
            refreshToken || ''
        )
        setSecureSessionItem(
            SECURE_STORAGE_KEYS.ACCESS_TOKEN,
            accessToken || ''
        )

        toast.success(t('auth.loginSuccess'))
        completeLoginFlow()
    }

    /* ---- Handlers ---- */

    const onSubmit = async (data: LoginForm) => {
        // Verify captcha inline on sign in — skip if already verified
        if (!captchaVerified && !captchaRef.current?.verify()) {
            return
        }

        setLoading(true)
        try {
            const result = await performLogin(data.email, data.password)

            if (result.alreadyLoggedIn) {
                setPendingCredentials({
                    email: data.email,
                    password: data.password,
                })
                setShowForceLoginModal(true)
                return
            }

            handleLoginSuccess(result.response)
        } catch (error) {
            logger.error('Login', 'Login failed', error)
            resetCaptcha()
            toast.error(
                error instanceof Error ? error.message : t('auth.loginFailed')
            )
        } finally {
            setLoading(false)
        }
    }

    const handleForceLogin = async () => {
        if (!pendingCredentials) return

        setShowForceLoginModal(false)
        setLoading(true)

        try {
            const result = await performLogin(
                pendingCredentials.email,
                pendingCredentials.password,
                true
            )
            handleLoginSuccess(result.response)
        } catch (error) {
            logger.error('Login', 'Force login failed', error)
            resetCaptcha()
            toast.error(
                error instanceof Error ? error.message : t('auth.loginFailed')
            )
        } finally {
            setLoading(false)
            setPendingCredentials(null)
        }
    }

    const handleCancelForceLogin = () => {
        setShowForceLoginModal(false)
        setPendingCredentials(null)
    }

    const handleQuickLogin = (role: string) => {
        setLoading(true)
        setTimeout(() => {
            const knownUser = demoUsers[role as UserRole]
            const userRole = role as UserRole

            login({
                id: knownUser ? ROLE_IDS[userRole] : `${role}001`,
                name: knownUser?.name ?? `Demo ${role}`,
                email:
                    knownUser?.email ?? `demo.${role.toLowerCase()}@demo.com`,
                role: userRole,
                isDemoUser: true,
            })
            setLoading(false)
            completeLoginFlow()
        }, 500)
    }

    const handleCaptchaVerify = (verification: CaptchaVerification) => {
        setCaptchaVerified(true)
        setCaptchaToken(verification.token)
        logger.info('Login', `CAPTCHA verified (${verification.type})`)
    }

    const handleCaptchaExpire = () => {
        setCaptchaVerified(false)
        setCaptchaToken(null)
        logger.info('Login', 'CAPTCHA expired')
    }

    const handleCaptchaError = (error: Error) => {
        setCaptchaVerified(false)
        setCaptchaToken(null)
        logger.error('Login', 'CAPTCHA error', error)
    }

    // Handle Microsoft redirect response when app loads back after SSO
    // Only runs when there's a saved config (set before redirect) — prevents
    // re-login on normal navigation to /login (e.g. after logout)
    useEffect(() => {
        if (!isMicrosoftSsoConfigured()) return
        if (!getSecureSessionItem(SECURE_STORAGE_KEYS.MSAL_LOGIN_CONFIG)) return

        const processRedirect = async () => {
            try {
                const result = await handleMsalRedirect()
                if (result?.account) {
                    // Restore config saved before redirect
                    const savedData = getSecureSessionItem<{
                        config: Record<string, string>
                        env: Environment
                    }>(SECURE_STORAGE_KEYS.MSAL_LOGIN_CONFIG)
                    if (savedData) {
                        const { config, env } = savedData
                        if (config) {
                            saveConfigToStore({
                                companycode: config.companyCode,
                                regcode: config.regCode,
                                appcode: getClientConfig().appCode,
                                regtype: config.regtype,
                            })
                        }
                        if (env) {
                            setSelectedEnvironment(env)
                        }
                        removeSecureSessionItem(
                            SECURE_STORAGE_KEYS.MSAL_LOGIN_CONFIG
                        )
                    }

                    // Fetch user role from backend for SSO user
                    const userRoleCode = await fetchUserRole(
                        result.account.username
                    )
                    const ssoRole = (userRoleCode || 'SETUP') as UserRole

                    // Set user data from Microsoft account
                    // Use email as id so axios headers send email in 'id' and 'userid'
                    login({
                        id: result.account.username,
                        name: result.account.name || result.account.username,
                        email: result.account.username,
                        role: ssoRole,
                    })

                    // Grant full module access since SSO has no backend JWT
                    useTemplateAccessStore.getState().grantFullAccess()

                    // Fetch template-based access (fire-and-forget)
                    const ssoConfig = useAuthStore.getState().selectedConfig
                    useTemplateAccessStore
                        .getState()
                        .fetchTemplateAccess(
                            ssoConfig.regcode,
                            ssoConfig.companycode
                        )
                    toast.success(t('auth.loginSuccess'))
                    navigate('/modules')
                }
            } catch (error) {
                logger.error('Login', 'Microsoft SSO redirect failed', error)
                toast.error(
                    error instanceof Error
                        ? error.message
                        : t('auth.ssoFailed', 'Microsoft sign-in failed')
                )
            }
        }

        processRedirect()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const handleMicrosoftLogin = async () => {
        setLoading(true)
        try {
            // Save selected config/env before redirect so we can restore after (encrypted)
            setSecureSessionItem(SECURE_STORAGE_KEYS.MSAL_LOGIN_CONFIG, {
                config: selectedConfig,
                env: localEnv,
            })

            // Clear persisted auth state so when Microsoft redirects back,
            // the app loads fresh with isAuthenticated=false → login page mounts
            sessionStorage.removeItem('auth-storage')

            const msalInstance = await getMsalInstance()
            await msalInstance.loginRedirect(LOGIN_SCOPES)
        } catch (error) {
            logger.error('Login', 'Microsoft SSO failed', error)
            toast.error(
                error instanceof Error
                    ? error.message
                    : t('auth.ssoFailed', 'Microsoft sign-in failed')
            )
            setLoading(false)
        }
    }

    const handleConfigChange = (value: string) => {
        const config = availableConfigs.find((c) => c.regCode === value)
        if (config) {
            setSelectedConfig(config)
            saveConfigToStore({
                companycode: config.companyCode,
                regcode: config.regCode,
                regtype: config.regtype,
                appcode: getClientConfig().appCode,
            })
        }
    }

    const handleEnvChange = (value: string) => {
        const env = getEnvironments().find((e) => e.id === value)
        if (env) {
            setLocalEnv(env)
            setSelectedEnvironment(env)
        }
    }

    return {
        // State
        loading,
        showRoleSelect,
        setShowRoleSelect,
        availableConfigs,
        configsLoading,
        selectedConfig,
        localEnv,
        captchaRef,
        showPassword,
        setShowPassword,
        showForceLoginModal,
        demoUsers,
        roleOptions,
        form,
        theme,
        isDark,

        // Handlers
        onSubmit,
        handleQuickLogin,
        handleForceLogin,
        handleCancelForceLogin,
        handleCaptchaVerify,
        handleCaptchaExpire,
        handleCaptchaError,
        handleMicrosoftLogin,
        handleConfigChange,
        handleEnvChange,
    }
}
