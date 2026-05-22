/**
 * Prospect Service
 * Handles prospect/customer creation and updates for quote journeys
 *
 * Flow:
 * - New journey (no quotationid): Call addProspect to create new prospect
 * - Existing journey (has quotationid): Call updateProspectInfo to update prospect
 * - prospectid is then passed to savequote API
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient';
import { API_HEADERS } from '@/constants/api';
import { getClientConfig } from '@/config/client';
import type { AxiosResponse } from 'axios';
import { validateAPIResponse } from '@/utils';

// API Endpoints for prospect operations (Customer service)
const PROSPECT_ENDPOINTS = {
  ADD_PROSPECT: 'customer/api/addprospect',
  UPDATE_PROSPECT: 'customer/api/UpdateProspectInfo',
} as const;

/**
 * Identity document details for prospect
 */
export interface ProspectIdentityDetail {
  id?: number;
  prospectid?: string;
  countrycode?: string;
  doctype: string;        // PAN, GSTIN, AADHAR, etc.
  docnumber: string;
  addedby?: string;
}

/**
 * Prospect data for creating/updating a prospect
 * Maps to backend createprospectreq DTO
 */
export interface ProspectData {
  // Name fields
  title?: string;
  firstname?: string;
  lastname?: string;
  middlename?: string;
  fullname?: string;

  // Contact
  emailid?: string;
  mobileno?: string;
  countrycode?: string;

  // Personal
  dob?: string;
  gender?: string;           // Single char: M/F
  maritalstatus?: string;
  occupation?: string;
  education?: string;

  // Type & source
  prospecttype?: string;     // INDIVIDUAL, CORPORATE
  source?: string;
  taxstatus?: string;

  // Address (may be separate entity but include for mapping)
  address?: string;
  area?: string;
  district?: string;
  city?: string;
  state?: string;
  pincode?: string;
  countryofresidence?: string;

  // Communication address
  communicationaddress?: string;
  communicationarea?: string;
  communicationdistrict?: string;
  communicationcity?: string;
  communicationstate?: string;
  communicationpincode?: string;
  sameasregistered?: boolean;

  // Source of funds
  sourceoffunds?: string;

  // Relationship
  parentprospectid?: string;
  parentrelationship?: string;
  familygroupid?: string;

  // Contact ownership
  phonenobelongsto?: string;
  emailbelongsto?: string;
  altemail?: string;
  altmobile?: string;

  // Assignment
  assignedto?: string;
  addedupdatedby?: string;
  addedbyname?: string;
  agentphonenumber?: string;
  channelcode?: string;

  // Status
  kycstatus?: string;
  smokingstatus?: boolean;
  iswhatsappconsent?: boolean;

  // Scores
  custfnascore?: number;
  custfnapercentcomp?: number;

  // IDs
  prospectid?: string;
  journeyid?: string;

  // Dates
  prodrecomdate?: string;
  addedon?: string;
  issuedate?: string;

  // Identity documents (PAN, GSTIN, etc.)
  prospectidentitydetailsrequests?: ProspectIdentityDetail[];

  // Allow any additional fields from form
  [key: string]: unknown;
}

/**
 * Request body for addProspect API (createprospectreq DTO)
 * Flat structure - no wrappers
 * regcode, lob, sublob, productid passed in headers
 */
type CreateProspectRequest = ProspectData;

/**
 * Request body for updateProspectInfo API
 * Flat structure matching backend updateprospectreq DTO
 */
type UpdateProspectRequest = ProspectData & {
  prospectid: string;
  updatedby?: string;
};

/**
 * Single prospect in response
 */
interface ProspectResponseItem {
  prospectid?: string;
  customerid?: string;
  message?: string;
}

/**
 * Response from prospect APIs
 * Note: response can be array or single object depending on endpoint
 */
export interface ProspectResponse {
  statusCode: number;
  statusMsg: string;
  response: ProspectResponseItem[] | ProspectResponseItem | null;
  message?: Array<{ key: string; value: string }>;
}

/**
 * Split a full name into first, middle, and last name parts
 * - 1 word: firstname only
 * - 2 words: firstname + lastname
 * - 3 words: firstname + middlename + lastname
 * - 4+ words: firstname + (remaining except last) as middlename + lastname
 */
function splitFullName(fullName: string): { firstname: string; middlename?: string; lastname?: string } {
  const parts = (fullName ?? '').trim().split(/\s+/);

  if (parts.length === 1) {
    return { firstname: parts[0] };
  }

  if (parts.length === 2) {
    return { firstname: parts[0], lastname: parts[1] };
  }

  if (parts.length === 3) {
    return { firstname: parts[0], middlename: parts[1], lastname: parts[2] };
  }

  // 4+ words: first word is firstname, last word is lastname, middle words are middlename
  const firstname = parts[0];
  const lastname = parts[parts.length - 1];
  const middlename = parts.slice(1, -1).join(' ');

  return { firstname, middlename, lastname };
}

/**
 * Extract prospect data from form data
 * Maps wizard form fields (keywords) to prospect DTO fields
 *
 * Different LOBs may have different keyword patterns:
 * - PROPOSER*, INSURED*, CUSTOMER*, OWNER*, etc.
 * - The function uses pattern matching to extract data regardless of prefix
 */
export function extractProspectData(formData: Record<string, unknown>): ProspectData {
  const prospectData: ProspectData = {};
  const identityDocs: ProspectIdentityDetail[] = [];
  let fullNameForSplit: string | null = null;

  // Pattern-based mappings: extract suffix patterns from keywords
  // This allows handling PROPOSERNAME, INSUREDNAME, CUSTOMERNAME, etc.
  const patternMappings: Array<{ patterns: RegExp[]; field: string }> = [
    // Name - match PROPOSERNAME, INSUREDNAME, etc.
    { patterns: [/^PROPOSERNAME$/i, /^INSUREDNAME$/i, /^CUSTOMERNAME$/i, /^FULLNAME$/i], field: 'fullname' },
    { patterns: [/^FIRSTNAME$/i, /FIRSTNAME$/i], field: 'firstname' },
    { patterns: [/^LASTNAME$/i, /LASTNAME$/i], field: 'lastname' },
    // Type - only match PROPOSERTYPE, INSUREDTYPE, CUSTOMERTYPE (not PROJECTTYPE, RISKTYPE, etc.)
    { patterns: [/^PROPOSERTYPE$/i, /^INSUREDTYPE$/i, /^CUSTOMERTYPE$/i], field: 'prospecttype' },

    // Contact - only match proposer/insured/customer contact fields
    { patterns: [/^PROPOSEREMAIL$/i, /^INSUREDEMAIL$/i, /^CUSTOMEREMAIL$/i, /^EMAILID$/i], field: 'emailid' },
    { patterns: [/^PROPOSERMOB$/i, /^INSUREDMOB$/i, /^PROPOSERMOBILE$/i, /^INSUREDMOBILE$/i, /^MOBILENO$/i], field: 'mobileno' },
    { patterns: [/^PROPOSERPHONE$/i, /^INSUREDPHONE$/i, /^ALTMOBILE$/i], field: 'altmobile' },
    { patterns: [/^COUNTRYCODE$/i, /^PROPOSERCOUNTRYCODE$/i, /^INSUREDCOUNTRYCODE$/i], field: 'countrycode' },

    // Personal - only match proposer/insured DOB, GENDER
    { patterns: [/^PROPOSERDOB$/i, /^INSUREDDOB$/i, /^DOB$/i, /^DATEOFBIRTH$/i], field: 'dob' },
    { patterns: [/^PROPOSERGENDER$/i, /^INSUREDGENDER$/i, /^GENDER$/i], field: 'gender' },

    // Address fields (registered/proposer address)
    { patterns: [/^PROPOSERADDRESS$/i, /^INSUREDADDRESS$/i, /^ADDRESS$/i], field: 'address' },
    { patterns: [/^PROPOSERAREA$/i, /^INSUREDAREA$/i, /^AREA$/i], field: 'area' },
    { patterns: [/^PROPOSERDISTRICT$/i, /^INSUREDDISTRICT$/i], field: 'district' },
    { patterns: [/^PROPOSERCITY$/i, /^INSUREDCITY$/i, /^CITY$/i], field: 'city' },
    { patterns: [/^PROPOSERSTATE$/i, /^INSUREDSTATE$/i, /^STATE$/i], field: 'state' },
    { patterns: [/^PROPOSERPINCODE$/i, /^INSUREDPINCODE$/i, /^PINCODE$/i], field: 'pincode' },

    // Communication address (prefixed with COMMUNICATION)
    { patterns: [/^COMMUNICATIONADDRESS$/i], field: 'communicationaddress' },
    { patterns: [/^COMMUNICATIONAREA$/i], field: 'communicationarea' },
    { patterns: [/^COMMUNICATIONDISTRICT$/i], field: 'communicationdistrict' },
    { patterns: [/^COMMUNICATIONCITY$/i], field: 'communicationcity' },
    { patterns: [/^COMMUNICATIONSTATE$/i], field: 'communicationstate' },
    { patterns: [/^COMMUNICATIONPINCODE$/i], field: 'communicationpincode' },

    // Flags
    { patterns: [/^SAMEASREGISTERED$/i, /^SAMEADDRESS$/i], field: 'sameasregistered' },

    // Additional fields
    { patterns: [/^SOURCEOFFUNDS$/i], field: 'sourceoffunds' },
    { patterns: [/OCCUPATION$/i], field: 'occupation' },
    { patterns: [/EDUCATION$/i], field: 'education' },
    { patterns: [/MARITALSTATUS$/i], field: 'maritalstatus' },
    { patterns: [/TAXSTATUS$/i], field: 'taxstatus' },
  ];

  // Identity document patterns
  const identityPatterns: Array<{ patterns: RegExp[]; doctype: string }> = [
    { patterns: [/PANCARDNUMBER$/i, /^PAN$/i, /PANNO$/i], doctype: 'PAN' },
    { patterns: [/GSTIN$/i, /^GST$/i, /GSTNO$/i], doctype: 'GSTIN' },
    { patterns: [/AADHAR$/i, /AADHAARNO$/i, /^AADHAAR$/i], doctype: 'AADHAR' },
  ];

  // Extract mapped fields
  Object.entries(formData).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;

    const upperKey = key?.toUpperCase() ?? '';

    // Check pattern mappings
    for (const { patterns, field } of patternMappings) {
      if (patterns.some(pattern => pattern.test(upperKey))) {
        // Handle boolean fields
        if (field === 'sameasregistered') {
          prospectData[field] = value === 'Y' || value === true || value === 'true';
        } else if (field === 'fullname') {
          // Store fullname for later splitting into first/middle/last
          if (!fullNameForSplit) {
            fullNameForSplit = String(value);
            prospectData.fullname = String(value);
          }
        } else {
          // Only set if not already set (first match wins)
          if (!prospectData[field]) {
            prospectData[field] = String(value);
          }
        }
        break;
      }
    }

    // Check identity document patterns
    for (const { patterns, doctype } of identityPatterns) {
      if (patterns.some(pattern => pattern.test(upperKey))) {
        // Check if this doctype already exists
        const exists = identityDocs.some(doc => doc.doctype === doctype);
        if (!exists) {
          identityDocs.push({
            doctype,
            docnumber: String(value),
          });
        }
        break;
      }
    }
  });

  // Add identity documents if any
  if (identityDocs.length > 0) {
    prospectData.prospectidentitydetailsrequests = identityDocs;
  }

  // Split fullname into first/middle/last if we have a full name but no individual name parts
  if (fullNameForSplit && !prospectData.firstname) {
    const nameParts = splitFullName(fullNameForSplit);
    prospectData.firstname = nameParts.firstname;
    if (nameParts.middlename) {
      prospectData.middlename = nameParts.middlename;
    }
    if (nameParts.lastname) {
      prospectData.lastname = nameParts.lastname;
    }
  }

  return prospectData;
}

/**
 * Create a new prospect for a new quote journey
 * Called when starting a fresh quote (no existing quotationid)
 *
 * Request body is flat (createprospectreq DTO)
 * lob, sublob, productid, userid passed in headers
 *
 * @returns prospectid to be used in savequote
 */
export async function addProspect(
  lob: string,
  sublob: string,
  productId: number,
  userId: string,
  prospectData: ProspectData
): Promise<string> {
  // Build flat request body matching createprospectreq DTO
  const requestBody: CreateProspectRequest = {
    ...prospectData,
    // Set required defaults if not provided
    firstname: prospectData.firstname || '',
    middlename: prospectData.middlename || '',
    lastname: prospectData.lastname || '',
    source: prospectData.source || getClientConfig().appName,
    emailbelongsto: prospectData.emailbelongsto || 'self',
    prospecttype: prospectData.prospecttype || 'Lead',
  };

  const config = getSelectedConfig();
  const response: AxiosResponse<ProspectResponse> = await apiClient.post(
    PROSPECT_ENDPOINTS.ADD_PROSPECT,
    requestBody,
    {
      headers: {
        ...API_HEADERS.STANDARD,
        regcode: config.regcode,
        lob,
        sublob,
        productid: String(productId),
        userid: userId,
        companycode: config.companycode,
      },
    }
  );

  const result = validateAPIResponse(response.data, 'Failed to create prospect');

  // Handle response - can be array or single object
  const responseItem = Array.isArray(result) ? result[0] : result;

  // Return the prospectid from response
  const prospectid = responseItem?.prospectid || responseItem?.customerid;

  if (!prospectid) {
    throw new Error('No prospectid returned from addProspect API');
  }

  return prospectid;
}

/**
 * Update prospect info for an existing quote journey
 * Called when continuing/editing an existing quote (has quotationid)
 *
 * @returns updated prospectid
 */
export async function updateProspectInfo(
  prospectId: string,
  _quotationId: string,
  userId: string,
  prospectData: ProspectData
): Promise<string> {
  // Flat request body matching backend updateprospectreq DTO
  // Include defaults for required fields
  const requestBody: UpdateProspectRequest = {
    // Required fields with defaults
    dob: prospectData.dob || '',
    gender: prospectData.gender || '',
    mobileno: prospectData.mobileno || '',
    countrycode: prospectData.countrycode || '+91',
    maritalstatus: prospectData.maritalstatus || 'SINGLE',
    // Spread remaining prospect data
    ...prospectData,
    // Always set these
    prospectid: prospectId,
    updatedby: userId,
  };

  const config = getSelectedConfig();
  const response: AxiosResponse<ProspectResponse> = await apiClient.put(
    PROSPECT_ENDPOINTS.UPDATE_PROSPECT,
    requestBody,
    {
      headers: {
        ...API_HEADERS.STANDARD,
        regcode: config.regcode,
        companycode: config.companycode,
      },
    }
  );

  const result = validateAPIResponse(response.data, 'Failed to update prospect');

  // Handle response - can be array or single object
  const responseData = Array.isArray(result) ? result[0] : result;

  // Return the prospectid (same as input or updated)
  return responseData?.prospectid || prospectId;
}

/**
 * Get or create prospectid for a quote journey
 *
 * - New journey: Creates prospect and returns new prospectid
 * - Existing journey with prospectid: Updates and returns existing prospectid
 * - Existing journey without prospectid: Creates new and returns prospectid
 *
 * @param formData - Form data containing proposer information
 * @param quotationId - Existing quotation ID (if continuing journey)
 * @param existingProspectId - Existing prospect ID (if available)
 */
export async function ensureProspectId(
  lob: string,
  sublob: string,
  productId: number,
  userId: string,
  formData: Record<string, unknown>,
  quotationId?: string,
  existingProspectId?: string
): Promise<string> {
  // Extract prospect data from form
  const prospectData = extractProspectData(formData);

  // If we have both quotationId and prospectId, update existing prospect
  if (quotationId && existingProspectId) {
    return updateProspectInfo(existingProspectId, quotationId, userId, prospectData);
  }

  // Otherwise, create new prospect
  return addProspect(lob, sublob, productId, userId, prospectData);
}
