/**
 * Marine Quote Wizard Router
 * Routes to product-specific Marine wizards based on sublob parameter
 *
 * Products:
 * - MSV: Marine Specific Voyage
 * - MOP: Marine Open Policy
 * - MSTOP: Marine Sales Turnover Policy
 */
import React from 'react';
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams';
import { MARINE_SUBLOBS } from './types';
import { MSVQuoteWizard } from './msv/MSVQuoteWizard';
// import { MOPQuoteWizard } from './mop/MOPQuoteWizard';
// import { MSTOPQuoteWizard } from './mstop/MSTOPQuoteWizard';

export const MarineQuoteWizard: React.FC = () => {
  const { sublob } = useQuoteRouteParams();

  // Route to product-specific wizard based on sublob
  switch (sublob?.toUpperCase()) {
    case MARINE_SUBLOBS.MSV:
      return <MSVQuoteWizard />;

    case MARINE_SUBLOBS.MOP:
      // return <MOPQuoteWizard />;
      return <MSVQuoteWizard />; // Placeholder - uses MSV for now

    case MARINE_SUBLOBS.MSTOP:
      // return <MSTOPQuoteWizard />;
      return <MSVQuoteWizard />; // Placeholder - uses MSV for now

    default:
      // Default to MSV for unknown sublobs
      return <MSVQuoteWizard />;
  }
};

export default MarineQuoteWizard;
