/**
 * SaveBankGuarantee Constants
 */
import type { CustomerType } from './types';

// Customer type options
export const CUSTOMER_TYPES: { value: CustomerType; label: string; description: string }[] = [
  { value: 'INDI', label: 'Individual', description: 'Individual customer' },
  { value: 'CORP', label: 'Corporate', description: 'Corporate/Organization' },
];

// Input styling constants
export const inputClass = 'input-base';
export const inputErrorClass = 'input-error';
