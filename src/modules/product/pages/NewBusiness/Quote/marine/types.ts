/**
 * Marine Quote Types
 * Types for MSV, MOP, and MSTOP Marine products
 */
import type { BaseFormData } from '@/types';

// ============================================================================
// Shared Marine Types
// ============================================================================

/** Commodity item for Marine cargo */
export interface CommodityItem {
  id: string;
  broadCategory: string;
  commodityType: string;
  description: string;
  packingNature: string;
  packingDetails?: string;
  sumInsured: string;
  /** Weight of goods (for MSTOP) */
  weight?: string;
  /** Number of packages */
  noOfPackages?: string;
  /** Container number */
  containerNumber?: string;
  /** Marks and number */
  marksNumber?: string;
}

/** Voyage details for MSV and MOP certificates */
export interface VoyageDetails {
  voyageType: string;
  originCountry: string;
  originPort: string;
  originCity: string;
  originWarehouse?: string;
  destinationCountry: string;
  destinationPort: string;
  destinationCity: string;
  destinationWarehouse?: string;
  /** Mode of transit (Air, Sea, Road, Rail, etc.) */
  modeOfTransit: string;
  /** Mode of carriage */
  modeOfCarriage?: string;
}

/** Consignment details */
export interface ConsignmentDetails {
  blAwbNumber?: string;
  blAwbDate?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  lcNumber?: string;
  lcDate?: string;
  consignorName: string;
  consignorAddress: string;
  consigneeName: string;
  consigneeAddress: string;
  typeOfLoad?: string;
  containerSize?: string;
  identificationMarks?: string;
  identificationNumber?: string;
  perBottomLimit?: string;
  limitPerLocation?: string;
}

/** Financier details */
export interface FinancierDetails {
  agreementType?: string;
  financierCompanyName?: string;
  branchName?: string;
  loanAccountNumber?: string;
  financierAddress?: string;
}

/** E-Insurance account details */
export interface EInsuranceDetails {
  hasEInsurance: 'Y' | 'N';
  eiaNumber?: string;
  wantsToCreate: 'Y' | 'N';
  insuranceRepository?: string;
}

/** Claim year details (for claims history) */
export interface ClaimYearDetails {
  year: number;
  claimsAmount: string;
  premiumAmount: string;
}

/** Installment details for MSTOP */
export interface InstallmentDetails {
  dueDate: string;
  amount: string;
  gst: string;
  totalAmount: string;
}

/** Product section for MSTOP (defines voyage from/to and basis) */
export interface ProductSection {
  sectionCode: string;
  sectionName: string;
  voyageFrom: string;
  voyageTo: string;
  basisOfValuation: string;
  remarks?: string;
  perBottomLimit?: string;
  limitPerLocation?: string;
  isSelected: boolean;
}

// ============================================================================
// MSV (Marine Specific Voyage) Types
// ============================================================================

/** MSV form data */
export interface MsvFormData extends BaseFormData {
  // Customer & Policy Info
  customerType: 'INDIVIDUAL' | 'CORPORATE';
  isVoyageStarted: 'Y' | 'N';
  hasCoInsurance: 'Y' | 'N';

  // Voyage Details
  voyageDetails: VoyageDetails;
  policyStartDate: string;
  policyEndDate: string;
  policyStartTime: string;

  // Insured Product Info
  productSection: string;
  modeOfTransit: string;
  incoTerms: string;
  basisOfValuation: string;
  incidentalPercent: string;
  isContainerized: 'Y' | 'N';
  ageOfVessel?: string;
  transporterExperience?: string;
  associationWithTransporter?: string;

  // Claim History
  hasClaimsHistory: 'Y' | 'N';
  claimYears: ClaimYearDetails[];
  lossRatio?: string;
  claimExperienceAdjustment?: string;

  // Commodity Details
  sumInsuredType: 'INDIVIDUAL' | 'COMBINED';
  commodities: CommodityItem[];
  commoditySumInsured: string;
  incidentalSumInsured: string;

  // Cover Details
  basicCover: string;
  additionalCoverages: Record<string, boolean>;
  coverageData: Record<string, string>;

  // Consignment & Financier
  consignment: ConsignmentDetails;
  financier: FinancierDetails;
  eInsurance: EInsuranceDetails;

  // Clauses, Warranties, Exclusions
  selectedClauses: string[];
  selectedWarranties: string[];
  selectedExclusions: string[];
  specialConditions: string[];

  // Premium
  totalSumInsured: string;
  policyDeductiblePercent: string;
  policyDeductible: string;
  commercialConsideration?: string;
  commercialConsiderationPercent?: string;
  specialLcCondition?: string;
  desiredPremium?: string;
}

// ============================================================================
// MOP (Marine Open Policy) Types
// ============================================================================

/** MOP Certificate details */
export interface MopCertificate {
  id: string;
  certificateNumber?: string;
  certificateIssueDate?: string;
  voyageCommencementDate: string;
  productSection: string;
  typeOfCover: string;
  basisOfValuation: string;
  modeOfTransit: string;
  ageOfVessel?: string;
  vesselFlightDetails?: string;
  transportDetails?: string;
  consignment: ConsignmentDetails;
  commodities: CommodityItem[];
  voyageDetails: VoyageDetails;
  declaredCargoSumInsured: string;
  certificatePremium?: string;
  claimSettlingAgent?: string;
  specialConditions?: string;
  status: 'DRAFT' | 'ISSUED' | 'CANCELLED';
}

/** MOP Declaration details */
export interface MopDeclaration {
  id: string;
  declarationNumber?: string;
  declarationDate: string;
  policyNumber: string;
  commodities: CommodityItem[];
  voyageDetails: VoyageDetails;
  declaredValue: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
}

/** MOP form data extends MSV with policy management */
export interface MopFormData extends BaseFormData {
  // Same fields as MSV for quote
  customerType: 'INDIVIDUAL' | 'CORPORATE';

  // Policy Info
  policyType: 'COMPREHENSIVE' | 'NAMED_PERILS';
  policyStartDate: string;
  policyEndDate: string;
  totalPolicySumInsured: string;

  // Voyage Details
  voyageDetails: VoyageDetails;

  // Insured Product Info
  productSection: string;
  modeOfTransit: string;
  incoTerms: string;
  basisOfValuation: string;
  incidentalPercent: string;

  // Claim History
  hasClaimsHistory: 'Y' | 'N';
  claimYears: ClaimYearDetails[];

  // Commodity Details
  sumInsuredType: 'INDIVIDUAL' | 'COMBINED';
  commodities: CommodityItem[];

  // Cover Details
  basicCover: string;
  additionalCoverages: Record<string, boolean>;
  coverageData: Record<string, string>;

  // Consignment & Financier
  consignment: ConsignmentDetails;
  financier: FinancierDetails;
  eInsurance: EInsuranceDetails;

  // Clauses, Warranties, Exclusions
  selectedClauses: string[];
  selectedWarranties: string[];
  selectedExclusions: string[];
  specialConditions: string[];

  // Certificates & Declarations (post-issuance)
  certificates: MopCertificate[];
  declarations: MopDeclaration[];
  balanceSumInsured: string;
}

// ============================================================================
// MSTOP (Marine Sales Turnover Policy) Types
// ============================================================================

/** MSTOP deductible configuration */
export interface DeductibleConfig {
  type: 'BULK_CARGO' | 'NON_BULK_CARGO' | 'OTHER';
  percentage: string;
  basisOf: 'CONSIGNMENT_VALUE' | 'CLAIM_VALUE';
  minimumAmount: string;
  description?: string;
}

/** MSTOP form data */
export interface MstopFormData extends BaseFormData {
  // Customer & Policy Info
  customerType: 'INDIVIDUAL' | 'CORPORATE';
  businessType: 'NEW' | 'RENEWAL';
  previousPolicyNumber?: string;

  // Policy Information
  policyStartDate: string;
  policyStartTime: string;
  policyEndDate: string;
  policyEndTime: string;
  subjectMatterInsured: string;
  businessOfInsured: string;
  industryType: string;
  industryCode?: string;
  riRatePercent?: string;
  commercialConsiderationPercent?: string;
  costOfSaleGroup?: string;
  loanAccountNumber?: string;

  // Claim History
  hasClaimsHistory: 'Y' | 'N';
  claimYears: ClaimYearDetails[];
  lossRatio?: string;
  claimExperienceAdjustment?: string;

  // Policy Deductibles
  deductibles: DeductibleConfig[];

  // Insured Product Information
  voyageType: string;
  productCategory: string;
  productSubCategory: string;
  productSections: ProductSection[];
  modeOfTransit: string[];
  modeOfCarriage: string;
  incidentalPercent: string;

  // Coverage Information
  basicCover: string;
  sumInsuredBySection: Record<string, string>;
  totalSumInsured: string;
  estimatedSalesTurnover: string;

  // Commodity Details
  commodityBroadCategory: string;
  commodityType: string;
  commodityDescription: string;

  // Additional Coverages
  additionalCoverages: Record<string, boolean>;
  coverageData: Record<string, string>;

  // Storage Cover (optional)
  hasIntentionalStorageCover: 'Y' | 'N';
  storageCoverage?: string;
  storagePeriod?: string;
  storageLocation?: string;
  storageSumInsured?: string;
  storageDeductible?: string;
  storageRemarks?: string;

  // Other Details
  experienceOfTransporter?: string;
  associationWithTransporter?: string;
  gstExemption: 'Y' | 'N';
  gstExemptionReason?: string;
  insuredSector?: string;

  // Installments
  hasInstallments: 'Y' | 'N';
  installmentType?: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'OTHERS';
  installments: InstallmentDetails[];

  // Consignment & Financier
  consignment: ConsignmentDetails;
  financier: FinancierDetails;
  eInsurance: EInsuranceDetails;

  // Clauses, Warranties, Exclusions
  selectedClauses: string[];
  selectedWarranties: string[];
  selectedExclusions: string[];
  specialConditions: string[];

  // Certificates (post-issuance)
  certificates: MopCertificate[];
}

// ============================================================================
// Marine Constants
// ============================================================================

/** Marine LOB code */
export const MARINE_LOB = 'MARI';

/** Marine Sub-LOB codes */
export const MARINE_SUBLOBS = {
  MSV: 'MSV',   // Marine Specific Voyage
  MOP: 'MOP',   // Marine Open Policy
  MSTOP: 'MSTOP', // Marine Sales Turnover Policy
} as const;

/** Marine product IDs (adjust based on your ProductConfig) */
export const MARINE_PRODUCT_IDS = {
  MSV: '40003',
  MOP: '40004',
  MSTOP: '40005',
} as const;

/** Basic cover options */
export const BASIC_COVER_OPTIONS = [
  { value: 'ITC_A', label: 'Institute Cargo Clause (A)' },
  { value: 'ITC_B', label: 'Institute Cargo Clause (B)' },
  { value: 'ITC_C', label: 'Institute Cargo Clause (C)' },
] as const;

/** Mode of transit options */
export const MODE_OF_TRANSIT_OPTIONS = [
  { value: 'AIR', label: 'Air' },
  { value: 'SEA', label: 'Sea' },
  { value: 'ROAD', label: 'Road' },
  { value: 'RAIL', label: 'Rail' },
  { value: 'INLAND_WATERWAYS', label: 'Inland Waterways' },
  { value: 'COASTAL_SHIPMENT', label: 'Coastal Shipment' },
  { value: 'COURIER', label: 'Courier' },
  { value: 'REGISTERED_POST', label: 'Registered Post' },
] as const;

/** Voyage type options */
export const VOYAGE_TYPE_OPTIONS = [
  { value: 'OVERSEAS_WH_TO_WH', label: 'Overseas Warehouse to Overseas Warehouse' },
  { value: 'OVERSEAS_WH_TO_PORT', label: 'Overseas Warehouse to Overseas Discharge Port' },
  { value: 'OVERSEAS_PORT_TO_WH', label: 'Overseas Discharge Port to Overseas Warehouse' },
  { value: 'OVERSEAS_PORT_TO_PORT', label: 'Overseas Loading Port to Overseas Discharge Port' },
] as const;

/** Basis of valuation options */
export const BASIS_OF_VALUATION_OPTIONS = [
  { value: 'CIF', label: 'CIF (Cost, Insurance, Freight)' },
  { value: 'CFR', label: 'CFR (Cost and Freight)' },
  { value: 'FOB', label: 'FOB (Free on Board)' },
  { value: 'AGREED', label: 'Agreed Value' },
  { value: 'OTHERS', label: 'Others' },
] as const;

/** Inco terms options */
export const INCO_TERMS_OPTIONS = [
  { value: 'CIF', label: 'CIF' },
  { value: 'CFR', label: 'CFR' },
  { value: 'CIP', label: 'CIP' },
  { value: 'CPT', label: 'CPT' },
  { value: 'DAP', label: 'DAP' },
  { value: 'DDP', label: 'DDP' },
  { value: 'DPU', label: 'DPU' },
  { value: 'EXW', label: 'EXW' },
  { value: 'FCA', label: 'FCA' },
  { value: 'FAS', label: 'FAS' },
  { value: 'FOB', label: 'FOB' },
] as const;

/** MSTOP Product sections */
export const MSTOP_PRODUCT_SECTIONS = [
  { code: 'DOMESTIC_SALES', label: 'Domestic Sales', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
  { code: 'DOMESTIC_PURCHASE', label: 'Domestic Purchase', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
  { code: 'IMPORT', label: 'Import', voyageFrom: 'Anywhere in World', voyageTo: 'Anywhere in India' },
  { code: 'EXPORT', label: 'Export', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in World' },
  { code: 'INTERUNIT_TRANSFER', label: 'InterUnit Transfer/Stock Transfer', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
  { code: 'JOB_WORKERS', label: 'Job Workers', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
  { code: 'FREE_STOCKS', label: 'Free Stocks', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
  { code: 'TRANSIT_OUTSIDE_INDIA', label: 'Transit between countries outside India', voyageFrom: 'Anywhere in World', voyageTo: 'Anywhere in World' },
  { code: 'CAPITAL_ITEMS', label: 'Capital Items', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
  { code: 'CONTAINERS', label: 'Containers', voyageFrom: 'Anywhere in India', voyageTo: 'Anywhere in India' },
] as const;
