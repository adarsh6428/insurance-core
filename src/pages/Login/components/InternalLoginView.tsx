import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Loader2, Shield, User } from 'lucide-react'
import { MicrosoftIcon } from '@/assets/MicrosoftIcon'

interface InternalLoginViewProps {
    loading: boolean
    onMicrosoftLogin: () => void
    showDemoLogin: boolean
    onShowDemoLogin: () => void
}

export const InternalLoginView = ({
    loading,
    onMicrosoftLogin,
    showDemoLogin,
    onShowDemoLogin,
}: InternalLoginViewProps) => {
    const { t } = useTranslation()

    return (
        <div className="w-full">
            <h2 className="text-lg font-bold mb-1 text-gray-900 dark:text-white">
                {t('auth.welcomeBack')}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                {t(
                    'auth.internalSignIn',
                    'Sign in with your organization account'
                )}
            </p>

            {/* SSO Card */}
            <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 p-5">
                <div className="flex flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center mb-3">
                        <Shield className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('auth.ssoTitle', 'Single Sign-On')}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                        {t(
                            'auth.ssoDescription',
                            'Securely authenticate with your corporate identity provider'
                        )}
                    </p>
                    <Button
                        variant="outline"
                        onClick={onMicrosoftLogin}
                        disabled={loading}
                        className="rounded-md! border-border! bg-white! dark:bg-slate-700! hover:bg-gray-50! dark:hover:bg-slate-600! active:bg-gray-100! h-10.25! px-5! gap-3 w-full sm:w-auto"
                    >
                        {loading ? (
                            <Loader2 className="w-5.25 h-5.25 animate-spin text-muted-foreground" />
                        ) : (
                            <MicrosoftIcon />
                        )}
                        <span className="text-muted-foreground text-[15px] font-semibold leading-none whitespace-nowrap">
                            {t(
                                'auth.signInWithMicrosoft',
                                'Sign in with Microsoft'
                            )}
                        </span>
                    </Button>
                </div>
            </div>

            {showDemoLogin && (
                <>
                    {/* Divider */}
                    <div className="relative my-4">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-200 dark:border-slate-700" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                            <span className="px-2 bg-white dark:bg-slate-900 text-gray-400 dark:text-gray-500">
                                {t('auth.orDemoAccess', 'or try a demo')}
                            </span>
                        </div>
                    </div>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onShowDemoLogin}
                        className="w-full"
                        icon={<User className="w-4 h-4" />}
                        iconPosition="left"
                    >
                        {t('auth.demoLogin')}
                    </Button>
                </>
            )}
        </div>
    )
}
