/**
 * SecurityTab - Security settings and password management
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Shield } from 'lucide-react';
import { Input } from '@/components/ui';
import { Button } from '@/components/ui/Button';

export const SecurityTab: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
        <Shield className="w-5 h-5" />
        <h3 className="font-semibold">{t('settings.securitySettings', 'Security Settings')}</h3>
      </div>

      <div className="space-y-4">
        <Input label={t('settings.currentPassword', 'Current Password')} type="password" placeholder={t('settings.enterCurrentPassword', 'Enter current password')} />
        <Input label={t('settings.newPassword', 'New Password')} type="password" placeholder={t('settings.enterNewPassword', 'Enter new password')} />
        <Input label={t('settings.confirmPassword', 'Confirm Password')} type="password" placeholder={t('settings.confirmNewPassword', 'Confirm new password')} />
      </div>

      <div className="pt-4">
        <Button>{t('settings.updatePassword', 'Update Password')}</Button>
      </div>
    </div>
  );
};
