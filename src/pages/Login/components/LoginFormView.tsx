import type { LegacyRef } from 'react'
import { FormProvider, type UseFormReturn } from 'react-hook-form'
import { Button } from '@/components/ui'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import {
    Captcha,
    type CaptchaRef,
    type CaptchaVerification,
} from '@/components/ui/Captcha'
import { useTranslation } from '@/context/LanguageContext'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import type { LoginForm } from '../types'

interface LoginFormViewProps {
    form: UseFormReturn<LoginForm>
    onSubmit: (data: LoginForm) => void
    showPassword: boolean
    onTogglePassword: () => void
    captchaRef: LegacyRef<CaptchaRef>
    onCaptchaVerify: (verification: CaptchaVerification) => void
    onCaptchaExpire: () => void
    onCaptchaError: (error: Error) => void
    captchaTheme: 'dark' | 'light'
    loading: boolean
}

export const LoginFormView = ({
    form,
    onSubmit,
    showPassword,
    onTogglePassword,
    captchaRef,
    onCaptchaVerify,
    onCaptchaExpire,
    onCaptchaError,
    captchaTheme,
    loading,
}: LoginFormViewProps) => {
    const { t } = useTranslation()

    return (
        <>
            <h2 className="text-lg font-bold mb-1 text-gray-900 dark:text-white">
                {t('auth.welcomeBack')}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                {t('auth.signInContinue')}
            </p>

            <FormProvider {...form}>
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-3"
                    autoComplete="on"
                >
                    {/* Credentials Card */}
                    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 p-3 space-y-3">
                        <RHFTextInput
                            name="email"
                            label={t('auth.email')}
                            fieldType="email"
                            placeholder={t('auth.enterEmail')}
                            startAdornment={<Mail className="w-4 h-4" />}
                            size="sm"
                            autoComplete="email"
                        />

                        <RHFTextInput
                            name="password"
                            label={t('auth.password')}
                            fieldType={showPassword ? 'text' : 'password'}
                            placeholder={t('auth.enterPassword')}
                            startAdornment={<Lock className="w-4 h-4" />}
                            endAdornment={
                                <button
                                    type="button"
                                    onClick={onTogglePassword}
                                    className="p-1 rounded-md text-gray-400 hover:text-primary-500 hover:bg-gray-100 dark:hover:bg-slate-600 dark:hover:text-primary-400 transition-colors cursor-pointer"
                                    tabIndex={-1}
                                    aria-label={
                                        showPassword
                                            ? t(
                                                  'auth.hidePassword',
                                                  'Hide password'
                                              )
                                            : t(
                                                  'auth.showPassword',
                                                  'Show password'
                                              )
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff className="w-4 h-4" />
                                    ) : (
                                        <Eye className="w-4 h-4" />
                                    )}
                                </button>
                            }
                            size="sm"
                            autoComplete="current-password"
                        />
                    </div>

                    {/* CAPTCHA */}
                    <Captcha
                        ref={captchaRef}
                        onVerify={onCaptchaVerify}
                        onExpire={onCaptchaExpire}
                        onError={onCaptchaError}
                        theme={captchaTheme}
                        action="login"
                        difficulty="easy"
                        disabled={loading}
                    />

                    <Button
                        type="submit"
                        className="w-full"
                        size="sm"
                        loading={loading}
                    >
                        {t('auth.signIn')}
                    </Button>
                </form>
            </FormProvider>
        </>
    )
}
