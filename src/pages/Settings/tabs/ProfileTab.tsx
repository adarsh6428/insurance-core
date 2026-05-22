/**
 * ProfileTab - User profile information management
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { User } from 'lucide-react';
import { Input } from '@/components/ui';
import { Button } from '@/components/ui/Button';

export const ProfileTab: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
        <User className="w-5 h-5" />
        <h3 className="font-semibold">{t('settings.profileInformation', 'Profile Information')}</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label={t('settings.firstName', 'First Name')} placeholder={t('settings.enterFirstName', 'Enter first name')} defaultValue="John" />
        <Input label={t('settings.lastName', 'Last Name')} placeholder={t('settings.enterLastName', 'Enter last name')} defaultValue="Doe" />
        <Input label={t('settings.email', 'Email')} type="email" placeholder={t('settings.enterEmail', 'Enter email')} defaultValue="john.doe@example.com" />
        <Input label={t('settings.phone', 'Phone')} type="tel" placeholder={t('settings.enterPhone', 'Enter phone')} defaultValue="+91 98765 43210" />
      </div>

      <div className="pt-4">
        <Button>{t('settings.saveChanges', 'Save Changes')}</Button>
      </div>
    </div>
  );
};
