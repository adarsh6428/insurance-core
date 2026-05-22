import { Button, Modal } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { AlertTriangle } from 'lucide-react'

interface ForceLoginModalProps {
    isOpen: boolean
    onConfirm: () => void
    onCancel: () => void
    loading: boolean
}

export const ForceLoginModal = ({
    isOpen,
    onConfirm,
    onCancel,
    loading,
}: ForceLoginModalProps) => {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onCancel}
            size="sm"
            showCloseButton={false}
        >
            <div className="text-center py-2">
                {/* Warning Icon */}
                <div className="mx-auto w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-4">
                    <AlertTriangle className="w-7 h-7 text-amber-600 dark:text-amber-400" />
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {t('auth.alreadyLoggedIn', 'Session Active')}
                </h3>

                {/* Description */}
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-6 max-w-70 mx-auto leading-relaxed">
                    {t(
                        'auth.alreadyLoggedInMessage',
                        'This account is currently signed in elsewhere. Continuing will end that session.'
                    )}
                </p>

                {/* Buttons */}
                <div className="flex gap-3 justify-center">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onCancel}
                        className="min-w-25"
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onConfirm}
                        loading={loading}
                        className="min-w-25"
                    >
                        {t('auth.forceLogin', 'Continue')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}
