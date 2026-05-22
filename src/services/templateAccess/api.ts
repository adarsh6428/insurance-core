/**
 * Template Access Service
 * Fetches licence module UI map and user's template-based module access.
 */
import apiClient from '@/utils/apiClient';
import { API_ENDPOINTS, API_HEADERS } from '@/constants/api';
import { validateAPIResponse } from '@/utils';
import type { APIResponse } from '@/utils/apiUtils';
import { getUser } from '@/store/authStore';

/**
 * A row from licencemoduleuimap table.
 * Maps a UI element (dataattribute) to a licensemodulecode.
 */
export interface LicenceModuleUIMapItem {
  licencemoduleuimapid?: number;
  dataattribute: string;
  licensemodulecode: string;
  description?: string;
  metadata?: string;
  isdeleted?: boolean;
}

/**
 * Fetch all licencemoduleuimap entries.
 * Returns the mapping of UI dataattribute → licensemodulecode.
 */
export async function fetchLicenceModuleUIMap(
  companycode?: string,
  regcode?: string
): Promise<LicenceModuleUIMapItem[]> {
  const requestBody: Record<string, unknown> = {
    filterparam: {},
    ...(companycode && { companycode }),
  };

  const response = await apiClient.post<APIResponse<LicenceModuleUIMapItem[]>>(
    API_ENDPOINTS.TEMPLATE.GET_LICENCE_MODULE_UI_MAP,
    requestBody,
    {
      headers: API_HEADERS.STANDARD,
      ...(regcode && { headers: { ...API_HEADERS.STANDARD, RegCode: regcode } }),
      suppressToast: true,
    }
  );

  return validateAPIResponse(response.data, 'Failed to fetch licence module UI map');
}

/** Response from GetLicenseModuleTemplate — module codes + accesstype from templatecombination */
export interface LicenseModuleTemplateRes {
  modules: string[];
  accesstype: string;
}

/**
 * Fetch the user's template-based licence module access.
 * Backend returns GenericAPIResponse<licensemoduletemplateres> with:
 *   - modules: list of module code strings from templatemoduleaccess
 *   - accesstype: 'allow' or 'disallow' from templatecombination
 */
export async function fetchLicenseModuleTemplate(
  regcode?: string,
  companycode?: string
): Promise<LicenseModuleTemplateRes> {
  const user = getUser();
  const requestBody: Record<string, unknown> = {
    templatelist: { LICENSEMODULE: [] },
    inforequired: {},
    inputparams: {
      ...(user?.id && { userid: user.id }),
      ...(user?.role && { rolecode: user.role }),
    },
    appliedbyregcode: 'NVEST',
    ...(companycode && { companycode }),
  };

  const response = await apiClient.post<APIResponse<LicenseModuleTemplateRes>>(
    API_ENDPOINTS.TEMPLATE.GET_LICENSE_MODULE_TEMPLATE,
    requestBody,
    {
      headers: API_HEADERS.STANDARD,
      ...(regcode && { headers: { ...API_HEADERS.STANDARD, RegCode: regcode } }),
      suppressToast: true,
    }
  );

  return validateAPIResponse(response.data, 'Failed to fetch license module template');
}

/** Response from GetLicenseModuleMaster — hierarchy of module codes */
export interface LicenseModuleMasterItem {
  licensemodulecode: string;
  licensemodulename: string;
  parentlicensingmodule?: string;
  level?: number;
}

/**
 * Fetch licensemodulemaster hierarchy for parent chain resolution.
 * Returns list of modules with their parent relationships.
 */
export async function fetchLicenseModuleMaster(
  companycode?: string
): Promise<LicenseModuleMasterItem[]> {
  const requestBody: Record<string, unknown> = {
    ...(companycode && { companycode }),
  };

  const response = await apiClient.post<APIResponse<LicenseModuleMasterItem[]>>(
    API_ENDPOINTS.TEMPLATE.GET_LICENSE_MODULE_MASTER,
    requestBody,
    {
      headers: API_HEADERS.STANDARD,
      suppressToast: true,
    }
  );

  return validateAPIResponse(response.data, 'Failed to fetch license module master');
}
