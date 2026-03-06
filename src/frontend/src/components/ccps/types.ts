export interface MobileUser {
  number: string;
  registrationTime: number;
  isVerified: boolean;
  isFlagged: boolean;
  actionTimestamps: number[];
}

export interface ActivityLog {
  id: number;
  mobileNumber: string;
  actionType: string;
  timestamp: number;
  isSuspicious: boolean;
}

export interface CrimeReport {
  id: number;
  reportedNumber: string;
  fraudType: string;
  description: string;
  reporterNumber: string;
  timestamp: number;
}

export type Tab =
  | "overview"
  | "qrcode"
  | "activity"
  | "numbers"
  | "report"
  | "admin";

export const FRAUD_TYPES = [
  "Phishing",
  "Scam Call",
  "Identity Fraud",
  "Fake Registration",
  "Other",
] as const;

export type FraudType = (typeof FRAUD_TYPES)[number];
