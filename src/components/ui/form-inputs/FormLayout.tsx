/**
 * FormLayout - Grid-based form layout system
 * Provides consistent column layouts for forms with responsive breakpoints
 */
import React from 'react';
import { clsx } from 'clsx';

type GapSize = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type ColumnCount = 1 | 2 | 3 | 4 | 6;

interface FormLayoutProps {
  children: React.ReactNode;
  /** Number of columns at large screens (default: 1) */
  columns?: ColumnCount;
  /** Gap between form fields */
  gap?: GapSize;
  /** Additional className */
  className?: string;
  /** Render as inline form (horizontal) */
  inline?: boolean;
}

interface FormLayoutItemProps {
  children: React.ReactNode;
  /** Number of columns this item spans (default: 1) */
  span?: 1 | 2 | 3 | 4 | 5 | 6 | 'full';
  /** Additional className */
  className?: string;
}

const gapStyles: Record<GapSize, string> = {
  none: 'gap-0',
  xs: 'gap-2',
  sm: 'gap-3',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const columnStyles: Record<ColumnCount, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  6: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6',
};

const spanStyles: Record<number | 'full', string> = {
  1: 'col-span-1',
  2: 'col-span-1 sm:col-span-2',
  3: 'col-span-1 sm:col-span-2 lg:col-span-3',
  4: 'col-span-1 sm:col-span-2 lg:col-span-4',
  5: 'col-span-1 sm:col-span-2 lg:col-span-5',
  6: 'col-span-1 sm:col-span-2 md:col-span-3 lg:col-span-6',
  full: 'col-span-full',
};

/**
 * FormLayout.Item - Wrapper for form fields with column span control
 */
export const FormLayoutItem: React.FC<FormLayoutItemProps> = ({
  children,
  span = 1,
  className,
}) => {
  return (
    <div className={clsx(spanStyles[span], className)}>
      {children}
    </div>
  );
};

/**
 * FormLayout - Grid container for form fields
 *
 * @example
 * <FormLayout columns={2} gap="md">
 *   <FormLayout.Item>
 *     <Input label="First Name" />
 *   </FormLayout.Item>
 *   <FormLayout.Item>
 *     <Input label="Last Name" />
 *   </FormLayout.Item>
 *   <FormLayout.Item span="full">
 *     <Input label="Email" />
 *   </FormLayout.Item>
 * </FormLayout>
 */
export const FormLayout: React.FC<FormLayoutProps> & {
  Item: typeof FormLayoutItem;
} = ({
  children,
  columns = 1,
  gap = 'md',
  className,
  inline = false,
}) => {
  if (inline) {
    return (
      <div
        className={clsx(
          'flex flex-wrap items-end',
          gapStyles[gap],
          className
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'grid',
        columnStyles[columns],
        gapStyles[gap],
        className
      )}
    >
      {children}
    </div>
  );
};

FormLayout.Item = FormLayoutItem;

export default FormLayout;
