/**
 * Navigation Configuration Index
 *
 * Exports navigation configurations for all modules.
 */
import type { ModuleNavGroup, ModuleId } from '@/types/module.types';
import { productNavGroups } from './product';
import { bankingNavGroups } from './banking';
import { reinsuranceNavGroups } from './reinsurance';
import { configNavGroups } from './config';
import { knowledgehubNavGroups } from './knowledgehub';

/**
 * Get navigation groups for a specific module
 */
export const getNavGroupsForModule = (moduleId: ModuleId): ModuleNavGroup[] => {
  switch (moduleId) {
    case 'product':
      return productNavGroups;
    case 'banking':
      return bankingNavGroups;
    case 'reinsurance':
      return reinsuranceNavGroups;
    case 'config':
      return configNavGroups;
    case 'knowledgehub':
      return knowledgehubNavGroups;
    default:
      return [];
  }
};

/**
 * All navigation configurations
 */
export const moduleNavConfigs: Record<ModuleId, ModuleNavGroup[]> = {
  product: productNavGroups,
  banking: bankingNavGroups,
  reinsurance: reinsuranceNavGroups,
  config: configNavGroups,
  knowledgehub: knowledgehubNavGroups,
};

// Re-export individual configs
export { productNavGroups } from './product';
export { bankingNavGroups } from './banking';
export { reinsuranceNavGroups } from './reinsurance';
export { configNavGroups } from './config';
export { knowledgehubNavGroups } from './knowledgehub';
