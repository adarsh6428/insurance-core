import React from 'react';
import { clsx } from 'clsx';
import { StatCard } from '../ui/Card';
import { DashboardStat } from '../../types/dashboard.types';

interface DashboardStatsGridProps {
  stats: DashboardStat[];
}

export const DashboardStatsGrid: React.FC<DashboardStatsGridProps> = React.memo(({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={clsx('animate-fade-in-stable', `animate-delay-${index + 1}`)}
        >
          <StatCard
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            trend={stat.trend}
            trendDirection={stat.trendDirection}
            iconBgColor={stat.iconBgColor}
            iconColor={stat.iconColor}
          />
        </div>
      ))}
    </div>
  );
});

DashboardStatsGrid.displayName = 'DashboardStatsGrid';
