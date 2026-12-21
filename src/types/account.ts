import type { Plan } from '@/types';

export interface AccountProfile {
  id: string;
  email: string | null;
  plan: Plan;
  /** ISO timestamp when the Pro entitlement ends. Null means no expiry (lifetime). */
  planExpiresAt: string | null;
  planSource: string | null;
}

export type PaymentProvider = 'zarinpal' | 'crypto';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRequest {
  id: string;
  provider: PaymentProvider;
  planDays: number;
  amountUsd: number;
  currency: string;
  amountIrr: number | null;
  cryptoAsset: string | null;
  cryptoNetwork: string | null;
  txHash: string | null;
  status: PaymentStatus;
  userNote: string | null;
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  userEmail?: string | null;
}

export interface BillingConfig {
  zarinpalEnabled: boolean;
  amountIrr: number | null;
  isAdmin: boolean;
  proDays: number;
  priceUsd: number;
}
