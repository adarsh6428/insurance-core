/**
 * Types for Rating Agencies module
 */

// ============================================================================
// RATING AGENCY FORM TYPES
// ============================================================================

/**
 * Form data for creating/editing a Rating Agency
 */
export interface AgencyFormData {
  authorityCode: string;
  authorityName: string;
  countryCode: string;
  website: string;
  isIrdaiRecognized: boolean;
  isActive: boolean;
}

/**
 * Initial values for the agency form
 */
export const initialAgencyForm: AgencyFormData = {
  authorityCode: "",
  authorityName: "",
  countryCode: "",
  website: "",
  isIrdaiRecognized: false,
  isActive: true,
};

// ============================================================================
// RATING CODE FORM TYPES
// ============================================================================

/**
 * Form data for creating/editing a Rating Code
 */
export interface RatingCodeFormData {
  id?: string;
  ratingCode: string;
  ratingDescription: string;
  ratingRank: number;
  ratingCategory: string;
  isCbrEligible: boolean;
}

/**
 * Initial values for the rating code form
 */
export const initialRatingCodeForm: RatingCodeFormData = {
  ratingCode: "",
  ratingDescription: "",
  ratingRank: 1,
  ratingCategory: "",
  isCbrEligible: true,
};

/**
 * @deprecated Use RatingCodeFormData instead
 */
export type RatingFormData = RatingCodeFormData;

/**
 * @deprecated Use initialRatingCodeForm instead
 */
export const initialRatingForm = initialRatingCodeForm;
