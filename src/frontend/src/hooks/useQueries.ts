import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StrengthLevel, ThreatLevel } from "../backend.d";
import { useActor } from "./useActor";

// ── Types ────────────────────────────────────────────────────────────────────

export type { ThreatLevel, StrengthLevel };

// Runtime enum values (mirrors backend.d.ts enums)
export const THREAT_LEVEL = {
  Safe: "Safe" as ThreatLevel,
  MediumRisk: "MediumRisk" as ThreatLevel,
  HighRisk: "HighRisk" as ThreatLevel,
} as const;

export const STRENGTH_LEVEL = {
  Weak: "Weak" as StrengthLevel,
  Moderate: "Moderate" as StrengthLevel,
  Strong: "Strong" as StrengthLevel,
  VeryStrong: "VeryStrong" as StrengthLevel,
} as const;

export interface UrlAnalysisResult {
  threatLevel: ThreatLevel;
  score: bigint;
  flags: string[];
  explanation: string;
}

export interface EmailAnalysisResult {
  threatLevel: ThreatLevel;
  score: bigint;
  indicators: string[];
  explanation: string;
}

export interface PasswordAnalysisResult {
  strengthLevel: StrengthLevel;
  score: bigint;
  tips: string[];
}

export interface DashboardStats {
  totalScans: bigint;
  safeCount: bigint;
  mediumRiskCount: bigint;
  highRiskCount: bigint;
}

export interface ScanRecord {
  id: bigint;
  scanType: string;
  inputSummary: string;
  resultSummary: string;
  timestamp: bigint;
}

// ── Dashboard Stats ──────────────────────────────────────────────────────────

export function useDashboardStats() {
  const { actor, isFetching } = useActor();
  return useQuery<DashboardStats>({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      return actor.getDashboardStats();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: false,
  });
}

// ── Scan History ─────────────────────────────────────────────────────────────

export function useScanHistory() {
  const { actor, isFetching } = useActor();
  return useQuery<ScanRecord[]>({
    queryKey: ["scanHistory"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      return actor.getScanHistory();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: false,
  });
}

// ── URL Analysis ─────────────────────────────────────────────────────────────

export function useAnalyzeUrl() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<UrlAnalysisResult, Error, string>({
    mutationFn: async (url: string) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.analyzeUrl(url);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      void queryClient.invalidateQueries({ queryKey: ["scanHistory"] });
    },
  });
}

// ── Email Analysis ───────────────────────────────────────────────────────────

export function useAnalyzeEmail() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<EmailAnalysisResult, Error, string>({
    mutationFn: async (content: string) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.analyzeEmail(content);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      void queryClient.invalidateQueries({ queryKey: ["scanHistory"] });
    },
  });
}

// ── Password Analysis ────────────────────────────────────────────────────────

export function useAnalyzePassword() {
  const { actor } = useActor();
  return useMutation<PasswordAnalysisResult, Error, string>({
    mutationFn: async (password: string) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.analyzePassword(password);
    },
  });
}
