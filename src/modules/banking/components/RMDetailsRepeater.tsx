/**
 * RMDetailsRepeater - Reusable RM Details repeater component
 * Used across CashDeposit, BankGuarantee, and CreditLine forms
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Plus, Trash2, UserCog, Hash, User } from 'lucide-react';
import { FormSection, Input } from '@/components/ui';

export interface RMDetail {
  id: string;
  rmid: string;
  rmname: string;
}

interface RMDetailsRepeaterProps {
  rmdetails: RMDetail[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, field: 'rmid' | 'rmname', value: string) => void;
  disabled?: boolean;
  className?: string;
}

export const RMDetailsRepeater: React.FC<RMDetailsRepeaterProps> = ({
  rmdetails,
  onAdd,
  onRemove,
  onUpdate,
  disabled = false,
  className = '',
}) => {
  const { t } = useTranslation();

  return (
    <FormSection
      icon={<UserCog />}
      title={t('common.rmDetails', 'RM Details')}
      subtitle={t('common.rmDetailsDesc', 'Relationship manager information (optional)')}
      theme="violet"
      className={className}
      action={
        !disabled && rmdetails.length > 0 && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-md transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('common.add', 'Add')}
          </button>
        )
      }
    >
      {rmdetails.length === 0 ? (
        <div className="text-center py-6">
          <UserCog className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
            {t('common.noRMAdded', 'No relationship managers added')}
          </p>
          {!disabled && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              {t('common.addRM', 'Add RM')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {rmdetails.map((rm, index) => (
            <div
              key={rm.id}
              className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
            >
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={`${t('common.rmId', 'RM ID')} ${index + 1}`}
                  size="sm"
                  value={rm.rmid}
                  onChange={(e) => !disabled && onUpdate(rm.id, 'rmid', e.target.value)}
                  placeholder={t('common.enterRmId', 'Enter RM ID')}
                  leftIcon={<Hash />}
                  locked={disabled}
                />
                <Input
                  label={`${t('common.rmName', 'RM Name')} ${index + 1}`}
                  size="sm"
                  value={rm.rmname}
                  onChange={(e) => !disabled && onUpdate(rm.id, 'rmname', e.target.value)}
                  placeholder={t('common.enterRmName', 'Enter RM name')}
                  leftIcon={<User />}
                  locked={disabled}
                />
              </div>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onRemove(rm.id)}
                  className="mt-6 p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </FormSection>
  );
};

export default RMDetailsRepeater;
