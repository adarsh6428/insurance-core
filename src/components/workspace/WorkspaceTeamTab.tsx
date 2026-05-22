/**
 * WorkspaceTeamTab - Grid of team member cards
 */
import React from 'react';
import { Users } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { clsx } from 'clsx';
import { WorkspaceTeamCard } from './WorkspaceTeamCard';
import type { WorkspaceTeamTabProps } from './types';

export const WorkspaceTeamTab: React.FC<WorkspaceTeamTabProps> = ({
  teamMembers,
  onMemberClick,
  renderStats,
  emptyState,
  className,
}) => {
  const { t } = useTranslation();

  // Empty state
  if (teamMembers.length === 0) {
    const icon = emptyState?.icon || <Users className="w-12 h-12" />;
    const title = emptyState?.title || t('workspace.noTeamMembers', 'No team members');
    const message = emptyState?.message;

    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="text-gray-300 dark:text-gray-600 mb-4">
          {icon}
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
          {title}
        </h3>
        {message && (
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'grid sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4',
        className
      )}
    >
      {teamMembers.map((member, index) => (
        <WorkspaceTeamCard
          key={member.id}
          member={member}
          onClick={() => onMemberClick(member)}
          renderStats={renderStats}
          animationDelay={index * 75}
        />
      ))}
    </div>
  );
};
