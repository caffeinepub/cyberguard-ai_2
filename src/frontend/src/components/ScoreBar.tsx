import { cn } from "@/lib/utils";
import type { StrengthLevel, ThreatLevel } from "../hooks/useQueries";

interface ScoreBarProps {
  score: number;
  threatLevel?: ThreatLevel;
  strengthLevel?: StrengthLevel;
  showLabel?: boolean;
  className?: string;
}

function getBarColor(
  score: number,
  threatLevel?: ThreatLevel,
  strengthLevel?: StrengthLevel,
): string {
  if (strengthLevel) {
    const map: Record<string, string> = {
      Weak: "bg-weak",
      Moderate: "bg-moderate",
      Strong: "bg-strong",
      VeryStrong: "bg-very-strong",
    };
    return map[strengthLevel as string] ?? "bg-muted";
  }
  if (threatLevel) {
    const map: Record<string, string> = {
      Safe: "bg-safe",
      MediumRisk: "bg-medium",
      HighRisk: "bg-high",
    };
    return map[threatLevel as string] ?? "bg-muted";
  }
  if (score >= 75) return "bg-high";
  if (score >= 40) return "bg-medium";
  return "bg-safe";
}

function getGlowStyle(
  threatLevel?: ThreatLevel,
  strengthLevel?: StrengthLevel,
): string {
  if (strengthLevel) {
    const map: Record<string, string> = {
      Weak: "shadow-[0_0_8px_oklch(0.62_0.22_25/0.6)]",
      Moderate: "shadow-[0_0_8px_oklch(0.72_0.18_55/0.6)]",
      Strong: "shadow-[0_0_8px_oklch(0.55_0.2_240/0.6)]",
      VeryStrong: "shadow-[0_0_8px_oklch(0.72_0.19_150/0.6)]",
    };
    return map[strengthLevel as string] ?? "";
  }
  if (threatLevel) {
    const map: Record<string, string> = {
      Safe: "shadow-[0_0_8px_oklch(0.72_0.19_150/0.6)]",
      MediumRisk: "shadow-[0_0_8px_oklch(0.82_0.18_75/0.6)]",
      HighRisk: "shadow-[0_0_8px_oklch(0.62_0.22_25/0.6)]",
    };
    return map[threatLevel as string] ?? "";
  }
  return "";
}

export function ScoreBar({
  score,
  threatLevel,
  strengthLevel,
  showLabel = true,
  className,
}: ScoreBarProps) {
  const barColor = getBarColor(score, threatLevel, strengthLevel);
  const glowStyle = getGlowStyle(threatLevel, strengthLevel);

  return (
    <div className={cn("space-y-1.5", className)}>
      {showLabel && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Score
          </span>
          <span className="text-sm font-mono font-bold text-foreground">
            {score}
            <span className="text-muted-foreground text-xs">/100</span>
          </span>
        </div>
      )}
      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full strength-fill transition-all duration-700",
            barColor,
            glowStyle,
          )}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
    </div>
  );
}
