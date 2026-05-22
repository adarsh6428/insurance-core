/**
 * MasterPageLayout - Wrapper for master data pages
 *
 * Provides consistent padding and max-width
 */
import React from 'react';

interface MasterPageLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const MasterPageLayout: React.FC<MasterPageLayoutProps> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`p-4 sm:p-6 max-w-7xl mx-auto ${className}`}>
      {children}
    </div>
  );
};

export default MasterPageLayout;
