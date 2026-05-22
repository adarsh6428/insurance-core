import { ReactNode } from 'react';

export interface QuickAction {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
  accentColor: 'amber' | 'teal' | 'emerald' | 'rose';
}

export interface DashboardStat {
  label: string;
  value: string;
  icon: ReactNode;
  trend?: string;
  trendDirection?: 'up' | 'down';
  iconBgColor: string;
  iconColor: string;
}

export interface RecentApplication {
  id: string;
  customer: string;
  product: string;
  premium: string;
  status: string;
  date: string;
  wfrequestid?: number; // Workflow request ID for navigation
  // Navigation fields
  quotationid?: string;
  quotationgroupid?: string;
  proposalid?: string;
  prospectid?: string;
  lob?: string;
  sublob?: string;
  productid?: number;
}

export interface ProductSummaryItem {
  name: string;
  count: number;
  color: string;
  percentage: number;
}

export type UserRole = 'UW' | 'SALES';
