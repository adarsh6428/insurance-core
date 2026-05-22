/**
 * Master Data Service
 * Centralized service for fetching master keyword values from backend
 * Uses GetMasterKeywordValues API to fetch all master data in ONE call
 */

import { apiClient } from '@/utils/apiClient';
import { validateAPIResponse } from '@/utils/apiUtils';
import { API_ENDPOINTS } from '@/constants/api';
import { buildKeywordValuesRequest } from './masterKeywordService';

// Import types from dedicated types file to avoid circular dependency
// (types → masterDataService → apiClient → authStore → types)
import type { MasterKeywordValue, MasterDataMap } from '@/types/masterData.types';
import { FINANCE_MASTER_KEYWORDS } from '@/types/masterData.types';

// Re-export for backward compatibility
export type { MasterKeywordValue, MasterDataMap };
export { FINANCE_MASTER_KEYWORDS };

/**
 * Response from GetMasterKeywordValues API
 */
export interface GetMasterKeywordValuesResponse {
  statusCode: number;
  statusMsg: string;
  response: MasterKeywordValue[];
  message: any[];
}

/**
 * Processed master data with helper methods
 */
export class MasterData {
  private data: MasterDataMap;

  constructor(values: MasterKeywordValue[]) {
    // Group values by keyword
    this.data = values.reduce((acc, value) => {
      if (!acc[value.keyword]) {
        acc[value.keyword] = [];
      }
      acc[value.keyword].push(value);
      return acc;
    }, {} as MasterDataMap);

    // Sort each keyword's values by displaysequence or keyvalsequence
    Object.keys(this.data).forEach((keyword) => {
      this.data[keyword].sort((a, b) => {
        const seqA = a.displaysequence ?? a.keyvalsequence ?? 0;
        const seqB = b.displaysequence ?? b.keyvalsequence ?? 0;
        return seqA - seqB;
      });
    });
  }

  /**
   * Get all values for a keyword
   */
  getValues(keyword: string): MasterKeywordValue[] {
    return this.data[keyword] || [];
  }

  /**
   * Get dropdown options for a keyword
   */
  getOptions(keyword: string): Array<{ value: string; label: string }> {
    return this.getValues(keyword).map((item) => ({
      value: item.keywordvalue,
      label: item.keyworddisplay,
    }));
  }

  /**
   * Get display label for a specific value
   */
  getLabel(keyword: string, value: string): string {
    const item = this.getValues(keyword).find((v) => v.keywordvalue === value);
    return item?.keyworddisplay || value;
  }

  /**
   * Get default selected value for a keyword
   */
  getDefault(keyword: string): string | undefined {
    const defaultItem = this.getValues(keyword).find((v) => v.defaultselected);
    return defaultItem?.keywordvalue;
  }

  /**
   * Check if a value exists for a keyword
   */
  hasValue(keyword: string, value: string): boolean {
    return this.getValues(keyword).some((v) => v.keywordvalue === value);
  }

  /**
   * Get all keywords loaded
   */
  getKeywords(): string[] {
    return Object.keys(this.data);
  }
}

/**
 * Fetch master keyword values from API
 *
 * @param keywordNames - Array of keyword names to fetch
 * @param prioritiseKeys - Keys to prioritise (default: RegCode, COMPANYCODE)
 * @returns MasterData instance with helper methods
 */
export async function getMasterKeywordValues(
  keywordNames: string[],
  prioritiseKeys: string[] = ['RegCode', 'COMPANYCODE']
): Promise<MasterData> {
  // includeCompanyCode=false because apiClient auto-injects it
  const requestBody = buildKeywordValuesRequest(keywordNames, prioritiseKeys, false);

  const response = await apiClient.post<GetMasterKeywordValuesResponse>(
    API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
    requestBody
  );

  const values = validateAPIResponse<MasterKeywordValue[]>(
    response.data,
    'Failed to fetch master keyword values'
  );

  return new MasterData(values);
}

/**
 * Fetch all finance-related master data in ONE API call
 * This should be called once at app/module level and shared via React Query
 */
export async function getFinanceMasterData(): Promise<MasterData> {
  const keywords = Object.values(FINANCE_MASTER_KEYWORDS);
  return getMasterKeywordValues(keywords);
}
