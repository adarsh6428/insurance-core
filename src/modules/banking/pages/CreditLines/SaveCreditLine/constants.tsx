/**
 * SaveCreditLine Constants
 */
import React from 'react';
import { User, Building2, Briefcase } from 'lucide-react';
import type { PartyType } from './types';

// Party type options
export const PARTY_TYPES: { value: PartyType; label: string; icon: React.ReactNode }[] = [
  { value: 'CUST', label: 'Customer', icon: <User className="w-5 h-5" /> },
  { value: 'AGNT', label: 'Agent', icon: <Briefcase className="w-5 h-5" /> },
  { value: 'FNCR', label: 'Financier', icon: <Building2 className="w-5 h-5" /> },
];

// Input styling constants
export const inputClass = 'input-base';
export const inputErrorClass = 'input-error';
