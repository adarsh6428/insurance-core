/**
 * OTP Service - Send and verify OTP via CommonTransaction
 */
import { apiClient } from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';
import { logger } from '@/utils/logger';

// ===== Request/Response Types =====

export interface SendOtpParams {
  /** OTP message type (e.g., 'ENDORSEMENT_AUTH') */
  messagetype: string;
  /** Unique identifier (customer/user ID) */
  uniqueid: string;
  /** Recipient mobile number */
  receivernumber: string;
  /** Send OTP via SMS */
  issms?: boolean;
  /** Include OTP in SMS */
  issmsotp?: boolean;
  /** Optional: recipient email */
  receiveremail?: string;
  /** Send OTP via email */
  isemail?: boolean;
  /** Include OTP in email */
  isemailotp?: boolean;
}

export interface SendOtpResponse {
  messageid: string;
  emailmessageid?: string;
  expirytimer?: string;
}

export interface VerifyOtpParams {
  messageid: number;
  otp: string;
}

/** Verification result codes from backend */
export type OtpVerifyResult = 'MVER' | 'MFAIL' | string;

// ===== Service Functions =====

/**
 * Send OTP to mobile number
 */
export async function sendOtp(params: SendOtpParams): Promise<SendOtpResponse> {
  const response = await apiClient.post(API_ENDPOINTS.OTP.SEND_MESSAGE, {
    messagetype: params.messagetype,
    uniqueid: params.uniqueid,
    receivernumber: params.receivernumber,
    issms: params.issms ?? true,
    issmsotp: params.issmsotp ?? true,
    isemail: params.isemail ?? false,
    isemailotp: params.isemailotp ?? false,
    receiveremail: params.receiveremail || '',
    lstkeyword: [],
  }, { suppressToast: true });

  if (response.data?.statusCode === 200 && response.data?.response) {
    return response.data.response;
  }

  const errorMsg = response.data?.message?.find((m: { type: string; value: string }) => m.type === 'ERROR');
  throw new Error(errorMsg?.value || 'Failed to send OTP');
}

/**
 * Verify OTP code
 * Returns verification result: 'MVER' for success, error message otherwise
 */
export async function verifyOtp(params: VerifyOtpParams): Promise<OtpVerifyResult> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.OTP.VERIFY_OTP, {
      messageid: params.messageid,
      otp: params.otp,
    }, { suppressToast: true });

    if (response.data?.statusCode === 200) {
      return response.data.response || 'MFAIL';
    }

    const errorMsg = response.data?.message?.find((m: { type: string; value: string }) => m.type === 'ERROR');
    return errorMsg?.value || 'MFAIL';
  } catch (error) {
    logger.error('OTP', 'Failed to verify OTP', error);
    throw error;
  }
}
