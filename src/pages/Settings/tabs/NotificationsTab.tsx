/**
 * NotificationsTab - Notification preferences management
 */
import React, { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Bell } from 'lucide-react';

export const NotificationsTab: React.FC = () => {
  const { t } = useTranslation();
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [pushNotifs, setPushNotifs] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
        <Bell className="w-5 h-5" />
        <h3 className="font-semibold">{t('settings.notificationPreferences', 'Notification Preferences')}</h3>
      </div>

      <div className="space-y-4">
        <label className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-100">{t('settings.emailNotifications', 'Email Notifications')}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('settings.emailNotificationsDesc', 'Receive updates via email')}</p>
          </div>
          <input
            type="checkbox"
            checked={emailNotifs}
            onChange={(e) => setEmailNotifs(e.target.checked)}
            className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
          />
        </label>

        <label className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-100">{t('settings.pushNotifications', 'Push Notifications')}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('settings.pushNotificationsDesc', 'Browser push notifications')}</p>
          </div>
          <input
            type="checkbox"
            checked={pushNotifs}
            onChange={(e) => setPushNotifs(e.target.checked)}
            className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
          />
        </label>
      </div>
    </div>
  );
};
