import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ScanRecord {
    id: bigint;
    inputSummary: string;
    scanType: string;
    timestamp: bigint;
    resultSummary: string;
}
export enum StrengthLevel {
    VeryStrong = "VeryStrong",
    Weak = "Weak",
    Strong = "Strong",
    Moderate = "Moderate"
}
export enum ThreatLevel {
    MediumRisk = "MediumRisk",
    Safe = "Safe",
    HighRisk = "HighRisk"
}
export interface backendInterface {
    analyzeEmail(content: string): Promise<{
        threatLevel: ThreatLevel;
        explanation: string;
        score: bigint;
        indicators: Array<string>;
    }>;
    analyzePassword(password: string): Promise<{
        tips: Array<string>;
        score: bigint;
        strengthLevel: StrengthLevel;
    }>;
    analyzeUrl(url: string): Promise<{
        flags: Array<string>;
        threatLevel: ThreatLevel;
        explanation: string;
        score: bigint;
    }>;
    getDashboardStats(): Promise<{
        safeCount: bigint;
        totalScans: bigint;
        mediumRiskCount: bigint;
        highRiskCount: bigint;
    }>;
    getScanHistory(): Promise<Array<ScanRecord>>;
}
