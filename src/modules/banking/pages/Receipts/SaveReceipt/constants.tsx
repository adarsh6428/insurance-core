/**
 * SaveReceipt Constants
 *
 * NOTE: Master data (PAYER_TYPE, SOURCE, INSTRUMENT, CURRENCY) is now loaded dynamically
 * from the database via useMasterKeywordOptions hook. This file only contains UI styling constants.
 *
 * To add/modify options, update the masterkeywordvalue table in the database.
 */

import {
  User,
  Building2,
  Briefcase,
  Users,
  Globe,
  Landmark,
  Banknote,
  FileCheck,
  FileText,
  ArrowRightLeft,
  CreditCard,
  Wallet,
  Shield,
  TrendingUp,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';

// Input styling constants - using CSS classes from src/styles/inputs.css
export const inputClass = 'input-base';
export const inputErrorClass = 'input-error';

// ===== Icon Mappings =====
// NOTE: Descriptions are handled via translations (receipts.payerTypeDesc.*, receipts.sourceTypeDesc.*, receipts.instrumentTypeDesc.*)

interface IconConfig {
  icon: LucideIcon;
  gradient: string;
}

// Payer Type Icons and Config (CUST, AGNT, REIN, OTHR from database)
export const PAYER_TYPE_CONFIG: Record<string, IconConfig> = {
  CUST: {
    icon: User,
    gradient: 'from-primary-500 to-primary-600',
  },
  AGNT: {
    icon: Briefcase,
    gradient: 'from-secondary-500 to-secondary-600',
  },
  REIN: {
    icon: Shield,
    gradient: 'from-violet-500 to-violet-600',
  },
  OTHR: {
    icon: Users,
    gradient: 'from-slate-500 to-slate-600',
  },
};

// Payer Type Colors - imported from centralized location
export { PAYER_TYPE_COLORS, SOURCE_TYPE_COLORS } from '@/modules/banking/constants/entityColors';

// Source Type Icons and Config
export const SOURCE_TYPE_CONFIG: Record<string, IconConfig> = {
  DIRECT: {
    icon: Building2,
    gradient: 'from-emerald-500 to-emerald-600',
  },
  IM: {
    icon: Users,
    gradient: 'from-orange-500 to-orange-600',
  },
  ONLINE: {
    icon: Globe,
    gradient: 'from-cyan-500 to-cyan-600',
  },
  BANK: {
    icon: Landmark,
    gradient: 'from-indigo-500 to-indigo-600',
  },
  DIGITAL: {
    icon: Globe,
    gradient: 'from-violet-500 to-violet-600',
  },
};

// Pre-built icon map for InlineSelectionField
export const SOURCE_TYPE_ICONS: Record<string, LucideIcon> = Object.fromEntries(
  Object.entries(SOURCE_TYPE_CONFIG).map(([key, config]) => [key, config.icon])
);

// Instrument Type Icons and Config
export const INSTRUMENT_TYPE_CONFIG: Record<string, IconConfig> = {
  CASH: {
    icon: Banknote,
    gradient: 'from-green-500 to-green-600',
  },
  CHQ: {
    icon: FileCheck,
    gradient: 'from-blue-500 to-blue-600',
  },
  DD: {
    icon: FileText,
    gradient: 'from-purple-500 to-purple-600',
  },
  NEFT: {
    icon: ArrowRightLeft,
    gradient: 'from-teal-500 to-teal-600',
  },
  RTGS: {
    icon: ArrowRightLeft,
    gradient: 'from-sky-500 to-sky-600',
  },
  IMPS: {
    icon: ArrowRightLeft,
    gradient: 'from-indigo-500 to-indigo-600',
  },
  PG: {
    icon: CreditCard,
    gradient: 'from-pink-500 to-pink-600',
  },
  UPI: {
    icon: Smartphone,
    gradient: 'from-orange-500 to-orange-600',
  },
  CD: {
    icon: Wallet,
    gradient: 'from-amber-500 to-amber-600',
  },
  BKGT: {
    icon: Shield,
    gradient: 'from-rose-500 to-rose-600',
  },
  CRLN: {
    icon: TrendingUp,
    gradient: 'from-violet-500 to-violet-600',
  },
};

// Helper to get config with fallback
export const getPayerTypeConfig = (value: string): IconConfig =>
  PAYER_TYPE_CONFIG[value] || { icon: User, gradient: 'from-slate-500 to-slate-600' };

export const getSourceTypeConfig = (value: string): IconConfig =>
  SOURCE_TYPE_CONFIG[value] || { icon: Globe, gradient: 'from-slate-500 to-slate-600' };

export const getInstrumentTypeConfig = (value: string): IconConfig =>
  INSTRUMENT_TYPE_CONFIG[value] || { icon: CreditCard, gradient: 'from-slate-500 to-slate-600' };
