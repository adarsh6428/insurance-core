/**
 * useCurrentModule Hook
 *
 * Derives the current module from the URL path.
 * URL is the source of truth for which module the user is in.
 *
 * Usage:
 *   const currentModule = useCurrentModule();
 *   // Returns 'product' | 'banking' | 'reinsurance' | null
 */
import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import type { ModuleId } from '@/types/module.types';

/**
 * Get module ID from a pathname string
 * Can be used outside React components
 */
export function getModuleFromPath(pathname: string): ModuleId | null {
  if (pathname.startsWith('/product')) return 'product';
  if (pathname.startsWith('/banking')) return 'banking';
  if (pathname.startsWith('/reinsurance')) return 'reinsurance';
  if (pathname.startsWith('/config')) return 'config';
  if (pathname.startsWith('/knowledgehub')) return 'knowledgehub';
  return null;
}

/**
 * Hook to get the current module from URL
 * Memoized to avoid unnecessary recalculations
 */
export function useCurrentModule(): ModuleId | null {
  const location = useLocation();
  return useMemo(() => getModuleFromPath(location.pathname), [location.pathname]);
}
