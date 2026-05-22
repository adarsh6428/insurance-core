/**
 * SaveCashDeposit Constants
 */
import React from 'react';
import { User, Building2, Briefcase } from 'lucide-react';
import type { AccountType, CustomerType } from './types';

// Account type options (ACD=Agent, CCD=Customer, FCD=Financier)
export const ACCOUNT_TYPES: { value: AccountType; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'CCD', label: 'Customer', icon: <User className="w-5 h-5" />, description: 'Individual or Corporate customer' },
  { value: 'ACD', label: 'Agent', icon: <Briefcase className="w-5 h-5" />, description: 'Insurance agent/intermediary' },
  { value: 'FCD', label: 'Financier', icon: <Building2 className="w-5 h-5" />, description: 'Bank or financial institution' },
];

// Customer type options (for CCD)
export const CUSTOMER_TYPES: { value: CustomerType; label: string }[] = [
  { value: 'INDI', label: 'Individual' },
  { value: 'CORP', label: 'Corporate' },
];

// Input styling constants
export const inputClass = 'input-base';
export const inputErrorClass = 'input-error';
