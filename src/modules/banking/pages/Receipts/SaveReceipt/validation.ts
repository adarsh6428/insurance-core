/**
 * Receipt Form Validation Functions
 *
 * These functions use a registry pattern so client apps can override validation rules.
 *
 * Core logic:
 * - Source: required
 * - Branch Code: required when source is DIRECT
 * - Intermediary ID: required when source is IM
 * - Bank Details: all fields required when cheque/EFT instrument
 *
 * Client override example:
 * ```ts
 * import { setSourceValidation } from '@nvest-solutions/insurance-core/modules/banking/pages/Receipts/SaveReceipt/validation';
 *
 * setSourceValidation(({ formData, errors, t }) => {
 *   // Custom validation: source optional, both fields always required
 *   if (!formData.branchcode.trim()) {
 *     errors.branchcode = t('validation.required', 'Branch code is required');
 *   }
 *   if (!formData.intermediaryid.trim()) {
 *     errors.intermediaryid = t('validation.required', 'Intermediary ID is required');
 *   }
 *   return errors;
 * });
 * ```
 */
import type { FormData, FormErrors } from './types';

type TranslateFunction = (key: string, fallback: string, params?: Record<string, unknown>) => string;

export interface SourceValidationParams {
  formData: Pick<FormData, 'source' | 'branchcode' | 'intermediaryid'>;
  errors: FormErrors;
  t: TranslateFunction;
}

export interface BankDetailsValidationParams {
  formData: Pick<FormData, 'instrumentno' | 'accountnumber' | 'bankname' | 'instrumentdate' | 'eftmethod'>;
  errors: FormErrors;
  t: TranslateFunction;
  needsPaperInstrumentFields: boolean;  // CHEQ, DD
  needsEftpFields: boolean;              // EFTP
  /** Date range for instrument date validation (dynamic per instrument type) */
  instrumentDateRange?: { min: string; max: string; beforeDays: number; afterDays: number } | null;
  isDateBefore: (date1: string, date2: string) => boolean;
  isDateAfter: (date1: string, date2: string) => boolean;
}

export interface PaymentGatewayValidationParams {
  formData: Pick<FormData, 'pgmethod' | 'pgmid'>;
  errors: FormErrors;
  t: TranslateFunction;
  needsGatewayFields: boolean;  // PYGT
}

type SourceValidationFn = (params: SourceValidationParams) => FormErrors;
type BankDetailsValidationFn = (params: BankDetailsValidationParams) => FormErrors;
type PaymentGatewayValidationFn = (params: PaymentGatewayValidationParams) => FormErrors;

/**
 * Default source validation - Core logic
 */
const defaultSourceValidation: SourceValidationFn = ({ formData, errors, t }) => {
  const newErrors = { ...errors };

  if (!formData.source) {
    newErrors.source = t('validation.required', 'Source is required');
  }

  if (formData.source === 'DIRECT' && !formData.branchcode.trim()) {
    newErrors.branchcode = t('validation.required', 'Branch code is required');
  }

  if (formData.source === 'IM' && !formData.intermediaryid.trim()) {
    newErrors.intermediaryid = t('validation.required', 'Intermediary ID is required');
  }

  return newErrors;
};

/**
 * Default bank details validation - Core logic
 */
const defaultBankDetailsValidation: BankDetailsValidationFn = ({
  formData,
  errors,
  t,
  needsPaperInstrumentFields,
  needsEftpFields,
  instrumentDateRange,
  isDateBefore,
  isDateAfter,
}) => {
  const newErrors = { ...errors };

  // Paper instruments (CHEQ, DD)
  if (needsPaperInstrumentFields) {
    if (!formData.instrumentno.trim()) {
      newErrors.instrumentno = t('validation.required', 'Instrument number is required');
    }
    if (!formData.accountnumber.trim()) {
      newErrors.accountnumber = t('validation.required', 'Account number is required');
    }
    if (!formData.bankname.trim()) {
      newErrors.bankname = t('validation.required', 'Bank name is required');
    }
    if (!formData.instrumentdate) {
      newErrors.instrumentdate = t('validation.required', 'Instrument date is required');
    } else if (instrumentDateRange) {
      if (isDateBefore(formData.instrumentdate, instrumentDateRange.min)) {
        newErrors.instrumentdate = t('validation.instrumentDateTooPast', 'Date cannot be more than {{days}} days before effective date', { days: instrumentDateRange.beforeDays });
      } else if (isDateAfter(formData.instrumentdate, instrumentDateRange.max)) {
        newErrors.instrumentdate = t('validation.instrumentDateTooFuture', 'Date cannot be more than {{days}} days after effective date', { days: instrumentDateRange.afterDays });
      }
    }
  }

  // EFT instruments (EFTP)
  if (needsEftpFields) {
    if (!formData.instrumentno.trim()) {
      newErrors.instrumentno = t('validation.required', 'Reference number is required');
    }
    if (!formData.instrumentdate) {
      newErrors.instrumentdate = t('validation.required', 'Transfer date is required');
    } else if (instrumentDateRange) {
      if (isDateBefore(formData.instrumentdate, instrumentDateRange.min)) {
        newErrors.instrumentdate = t('validation.transferDateTooPast', 'Transfer date cannot be more than {{days}} days before effective date', { days: instrumentDateRange.beforeDays });
      } else if (isDateAfter(formData.instrumentdate, instrumentDateRange.max)) {
        newErrors.instrumentdate = t('validation.transferDateTooFuture', 'Transfer date cannot be more than {{days}} days after effective date', { days: instrumentDateRange.afterDays });
      }
    }
    if (!formData.bankname.trim()) {
      newErrors.bankname = t('validation.required', 'Bank name is required');
    }
    if (!formData.eftmethod?.trim()) {
      newErrors.eftmethod = t('validation.required', 'EFT method is required');
    }
  }

  return newErrors;
};

/**
 * Default payment gateway validation - Core logic
 */
const defaultPaymentGatewayValidation: PaymentGatewayValidationFn = ({
  formData,
  errors,
  t,
  needsGatewayFields,
}) => {
  const newErrors = { ...errors };

  // Payment Gateway (PYGT)
  if (needsGatewayFields) {
    if (!formData.pgmethod?.trim()) {
      newErrors.pgmethod = t('validation.required', 'Payment method is required');
    }
    if (!formData.pgmid?.trim()) {
      newErrors.pgmid = t('validation.required', 'Merchant ID is required');
    }
  }

  return newErrors;
};

// Registry for overrides
let sourceValidationFn: SourceValidationFn = defaultSourceValidation;
let bankDetailsValidationFn: BankDetailsValidationFn = defaultBankDetailsValidation;
let paymentGatewayValidationFn: PaymentGatewayValidationFn = defaultPaymentGatewayValidation;

/**
 * Set custom source validation (called by client apps)
 */
export function setSourceValidation(fn: SourceValidationFn): void {
  sourceValidationFn = fn;
}

/**
 * Set custom bank details validation (called by client apps)
 */
export function setBankDetailsValidation(fn: BankDetailsValidationFn): void {
  bankDetailsValidationFn = fn;
}

/**
 * Set custom payment gateway validation (called by client apps)
 */
export function setPaymentGatewayValidation(fn: PaymentGatewayValidationFn): void {
  paymentGatewayValidationFn = fn;
}

/**
 * Validate source fields using registered function
 */
export function validateSourceFields(params: SourceValidationParams): FormErrors {
  return sourceValidationFn(params);
}

/**
 * Validate bank details fields using registered function
 */
export function validateBankDetailsFields(params: BankDetailsValidationParams): FormErrors {
  return bankDetailsValidationFn(params);
}

/**
 * Validate payment gateway fields using registered function
 */
export function validatePaymentGatewayFields(params: PaymentGatewayValidationParams): FormErrors {
  return paymentGatewayValidationFn(params);
}
