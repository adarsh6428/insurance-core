/**
 * RelativeDate - Shows a formatted date with a relative time label underneath
 * e.g. "11-Feb-2026" with "(2d ago)" below it
 */
import React, { useMemo } from 'react';
import { clsx } from 'clsx';

interface RelativeDateProps {
  /** The formatted date string to display as primary text */
  formattedDate: string;
  /** Raw date string (ISO / parseable) used to compute the relative label */
  rawDate: string;
  /** Extra classes on the wrapper */
  className?: string;
}

const getRelativeLabel = (dateStr: string): string => {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateDay = new Date(date);
  dateDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (today.getTime() - dateDay.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays === -1) return 'Tomorrow';
  if (diffDays > 1 && diffDays <= 30) return `${diffDays}d ago`;
  if (diffDays < -1 && diffDays >= -30) return `In ${Math.abs(diffDays)}d`;
  return '';
};

const getRelativeColor = (dateStr: string): string => {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateDay = new Date(date);
  dateDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (today.getTime() - dateDay.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return 'text-primary-600 dark:text-primary-400 font-medium';
  if (Math.abs(diffDays) <= 7) return 'text-secondary-600 dark:text-secondary-400 font-medium';
  return 'text-slate-500 dark:text-slate-400';
};

export const RelativeDate: React.FC<RelativeDateProps> = ({
  formattedDate,
  rawDate,
  className,
}) => {
  const relativeLabel = useMemo(() => getRelativeLabel(rawDate), [rawDate]);
  const colorClass = useMemo(() => getRelativeColor(rawDate), [rawDate]);

  return (
    <span className={className}>
      {formattedDate}
      {relativeLabel && (
        <span className={clsx('text-[11px] whitespace-nowrap ml-1.5', colorClass)}>
          ({relativeLabel})
        </span>
      )}
    </span>
  );
};
