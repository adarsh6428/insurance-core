import { useEffect, useState } from 'react'
import { overridable } from '@/lib/overridable'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { applyPresetTheme } from '@/components/ui/ThemeSwitcher'
import { getClientConfig } from '@/config/client'
import { useTranslation } from '@/context/LanguageContext'
import { Building2, Globe } from 'lucide-react'
import type { LoginProps } from './types'
import { useLogin } from './hooks/useLogin'
import { LeftPanel } from './components/LeftPanel'
import { ConfigSelectors } from './components/ConfigSelectors'
import { LoginFormView } from './components/LoginFormView'
import { InternalLoginView } from './components/InternalLoginView'
import { DemoRoleSelect } from './components/DemoRoleSelect'
import { ForceLoginModal } from './components/ForceLoginModal'

type LoginMode = 'internal' | 'external'

const LoginComponent = ({
    showDemoLogin = true,
    showEnvSelector = true,
    showRegCodeSelector = true,
    showInternalLogin = true,
}: LoginProps) => {
    const {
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
        isDark,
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
    } = useLogin({ showEnvSelector, showRegCodeSelector })

    const { t } = useTranslation()
    const [loginMode, setLoginMode] = useState<LoginMode>(
        showInternalLogin ? 'internal' : 'external'
    )

    // Always reset to Nvest brand theme on login page + clear session flag
    useEffect(() => {
        sessionStorage.removeItem('theme-applied')
        const clientKey = getClientConfig().shortName.toLowerCase()
        applyPresetTheme(clientKey)
    }, [])

    return (
        <div className="min-h-screen bg-primary-900 flex items-center justify-center p-4 relative">
            {/* Language Switcher - Top Right */}
            <div className="absolute top-4 right-4 z-50">
                <LanguageSwitcher />
            </div>

            <div className="w-full max-w-5xl flex rounded-2xl shadow-2xl overflow-hidden ring-1 ring-white/10">
                {/* Left Panel */}
                <LeftPanel />

                {/* Right Panel */}
                <div className="w-full lg:w-1/2 p-5 lg:p-6 bg-white dark:bg-slate-900">
                    {/* Config Selectors Row */}
                    {(showRegCodeSelector || showEnvSelector) && (
                        <ConfigSelectors
                            showRegCodeSelector={showRegCodeSelector}
                            showEnvSelector={showEnvSelector}
                            configsLoading={configsLoading}
                            availableConfigs={availableConfigs}
                            selectedRegCode={selectedConfig?.regCode || ''}
                            envId={localEnv.id}
                            onConfigChange={handleConfigChange}
                            onEnvChange={handleEnvChange}
                        />
                    )}

                    {/* Login Mode Toggle — hidden when only external login is available */}
                    {showInternalLogin && (
                        <div
                            className="mb-4 flex rounded-lg bg-gray-100 dark:bg-slate-800 p-0.5 gap-0.5"
                            role="tablist"
                            aria-label={t('auth.loginMode', 'Login mode')}
                        >
                            {(['internal', 'external'] as const).map((mode) => {
                                const isActive = loginMode === mode
                                const Icon =
                                    mode === 'internal' ? Building2 : Globe
                                const label =
                                    mode === 'internal'
                                        ? t('auth.internal', 'Internal')
                                        : t('auth.external', 'External')
                                return (
                                    <button
                                        key={mode}
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setLoginMode(mode)}
                                        className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 cursor-pointer ${
                                            isActive
                                                ? 'bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-300 shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                        <span>{label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    {/*
                     * All tab panels share the same grid cell (col-start-1 row-start-1).
                     * The grid auto-sizes to the tallest child, so the card never changes height.
                     * Inactive panels use invisible+pointer-events-none instead of unmounting.
                     */}
                    {/*
                     * Grid stacking: Internal + External share the same cell.
                     * Grid auto-sizes to the taller of the two — card height stays stable.
                     * DemoRoleSelect is absolute-positioned so it doesn't inflate height.
                     */}
                    <div
                        className={`${showInternalLogin ? 'grid' : ''} relative`}
                    >
                        {/* Internal Login (Microsoft SSO) — centered vertically */}
                        {showInternalLogin && (
                            <div
                                className={`col-start-1 row-start-1 flex items-center transition-opacity duration-200 ${
                                    loginMode === 'internal'
                                        ? 'opacity-100'
                                        : 'opacity-0 pointer-events-none invisible'
                                }`}
                            >
                                <InternalLoginView
                                    loading={loading}
                                    onMicrosoftLogin={handleMicrosoftLogin}
                                    showDemoLogin={true}
                                    onShowDemoLogin={() =>
                                        setShowRoleSelect(true)
                                    }
                                />
                            </div>
                        )}

                        {/* Demo Role Select */}
                        {showDemoLogin && (
                            <div
                                className={`absolute inset-0 z-10 bg-white dark:bg-slate-900 transition-opacity duration-200 overflow-y-auto ${
                                    loginMode === 'internal' && showRoleSelect
                                        ? 'opacity-100'
                                        : 'opacity-0 pointer-events-none invisible'
                                }`}
                            >
                                <DemoRoleSelect
                                    demoUsers={demoUsers}
                                    roleOptions={roleOptions}
                                    onSelectRole={handleQuickLogin}
                                    onBack={() => setShowRoleSelect(false)}
                                />
                            </div>
                        )}

                        {/* External Login (Email & Password) */}
                        <div
                            className={`${showInternalLogin ? 'col-start-1 row-start-1' : ''} transition-opacity duration-200 ${
                                loginMode === 'external'
                                    ? 'opacity-100'
                                    : 'opacity-0 pointer-events-none invisible'
                            }`}
                        >
                            <LoginFormView
                                form={form}
                                onSubmit={onSubmit}
                                showPassword={showPassword}
                                onTogglePassword={() =>
                                    setShowPassword(!showPassword)
                                }
                                captchaRef={captchaRef}
                                onCaptchaVerify={handleCaptchaVerify}
                                onCaptchaExpire={handleCaptchaExpire}
                                onCaptchaError={handleCaptchaError}
                                captchaTheme={isDark ? 'dark' : 'light'}
                                loading={loading}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Force Login Confirmation Modal */}
            <ForceLoginModal
                isOpen={showForceLoginModal}
                onConfirm={handleForceLogin}
                onCancel={handleCancelForceLogin}
                loading={loading}
            />
        </div>
    )
}

// Export the base component for client overrides (avoids circular rendering)
export { LoginComponent }

// Make Login overridable by client apps
export const Login = overridable('Login', LoginComponent)
