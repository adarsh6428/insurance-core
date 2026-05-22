import React, { useMemo } from 'react';
import { Clock, IndianRupee, FileText, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { useAuthStore } from '@/store/authStore';
import { QuickAction } from '../../../types/dashboard.types';

/**
 * Hook to get role-based quick action cards for the dashboard
 */
export const useQuickActions = () => {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const isUW = user?.role === 'UW';

  const quickActions = useMemo<QuickAction[]>(() => {
    if (isUW) {
      return [
        {
          title: t('dashboard.reviewApplications'),
          description: t('dashboard.casesInQueue', { count: 34 }),
          icon: React.createElement(FileText, { className: "w-5 h-5" }),
          href: '/workspace',
          accentColor: 'amber',
        },
        {
          title: t('dashboard.referredCases'),
          description: t('dashboard.casesNeedAttention', { count: 8 }),
          icon: React.createElement(AlertTriangle, { className: "w-5 h-5" }),
          href: '/workspace?filter=referred',
          accentColor: 'rose',
        },
      ];
    }

    return [
      {
        title: t('dashboard.pendingDocuments'),
        description: t('dashboard.applicationsWaiting', { count: 5 }),
        icon: React.createElement(Clock, { className: "w-5 h-5" }),
        href: '/applications?status=pending_documents',
        accentColor: 'amber',
      },
      {
        title: t('dashboard.collectPayment'),
        description: t('dashboard.paymentsPending', { count: 3 }),
        icon: React.createElement(IndianRupee, { className: "w-5 h-5" }),
        href: '/payments',
        accentColor: 'emerald',
      },
    ];
  }, [isUW, t]);

  return quickActions;
};
