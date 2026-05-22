/**
 * Product Configuration Helper Functions
 * Basic getter functions for working with product configuration
 */
import type { ProductConfig, ProductKeyword, ProductKeywordValue } from './types';
import { sortBySequence } from '@/utils';

/**
 * Get keywords by section
 */
export function getKeywordsBySection(
  config: ProductConfig,
  section: string,
  parentKeyword?: string
): ProductKeyword[] {
  const filtered = config.keywords.filter((k) => {
    if (k.keywordsection !== section) return false;
    if (parentKeyword !== undefined && k.parentkeyword !== parentKeyword)
      return false;
    return true;
  });
  return sortBySequence(filtered);
}

/**
 * Get addon flags for a coverage section
 * Finds addon FLAG fields by matching keywordsection (e.g., SFSP_FLAG -> finds addons with keywordsection="SFSP")
 */
export function getAddonFlags(
  config: ProductConfig,
  coverageSectionKeyword: string
): ProductKeyword[] {
  // Extract section code from keyword (SFSP_FLAG -> SFSP)
  const sectionCode = coverageSectionKeyword.replace("_FLAG", "");

  const filtered = config.keywords.filter(
    (k) =>
      k.keywordsection === sectionCode &&
      k.addonstype === "ADDON" &&
      k.keyword.endsWith("_FLAG")
  );
  return sortBySequence(filtered);
}

/**
 * Get related fields for an addon (CVRAMT, PCT, MONTHS, LIMIT fields)
 * Finds fields by matching coveragecode (e.g., ARCH_FLAG -> finds fields with coveragecode="ARCH")
 */
export function getAddonRelatedFields(
  config: ProductConfig,
  addonKeyword: string
): ProductKeyword[] {
  // Extract coverage code from addon keyword (ARCH_FLAG -> ARCH)
  const coverageCode = addonKeyword.replace("_FLAG", "");

  return config.keywords.filter(
    (k) =>
      k.coveragecode === coverageCode &&
      k.addonstype === "ADDON" &&
      !k.keyword.endsWith("_FLAG") // Exclude the flag itself
  );
}

/**
 * Get repeaters for a coverage section
 */
export function getRepeaters(
  config: ProductConfig,
  coverageCode: string
): ProductKeyword[] {
  return config.keywords
    .filter(
      (k) => k.coveragecode === coverageCode && k.keywordtype === "Repeater"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Get child fields for a repeater
 */
export function getRepeaterChildFields(
  config: ProductConfig,
  repeaterKeyword: string
): ProductKeyword[] {
  return config.keywords
    .filter(
      (k) => k.parentkeyword === repeaterKeyword && k.keywordtype !== "Repeater"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Get dropdown options for a keyword
 */
export function getKeywordOptions(
  config: ProductConfig,
  keyword: string
): ProductKeywordValue[] {
  return config.keywordValues[keyword] || [];
}

/**
 * Get coverage fields for a specific coverage code
 */
export function getCoverageFields(
  config: ProductConfig,
  coverageCode: string
): ProductKeyword[] {
  // Get main section fields
  const sectionFields = config.keywords
    .filter(
      (k) =>
        k.coveragecode === coverageCode &&
        k.keywordtype !== "Repeater" &&
        !k.parentkeyword
    )
    .sort((a, b) => a.keysequence - b.keysequence);

  // Get addon flags
  const addonFlags = config.keywords
    .filter(
      (k) =>
        k.coveragecode === coverageCode &&
        k.addonstype === "ADDON" &&
        k.keyword.endsWith("_FLAG")
    )
    .sort((a, b) => a.keysequence - b.keysequence);

  return [...sectionFields, ...addonFlags];
}

/**
 * Get location-specific fields
 */
export function getLocationFields(
  config: ProductConfig,
  locationType: "MAND_LOC" | "FLOAT_LOC"
): ProductKeyword[] {
  return config.keywords
    .filter(
      (k) =>
        k.keywordsection === locationType ||
        k.keywordsection === "LOCATION_COMMON"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Get policy-level fields
 */
export function getPolicyFields(config: ProductConfig): ProductKeyword[] {
  const policySections = [
    "POLICYINFO",
    "POLICY",
    "PERIOD",
    "PARTY",
    "PERIODOFINS",
    "PARTIES",
  ];
  return config.keywords
    .filter(
      (k) =>
        policySections.includes(k.keywordsection) && k.keywordtype !== "Repeater"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Get history-related fields
 */
export function getHistoryFields(config: ProductConfig): ProductKeyword[] {
  const historySections = ["HISTORY", "CLAIMS", "CLAIMSINFO"];
  return config.keywords
    .filter(
      (k) =>
        historySections.includes(k.keywordsection) &&
        k.keywordtype !== "Repeater"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Get claims repeater (if exists)
 */
export function getClaimsRepeater(
  config: ProductConfig
): ProductKeyword | undefined {
  const historySections = ["HISTORY", "CLAIMS", "CLAIMSINFO"];
  return config.keywords.find(
    (k) =>
      historySections.includes(k.keywordsection) && k.keywordtype === "Repeater"
  );
}

/**
 * Proposer-related section names (all variations)
 */
export const PROPOSER_SECTIONS = [
  'PROPOSER',
  'INSURED',
  'CUSTOMER',
  'PROPOSERSECTION',
  'PROPOSER_INFO',
  'PROPOSER_CONTACT',
  'PROPOSER_KYC',
  'PROPOSER_ADDRESS',
  'PROPOSER_COMMUNICATION',
  'PROPOSER_PAYMENT',
];

/**
 * Get proposer-related fields
 */
export function getProposerFields(config: ProductConfig): ProductKeyword[] {
  return config.keywords
    .filter(
      (k) =>
        PROPOSER_SECTIONS.includes(k.keywordsection) &&
        k.keywordtype !== "Repeater"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Filter formData to only include proposer-related fields
 * Used when calling prospect API to avoid sending project/site data as proposer data
 */
export function filterProposerData(
  config: ProductConfig,
  formData: Record<string, unknown>
): Record<string, unknown> {
  const proposerKeywords = new Set(
    getProposerFields(config).map((k) => k.keyword.toUpperCase())
  );

  const filtered: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(formData)) {
    // Include if keyword belongs to proposer section
    if (proposerKeywords.has(key.toUpperCase())) {
      filtered[key] = value;
    }
  }

  return filtered;
}

/**
 * Get fields for specific page sections
 */
export function getPageFields(
  config: ProductConfig,
  pageSections: string[]
): ProductKeyword[] {
  return config.keywords
    .filter(
      (k) =>
        pageSections.includes(k.keywordsection) && k.keywordtype !== "Repeater"
    )
    .sort((a, b) => a.keysequence - b.keysequence);
}

/**
 * Get fields grouped by parent keyword
 */
export function getFieldsGroupedByParent(
  config: ProductConfig,
  section: string
): Record<string, ProductKeyword[]> {
  const sectionFields = config.keywords.filter(
    (k) => k.keywordsection === section
  );

  const grouped: Record<string, ProductKeyword[]> = {
    _root: [],
  };

  sectionFields.forEach((field) => {
    const parent = field.parentkeyword || "_root";
    if (!grouped[parent]) {
      grouped[parent] = [];
    }
    grouped[parent].push(field);
  });

  // Sort each group
  Object.keys(grouped).forEach((key) => {
    grouped[key].sort((a, b) => a.keysequence - b.keysequence);
  });

  return grouped;
}
