/**
 * Engagement Service
 * Fetches engagement details including registered users and companies
 */
import apiClient from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';
import { logger } from '@/utils/logger';

/* -------------------- Types -------------------- */

interface EngagementDetail {
  regcode: string;
  regtype: 'REG' | 'REGCOMPANY';
  regname?: string;
  companycode?: string;
  [key: string]: unknown;
}

interface EngagementAPIResponse {
  statusCode: number;
  statusMsg: string;
  response?: {
    engagementdetails?: EngagementDetail[];
  };
}

export interface CompanyConfig {
  regCode: string;
  companyCode: string;
  name: string;
  regtype: string;
}

/* -------------------- API -------------------- */

/**
 * Fetch available company/region configurations
 * Uses the actual companycode from the API response
 */
export async function fetchCompanyConfigs(): Promise<CompanyConfig[]> {
  try {
    const response = await apiClient.post<EngagementAPIResponse>(
      API_ENDPOINTS.COMMON.GET_ENGAGEMENT_DETAILS,
      {
        filterparam: { regcode: null },
        inforequired: { ENGAGEMENTDETAILS: "" }
      },
      {
        headers: {
          // Override RegCode header for this unauthenticated call
          'RegCode': 'DEFAULT'
        },
        suppressToast: true // Don't show error toast on login page
      }
    );

    const data = response.data;
    if (data?.statusCode === 200 && data?.response?.engagementdetails) {
      const engagements = data.response.engagementdetails;
      const configs: CompanyConfig[] = engagements
        .filter((e) => e.regtype === 'REG' || e.regtype === 'REGCOMPANY')
        .map((e) => ({
          regCode: e.regcode,
          // REG type = companycode DEFAULT, REGCOMPANY = companycode same as regcode
          companyCode: e.regtype === 'REG' ? 'DEFAULT' : e.regcode,
          name: e.regname || e.regcode,
          regtype: e.regtype
        }));

      return configs;
    }

    return [];
  } catch (error) {
    logger.error('EngagementService', 'Failed to fetch company configs', error);
    return [];
  }
}
