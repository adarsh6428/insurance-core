/**
 * EndorsementTypeBadge - Badge component for endorsement types
 */
import React from 'react';
import { Badge } from '@/components/ui/Badge';

interface EndorsementTypeBadgeProps {
  endorsementType: string;
  endorsementTypeName?: string;
  className?: string;
}

export const EndorsementTypeBadge: React.FC<EndorsementTypeBadgeProps> = ({
  endorsementType,
  endorsementTypeName,
  className,
}) => {
  // Determine variant based on endorsement type prefix/pattern
  const getVariant = (): 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' => {
    if (!endorsementType) return 'default';
    const type = endorsementType.toUpperCase();
    if (type.includes('CANC')) return 'danger';
    if (type.includes('RENW')) return 'success';
    if (type.includes('ADD') || type.includes('INCR')) return 'primary';
    if (type.includes('DEL') || type.includes('DECR')) return 'warning';
    if (type.includes('CORR') || type.includes('FIX')) return 'info';
    return 'default';
  };

  const displayLabel = endorsementTypeName || endorsementType || '-';

  return (
    <Badge variant={getVariant()} className={className}>
      {displayLabel}
    </Badge>
  );
};

export default EndorsementTypeBadge;
