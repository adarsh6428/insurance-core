/**
 * LOB Constants
 * Centralized LOB codes, UI mapping, and sub-LOB helpers
 * Single source of truth for all LOB-related constants across the application
 */
import type React from 'react';
import {
  Flame,
  Ship,
  Car,
  Heart,
  Factory,
  Shield,
  Package,
  Stethoscope,
  Users,
} from 'lucide-react';

// ============================================================================
// LOB Code Constants
// ============================================================================

/** All supported LOB codes */
export const LOB_CODES = {
  FIRE: 'FIRE',
  ENGR: 'ENGR',
  MARI: 'MARI',
  MOTO: 'MOTO',
  LIFE: 'LIFE',
  HLTH: 'HLTH',
  GHI: 'GHI',
  OTHR: 'OTHR',
  PCKG: 'PCKG',
} as const;

export type LobCode = typeof LOB_CODES[keyof typeof LOB_CODES];

// ============================================================================
// Sub-LOB Helpers
// ============================================================================

/** Sub-LOBs with fund allocation (linked Life products) */
export const FUND_LINKED_SUB_LOBS = ['ULIP', 'ILAP'] as const;

/** Check if a sub-LOB has fund allocation (ULIP, ILAP) */
export const isFundLinkedSubLob = (sublob: string | undefined): boolean =>
  FUND_LINKED_SUB_LOBS.includes(sublob?.toUpperCase() as typeof FUND_LINKED_SUB_LOBS[number]);

// ============================================================================
// LOB UI Configuration
// ============================================================================

/** UI configuration for a LOB (icon, colors, description) */
export interface ILobUIConfig {
  icon: React.FC<{ className?: string }>;
  bgColor: string;
  iconColor: string;
  description: string;
}

/** UI mapping for all LOBs — icons, colors, descriptions */
export const LOB_UI_MAP: Record<string, ILobUIConfig> = {
  [LOB_CODES.FIRE]: {
    icon: Flame,
    bgColor: 'bg-orange-100 dark:bg-orange-800',
    iconColor: 'text-orange-600 dark:text-orange-400',
    description: 'Property and fire-related insurance',
  },
  [LOB_CODES.ENGR]: {
    icon: Factory,
    bgColor: 'bg-primary-100 dark:bg-primary-800',
    iconColor: 'text-primary-600 dark:text-primary-400',
    description: 'Construction and engineering project insurance',
  },
  [LOB_CODES.MARI]: {
    icon: Ship,
    bgColor: 'bg-blue-100 dark:bg-blue-800',
    iconColor: 'text-blue-600 dark:text-blue-400',
    description: 'Cargo and marine transit insurance',
  },
  [LOB_CODES.MOTO]: {
    icon: Car,
    bgColor: 'bg-green-100 dark:bg-green-800',
    iconColor: 'text-green-600 dark:text-green-400',
    description: 'Vehicle insurance products',
  },
  [LOB_CODES.LIFE]: {
    icon: Heart,
    bgColor: 'bg-purple-100 dark:bg-purple-800',
    iconColor: 'text-purple-600 dark:text-purple-400',
    description: 'Life insurance products',
  },
  [LOB_CODES.HLTH]: {
    icon: Stethoscope,
    bgColor: 'bg-red-100 dark:bg-red-800',
    iconColor: 'text-red-600 dark:text-red-400',
    description: 'Health insurance products',
  },
  [LOB_CODES.GHI]: {
    icon: Users,
    bgColor: 'bg-teal-100 dark:bg-teal-800',
    iconColor: 'text-teal-600 dark:text-teal-400',
    description: 'Group health insurance products',
  },
  [LOB_CODES.OTHR]: {
    icon: Shield,
    bgColor: 'bg-slate-100 dark:bg-slate-700',
    iconColor: 'text-slate-600 dark:text-slate-400',
    description: 'Other insurance products',
  },
  [LOB_CODES.PCKG]: {
    icon: Package,
    bgColor: 'bg-amber-100 dark:bg-amber-800',
    iconColor: 'text-amber-600 dark:text-amber-400',
    description: 'Package insurance products',
  },
};

/** Default UI config for LOBs not in the mapping */
export const DEFAULT_LOB_UI: ILobUIConfig = {
  icon: Shield,
  bgColor: 'bg-gray-100 dark:bg-slate-800',
  iconColor: 'text-gray-600 dark:text-gray-400',
  description: 'Insurance products',
};

/** Get UI config for a LOB code (falls back to default) */
export const getLobUI = (lobCode: string): ILobUIConfig =>
  LOB_UI_MAP[lobCode] || DEFAULT_LOB_UI;
