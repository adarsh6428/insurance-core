/**
 * CPIP Product Configuration
 * This simulates the API response from GetProductInitialData
 * In production, this would come from the actual API call
 */

export interface ProductKeyword {
  keyword: string;
  keywordcaption: string;
  keywordtype: 'List' | 'String' | 'Number' | 'Decimal' | 'DOB' | 'Repeater';
  keyworddatatype?: string;
  parentkeyword?: string;
  keysequence: number;
  defaultvalue?: string;
  ismandatory: boolean;
  keywordsection: string;
  apiKeywordsection?: string;
  coveragecode?: string;
  addonstype?: 'ADDON' | null;
  maxrepeatercount?: number;
  keyminvalue?: number;
  keymaxvalue?: number;
  minlength?: number;
  maxlength?: number;
  metadata?: CoverageSectionMetadata;
}

export interface CoverageSectionMetadata {
  sectionname: string;
  shortname: string;
  icon: string;
  sectioncolor: string;
  sectionorder: number;
  bothlocations: boolean;
  ismandatory: boolean;
  defaultselected: boolean;
}

export interface ProductKeywordValue {
  keyword: string;
  keyworddisplay: string;
  keywordvalue: string;
  defaultselected: boolean;
  keyvalsequence: number;
}

// Coverage Sections - defines the main coverage types
export const coverageSections: ProductKeyword[] = [
  {
    keyword: 'SFSP_FLAG',
    keywordcaption: 'Fire & Allied Perils',
    keywordtype: 'List',
    keysequence: 1,
    ismandatory: true,
    keywordsection: 'COVERSECTION',
    coveragecode: 'SFSP',
    metadata: {
      sectionname: 'Fire & Allied Perils (SFSP)',
      shortname: 'Fire',
      icon: 'flame',
      sectioncolor: '#ef4444',
      sectionorder: 1,
      bothlocations: true,
      ismandatory: true,
      defaultselected: true,
    },
  },
  {
    keyword: 'STFI_FLAG',
    keywordcaption: 'Storm/Flood/Inundation',
    keywordtype: 'List',
    keysequence: 2,
    ismandatory: false,
    keywordsection: 'COVERSECTION',
    coveragecode: 'STFI',
    metadata: {
      sectionname: 'Storm/Flood/Inundation (STFI)',
      shortname: 'STFI',
      icon: 'cloud-rain',
      sectioncolor: '#3b82f6',
      sectionorder: 2,
      bothlocations: true,
      ismandatory: false,
      defaultselected: false,
    },
  },
  {
    keyword: 'QUAKE_FLAG',
    keywordcaption: 'Earthquake',
    keywordtype: 'List',
    keysequence: 3,
    ismandatory: false,
    keywordsection: 'COVERSECTION',
    coveragecode: 'QUAKE',
    metadata: {
      sectionname: 'Earthquake Cover',
      shortname: 'EQ',
      icon: 'activity',
      sectioncolor: '#f59e0b',
      sectionorder: 3,
      bothlocations: true,
      ismandatory: false,
      defaultselected: false,
    },
  },
  {
    keyword: 'RSMD_FLAG',
    keywordcaption: 'Riot/Strike/Malicious Damage',
    keywordtype: 'List',
    keysequence: 4,
    ismandatory: false,
    keywordsection: 'COVERSECTION',
    coveragecode: 'RSMD',
    metadata: {
      sectionname: 'RSMD Cover',
      shortname: 'RSMD',
      icon: 'shield',
      sectioncolor: '#8b5cf6',
      sectionorder: 4,
      bothlocations: true,
      ismandatory: false,
      defaultselected: false,
    },
  },
  {
    keyword: 'TERRORISM_FLAG',
    keywordcaption: 'Terrorism',
    keywordtype: 'List',
    keysequence: 5,
    ismandatory: false,
    keywordsection: 'COVERSECTION',
    coveragecode: 'TERRORISM',
    metadata: {
      sectionname: 'Terrorism Cover',
      shortname: 'Terror',
      icon: 'alert-triangle',
      sectioncolor: '#dc2626',
      sectionorder: 5,
      bothlocations: true,
      ismandatory: false,
      defaultselected: false,
    },
  },
  {
    keyword: 'BURGLARY_FLAG',
    keywordcaption: 'Burglary & Theft',
    keywordtype: 'List',
    keysequence: 6,
    ismandatory: false,
    keywordsection: 'COVERSECTION',
    coveragecode: 'BURGLARY',
    metadata: {
      sectionname: 'Burglary & Theft',
      shortname: 'Burglary',
      icon: 'lock',
      sectioncolor: '#059669',
      sectionorder: 6,
      bothlocations: false,
      ismandatory: false,
      defaultselected: false,
    },
  },
  {
    keyword: 'MACHINERY_FLAG',
    keywordcaption: 'Machinery Breakdown',
    keywordtype: 'List',
    keysequence: 7,
    ismandatory: false,
    keywordsection: 'COVERSECTION',
    coveragecode: 'MACHINERY',
    metadata: {
      sectionname: 'Machinery Breakdown',
      shortname: 'MB',
      icon: 'settings',
      sectioncolor: '#0891b2',
      sectionorder: 7,
      bothlocations: false,
      ismandatory: false,
      defaultselected: false,
    },
  },
];

// Policy Basic Info Fields
export const policyFields: ProductKeyword[] = [
  {
    keyword: 'POLICYTYPE',
    keywordcaption: 'Policy Type',
    keywordtype: 'List',
    keysequence: 1,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
  },
  {
    keyword: 'FLOATER_FLAG',
    keywordcaption: 'Floater Policy',
    keywordtype: 'List',
    keysequence: 2,
    ismandatory: false,
    keywordsection: 'POLICYBASICINFO',
  },
  {
    keyword: 'POLICYTENURE',
    keywordcaption: 'Policy Tenure (Months)',
    keywordtype: 'Number',
    keysequence: 3,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
    defaultvalue: '12',
  },
  {
    keyword: 'POLICYSTARTDATE',
    keywordcaption: 'Policy Start Date',
    keywordtype: 'DOB',
    keysequence: 4,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
  },
  {
    keyword: 'POLICYENDDATE',
    keywordcaption: 'Policy End Date',
    keywordtype: 'DOB',
    keysequence: 5,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
  },
  {
    keyword: 'BUSINESSTYPE',
    keywordcaption: 'Business Type',
    keywordtype: 'List',
    keysequence: 6,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
  },
  {
    keyword: 'OCCUPANCY',
    keywordcaption: 'Occupancy',
    keywordtype: 'List',
    keysequence: 7,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
  },
  {
    keyword: 'CONSTRUCTIONTYPE',
    keywordcaption: 'Construction Type',
    keywordtype: 'List',
    keysequence: 8,
    ismandatory: true,
    keywordsection: 'POLICYBASICINFO',
  },
];

// Location Fields (Mandatory Location)
export const mandatoryLocationFields: ProductKeyword[] = [
  {
    keyword: 'RISKLOCATIONADDRESS',
    keywordcaption: 'Address',
    keywordtype: 'String',
    keysequence: 1,
    ismandatory: true,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
    maxlength: 500,
  },
  {
    keyword: 'RISKLOCATIONCITY',
    keywordcaption: 'City',
    keywordtype: 'String',
    keysequence: 2,
    ismandatory: true,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
    maxlength: 100,
  },
  {
    keyword: 'RISKLOCATIONSTATE',
    keywordcaption: 'State',
    keywordtype: 'List',
    keysequence: 3,
    ismandatory: true,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
  },
  {
    keyword: 'RISKLOCATIONPINCODE',
    keywordcaption: 'Pincode',
    keywordtype: 'String',
    keysequence: 4,
    ismandatory: true,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
    minlength: 6,
    maxlength: 6,
  },
  {
    keyword: 'BASEMENT_FLAG',
    keywordcaption: 'Basement',
    keywordtype: 'List',
    keysequence: 5,
    ismandatory: false,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
  },
  {
    keyword: 'BASEMENT_SI',
    keywordcaption: 'Basement SI',
    keywordtype: 'Number',
    keysequence: 6,
    ismandatory: false,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
  },
  {
    keyword: 'STOCK_IN_OPEN_FLAG',
    keywordcaption: 'Stock in Open',
    keywordtype: 'List',
    keysequence: 7,
    ismandatory: false,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
  },
  {
    keyword: 'STOCK_IN_OPEN_SI',
    keywordcaption: 'Stock in Open SI',
    keywordtype: 'Number',
    keysequence: 8,
    ismandatory: false,
    keywordsection: 'RISK_PAGE',
    parentkeyword: 'MAND_LOC',
  },
];

// Building Details Repeater
export const buildingDetailsRepeater: ProductKeyword = {
  keyword: 'BUILDING_DETAILS',
  keywordcaption: 'Section I Building Details',
  keywordtype: 'Repeater',
  keysequence: 1,
  ismandatory: false,
  keywordsection: 'COVERAGESECTION',
  coveragecode: 'SFSP',
  maxrepeatercount: 20,
};

export const buildingDetailsFields: ProductKeyword[] = [
  {
    keyword: 'BLDG_DESCRIPTION',
    keywordcaption: 'Description',
    keywordtype: 'String',
    keysequence: 1,
    ismandatory: true,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'BUILDING_DETAILS',
    coveragecode: 'SFSP',
    maxlength: 500,
  },
  {
    keyword: 'BLDG_CONSTRUCTION',
    keywordcaption: 'Construction Type',
    keywordtype: 'List',
    keysequence: 2,
    ismandatory: true,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'BUILDING_DETAILS',
    coveragecode: 'SFSP',
  },
  {
    keyword: 'BLDG_YEARBUILT',
    keywordcaption: 'Year Built',
    keywordtype: 'Number',
    keysequence: 3,
    ismandatory: false,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'BUILDING_DETAILS',
    coveragecode: 'SFSP',
    keyminvalue: 1900,
    keymaxvalue: 2030,
  },
  {
    keyword: 'BLDG_CVRAMT',
    keywordcaption: 'Sum Insured',
    keywordtype: 'Number',
    keysequence: 4,
    ismandatory: true,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'BUILDING_DETAILS',
    coveragecode: 'SFSP',
  },
];

// Stock Details Repeater
export const stockDetailsRepeater: ProductKeyword = {
  keyword: 'STOCK_DETAILS',
  keywordcaption: 'Section II Stock/Inventory Details',
  keywordtype: 'Repeater',
  keysequence: 2,
  ismandatory: false,
  keywordsection: 'COVERAGESECTION',
  coveragecode: 'SFSP',
  maxrepeatercount: 20,
};

export const stockDetailsFields: ProductKeyword[] = [
  {
    keyword: 'STOCK_DESCRIPTION',
    keywordcaption: 'Description',
    keywordtype: 'String',
    keysequence: 1,
    ismandatory: true,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'STOCK_DETAILS',
    coveragecode: 'SFSP',
    maxlength: 500,
  },
  {
    keyword: 'STOCK_TYPE',
    keywordcaption: 'Stock Type',
    keywordtype: 'List',
    keysequence: 2,
    ismandatory: true,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'STOCK_DETAILS',
    coveragecode: 'SFSP',
  },
  {
    keyword: 'STOCK_CVRAMT',
    keywordcaption: 'Sum Insured',
    keywordtype: 'Number',
    keysequence: 3,
    ismandatory: true,
    keywordsection: 'COVERAGESECTION',
    parentkeyword: 'STOCK_DETAILS',
    coveragecode: 'SFSP',
  },
];

// Add-on Covers
export const addonCovers: ProductKeyword[] = [
  { keyword: 'ARCH_FLAG', keywordcaption: 'Architects Surveyors Engineers Fees', keywordtype: 'List', keysequence: 1, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'ARCH' },
  { keyword: 'ARCH_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 2, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'ARCH_FLAG', coveragecode: 'ARCH' },

  { keyword: 'DEBRIS_FLAG', keywordcaption: 'Debris Removal Cover', keywordtype: 'List', keysequence: 3, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'DEBRIS' },
  { keyword: 'DEBRIS_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 4, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'DEBRIS_FLAG', coveragecode: 'DEBRIS' },

  { keyword: 'COLD_POWER_FLAG', keywordcaption: 'Cold Storage Power Failure', keywordtype: 'List', keysequence: 5, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'COLD_POWER' },
  { keyword: 'COLD_POWER_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 6, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'COLD_POWER_FLAG', coveragecode: 'COLD_POWER' },

  { keyword: 'COLD_TEMP_FLAG', keywordcaption: 'Cold Storage Temperature Change', keywordtype: 'List', keysequence: 7, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'COLD_TEMP' },
  { keyword: 'COLD_TEMP_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 8, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'COLD_TEMP_FLAG', coveragecode: 'COLD_TEMP' },

  { keyword: 'FOREST_FLAG', keywordcaption: 'Forest Fire Cover', keywordtype: 'List', keysequence: 9, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'FOREST' },
  { keyword: 'FOREST_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 10, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'FOREST_FLAG', coveragecode: 'FOREST' },

  { keyword: 'IMPACT_FLAG', keywordcaption: 'Impact Damage Own Vehicles', keywordtype: 'List', keysequence: 11, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'IMPACT' },
  { keyword: 'IMPACT_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 12, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'IMPACT_FLAG', coveragecode: 'IMPACT' },

  { keyword: 'SPONT_FLAG', keywordcaption: 'Spontaneous Combustion', keywordtype: 'List', keysequence: 13, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'SPONT' },
  { keyword: 'SPONT_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 14, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SPONT_FLAG', coveragecode: 'SPONT' },

  { keyword: 'EQFS_FLAG', keywordcaption: 'Earthquake Fire & Shock', keywordtype: 'List', keysequence: 15, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'EQFS' },
  { keyword: 'EQFS_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 16, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'EQFS_FLAG', coveragecode: 'EQFS' },

  { keyword: 'TERROR_COV_FLAG', keywordcaption: 'Terrorism Cover', keywordtype: 'List', keysequence: 17, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'TERROR_COV' },
  { keyword: 'TERROR_COV_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 18, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'TERROR_COV_FLAG', coveragecode: 'TERROR_COV' },

  { keyword: 'ESCALATION_FLAG', keywordcaption: 'Escalation Cover', keywordtype: 'List', keysequence: 19, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'ESCALATION' },
  { keyword: 'ESCALATION_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 20, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'ESCALATION_FLAG', coveragecode: 'ESCALATION' },

  { keyword: 'LOSS_RENT_OWN_FLAG', keywordcaption: 'Loss of Rent - Owners', keywordtype: 'List', keysequence: 21, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'LOSS_RENT_OWN' },
  { keyword: 'LOSS_RENT_OWN_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 22, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'LOSS_RENT_OWN_FLAG', coveragecode: 'LOSS_RENT_OWN' },
  { keyword: 'LOSS_RENT_OWN_MONTHS', keywordcaption: 'Months', keywordtype: 'Number', keysequence: 23, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'LOSS_RENT_OWN_FLAG', coveragecode: 'LOSS_RENT_OWN' },

  { keyword: 'LOSS_RENT_TEN_FLAG', keywordcaption: 'Loss of Rent - Tenants', keywordtype: 'List', keysequence: 24, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'LOSS_RENT_TEN' },
  { keyword: 'LOSS_RENT_TEN_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 25, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'LOSS_RENT_TEN_FLAG', coveragecode: 'LOSS_RENT_TEN' },
  { keyword: 'LOSS_RENT_TEN_MONTHS', keywordcaption: 'Months', keywordtype: 'Number', keysequence: 26, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'LOSS_RENT_TEN_FLAG', coveragecode: 'LOSS_RENT_TEN' },

  { keyword: 'OMISSION_FLAG', keywordcaption: 'Omission to Insure Clause', keywordtype: 'List', keysequence: 27, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'OMISSION' },
  { keyword: 'OMISSION_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 28, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'OMISSION_FLAG', coveragecode: 'OMISSION' },

  { keyword: 'STARTUP_FLAG', keywordcaption: 'Start-up Expenses Cover', keywordtype: 'List', keysequence: 29, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'STARTUP' },
  { keyword: 'STARTUP_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 30, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'STARTUP_FLAG', coveragecode: 'STARTUP' },

  { keyword: 'TEMP_REMOVAL_FLAG', keywordcaption: 'Temporary Removal of Stock', keywordtype: 'List', keysequence: 31, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'TEMP_REMOVAL' },
  { keyword: 'TEMP_REMOVAL_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 32, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'TEMP_REMOVAL_FLAG', coveragecode: 'TEMP_REMOVAL' },

  { keyword: 'STOCK_FLOATER_FLAG', keywordcaption: 'Stock Declared on Floater Basis', keywordtype: 'List', keysequence: 33, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'STOCK_FLOATER' },
  { keyword: 'STOCK_FLOATER_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 34, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'STOCK_FLOATER_FLAG', coveragecode: 'STOCK_FLOATER' },

  { keyword: 'FLOATER_TRANSIT_FLAG', keywordcaption: 'Floater Stocks in Transit', keywordtype: 'List', keysequence: 35, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'FLOATER_TRANSIT' },
  { keyword: 'FLOATER_TRANSIT_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 36, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'FLOATER_TRANSIT_FLAG', coveragecode: 'FLOATER_TRANSIT' },

  { keyword: 'ADDL_POLLUTION_FLAG', keywordcaption: 'Additional Expenses due to Pollution', keywordtype: 'List', keysequence: 37, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'ADDL_POLLUTION' },
  { keyword: 'ADDL_POLLUTION_LIMIT', keywordcaption: 'Limit', keywordtype: 'Number', keysequence: 38, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'ADDL_POLLUTION_FLAG', coveragecode: 'ADDL_POLLUTION' },

  // ... more addons with their related fields
  { keyword: 'DETER_COLD_FLAG', keywordcaption: 'Deterioration of Stocks in Cold Storage', keywordtype: 'List', keysequence: 39, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'DETER_COLD' },
  { keyword: 'DETER_COLD_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 40, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'DETER_COLD_FLAG', coveragecode: 'DETER_COLD' },

  { keyword: 'LEAKAGE_FLAG', keywordcaption: 'Leakage and Contamination Cover', keywordtype: 'List', keysequence: 41, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'LEAKAGE' },
  { keyword: 'LEAKAGE_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 42, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'LEAKAGE_FLAG', coveragecode: 'LEAKAGE' },

  { keyword: 'STOCK_SHED_FLAG', keywordcaption: 'Stock in Shed Extension', keywordtype: 'List', keysequence: 43, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'STOCK_SHED' },
  { keyword: 'STOCK_SHED_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 44, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'STOCK_SHED_FLAG', coveragecode: 'STOCK_SHED' },

  { keyword: 'FLOATER_EXT_FLAG', keywordcaption: 'Floater Extension', keywordtype: 'List', keysequence: 45, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'FLOATER_EXT' },
  { keyword: 'FLOATER_EXT_CVRAMT', keywordcaption: 'Sum Insured', keywordtype: 'Number', keysequence: 46, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'FLOATER_EXT_FLAG', coveragecode: 'FLOATER_EXT' },

  { keyword: 'ADDL_CUSTOMS_FLAG', keywordcaption: 'Additional Customs Duty', keywordtype: 'List', keysequence: 47, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'ADDL_CUSTOMS' },
  { keyword: 'ADDL_CUSTOMS_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 48, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'ADDL_CUSTOMS_FLAG', coveragecode: 'ADDL_CUSTOMS' },

  { keyword: 'EXPRESS_FREIGHT_FLAG', keywordcaption: 'Express Freight Cover', keywordtype: 'List', keysequence: 49, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'SFSP_FLAG', addonstype: 'ADDON', coveragecode: 'EXPRESS_FREIGHT' },
  { keyword: 'EXPRESS_FREIGHT_PCT', keywordcaption: 'Percentage', keywordtype: 'Decimal', keysequence: 50, ismandatory: false, keywordsection: 'COVERAGESECTION', parentkeyword: 'EXPRESS_FREIGHT_FLAG', coveragecode: 'EXPRESS_FREIGHT' },
];

// Keyword Values (dropdown options)
export const keywordValues: ProductKeywordValue[] = [
  // Policy Type
  { keyword: 'POLICYTYPE', keyworddisplay: 'Mandatory Only', keywordvalue: 'MANDATORY', defaultselected: true, keyvalsequence: 1 },
  { keyword: 'POLICYTYPE', keyworddisplay: 'Floater Only', keywordvalue: 'FLOATER', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'POLICYTYPE', keyworddisplay: 'Mandatory with Floater', keywordvalue: 'MANDATORY_WITH_FLOATER', defaultselected: false, keyvalsequence: 3 },

  // Floater Flag
  { keyword: 'FLOATER_FLAG', keyworddisplay: 'No', keywordvalue: 'N', defaultselected: true, keyvalsequence: 1 },
  { keyword: 'FLOATER_FLAG', keyworddisplay: 'Yes', keywordvalue: 'Y', defaultselected: false, keyvalsequence: 2 },

  // Business Type
  { keyword: 'BUSINESSTYPE', keyworddisplay: 'Manufacturing', keywordvalue: 'MANUFACTURING', defaultselected: false, keyvalsequence: 1 },
  { keyword: 'BUSINESSTYPE', keyworddisplay: 'Trading', keywordvalue: 'TRADING', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'BUSINESSTYPE', keyworddisplay: 'Service', keywordvalue: 'SERVICE', defaultselected: false, keyvalsequence: 3 },
  { keyword: 'BUSINESSTYPE', keyworddisplay: 'Warehousing', keywordvalue: 'WAREHOUSING', defaultselected: false, keyvalsequence: 4 },

  // Occupancy
  { keyword: 'OCCUPANCY', keyworddisplay: 'Industrial', keywordvalue: 'INDUSTRIAL', defaultselected: false, keyvalsequence: 1 },
  { keyword: 'OCCUPANCY', keyworddisplay: 'Commercial', keywordvalue: 'COMMERCIAL', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'OCCUPANCY', keyworddisplay: 'Residential', keywordvalue: 'RESIDENTIAL', defaultselected: false, keyvalsequence: 3 },
  { keyword: 'OCCUPANCY', keyworddisplay: 'Office', keywordvalue: 'OFFICE', defaultselected: false, keyvalsequence: 4 },

  // Construction Type
  { keyword: 'CONSTRUCTIONTYPE', keyworddisplay: 'RCC', keywordvalue: 'RCC', defaultselected: false, keyvalsequence: 1 },
  { keyword: 'CONSTRUCTIONTYPE', keyworddisplay: 'Load Bearing', keywordvalue: 'LOAD_BEARING', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'CONSTRUCTIONTYPE', keyworddisplay: 'Steel Frame', keywordvalue: 'STEEL', defaultselected: false, keyvalsequence: 3 },
  { keyword: 'CONSTRUCTIONTYPE', keyworddisplay: 'Kutcha', keywordvalue: 'KUTCHA', defaultselected: false, keyvalsequence: 4 },

  // Building Construction
  { keyword: 'BLDG_CONSTRUCTION', keyworddisplay: 'RCC', keywordvalue: 'RCC', defaultselected: false, keyvalsequence: 1 },
  { keyword: 'BLDG_CONSTRUCTION', keyworddisplay: 'Load Bearing', keywordvalue: 'LOAD_BEARING', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'BLDG_CONSTRUCTION', keyworddisplay: 'Steel Frame', keywordvalue: 'STEEL', defaultselected: false, keyvalsequence: 3 },
  { keyword: 'BLDG_CONSTRUCTION', keyworddisplay: 'Kutcha', keywordvalue: 'KUTCHA', defaultselected: false, keyvalsequence: 4 },

  // Stock Type
  { keyword: 'STOCK_TYPE', keyworddisplay: 'Raw Materials', keywordvalue: 'RAW', defaultselected: false, keyvalsequence: 1 },
  { keyword: 'STOCK_TYPE', keyworddisplay: 'Work in Progress', keywordvalue: 'WIP', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'STOCK_TYPE', keyworddisplay: 'Finished Goods', keywordvalue: 'FG', defaultselected: false, keyvalsequence: 3 },
  { keyword: 'STOCK_TYPE', keyworddisplay: 'Stores & Spares', keywordvalue: 'STORES', defaultselected: false, keyvalsequence: 4 },

  // State
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Maharashtra', keywordvalue: 'MH', defaultselected: false, keyvalsequence: 1 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Karnataka', keywordvalue: 'KA', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Tamil Nadu', keywordvalue: 'TN', defaultselected: false, keyvalsequence: 3 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Delhi', keywordvalue: 'DL', defaultselected: false, keyvalsequence: 4 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Gujarat', keywordvalue: 'GJ', defaultselected: false, keyvalsequence: 5 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Rajasthan', keywordvalue: 'RJ', defaultselected: false, keyvalsequence: 6 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Uttar Pradesh', keywordvalue: 'UP', defaultselected: false, keyvalsequence: 7 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'West Bengal', keywordvalue: 'WB', defaultselected: false, keyvalsequence: 8 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Andhra Pradesh', keywordvalue: 'AP', defaultselected: false, keyvalsequence: 9 },
  { keyword: 'RISKLOCATIONSTATE', keyworddisplay: 'Telangana', keywordvalue: 'TS', defaultselected: false, keyvalsequence: 10 },

  // Yes/No options
  { keyword: 'BASEMENT_FLAG', keyworddisplay: 'No', keywordvalue: 'N', defaultselected: true, keyvalsequence: 1 },
  { keyword: 'BASEMENT_FLAG', keyworddisplay: 'Yes', keywordvalue: 'Y', defaultselected: false, keyvalsequence: 2 },
  { keyword: 'STOCK_IN_OPEN_FLAG', keyworddisplay: 'No', keywordvalue: 'N', defaultselected: true, keyvalsequence: 1 },
  { keyword: 'STOCK_IN_OPEN_FLAG', keyworddisplay: 'Yes', keywordvalue: 'Y', defaultselected: false, keyvalsequence: 2 },
];

// Helper function to get all keywords
export function getAllKeywords(): ProductKeyword[] {
  return [
    ...policyFields,
    ...mandatoryLocationFields,
    ...coverageSections,
    buildingDetailsRepeater,
    ...buildingDetailsFields,
    stockDetailsRepeater,
    ...stockDetailsFields,
    ...addonCovers,
  ];
}

// Helper function to get keyword values grouped by keyword
export function getKeywordValuesMap(): Record<string, ProductKeywordValue[]> {
  const map: Record<string, ProductKeywordValue[]> = {};
  keywordValues.forEach((kv) => {
    if (!map[kv.keyword]) {
      map[kv.keyword] = [];
    }
    map[kv.keyword].push(kv);
  });
  return map;
}

// Helper to get addon flags
export function getAddonFlags(): ProductKeyword[] {
  return addonCovers.filter((k) => k.addonstype === 'ADDON' && k.keyword.endsWith('_FLAG'));
}

// Helper to get related fields for an addon
export function getAddonRelatedFields(addonKeyword: string): ProductKeyword[] {
  const baseCode = addonKeyword.replace('_FLAG', '');
  return addonCovers.filter((k) => k.parentkeyword === addonKeyword || k.coveragecode === baseCode && !k.keyword.endsWith('_FLAG'));
}
