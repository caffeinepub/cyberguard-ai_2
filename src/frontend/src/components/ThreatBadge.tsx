import { cn } from "@/lib/utils";
import { ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import type { ThreatLevel } from "../hooks/useQueries";

interface ThreatBadgeProps {
  level: ThreatLevel;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const config: Record<
  string,
  {
    label: string;
    icon: React.ElementType;
    className: string;
    iconClass: string;
  }
> = {
  Safe: {
    label: "SAFE",
    icon: ShieldCheck,
    className: "text-safe border-safe/40 bg-safe/10 glow-safe",
    iconClass: "text-safe",
  },
  MediumRisk: {
    label: "MEDIUM RISK",
    icon: ShieldAlert,
    className: "text-medium border-medium/40 bg-medium/10 glow-medium",
    iconClass: "text-medium",
  },
  HighRisk: {
    label: "HIGH RISK",
    icon: ShieldX,
    className: "text-high border-high/40 bg-high/10 glow-high",
    iconClass: "text-high",
  },
};

export function ThreatBadge({
  level,
  size = "md",
  className,
}: ThreatBadgeProps) {
  const { label, icon: Icon, className: levelClass, iconClass } = config[level];

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5 gap-1",
    md: "text-sm px-3 py-1 gap-1.5",
    lg: "text-base px-4 py-2 gap-2 font-semibold",
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 18,
  };

  return (
    <span
      className={cn(
        "inline-flex items-center border rounded font-mono tracking-widest",
        levelClass,
        sizeClasses[size],
        className,
      )}
    >
      <Icon size={iconSizes[size]} className={iconClass} />
      {label}
    </span>
  );
}

export function ThreatBadgeLarge({ level }: { level: ThreatLevel }) {
  const { label, icon: Icon, iconClass } = config[level as string];

  const bgClasses: Record<string, string> = {
    Safe: "from-safe/20 to-safe/5 border-safe/30",
    MediumRisk: "from-medium/20 to-medium/5 border-medium/30",
    HighRisk: "from-high/20 to-high/5 border-high/30",
  };

  const labelClasses: Record<string, string> = {
    Safe: "text-safe",
    MediumRisk: "text-medium",
    HighRisk: "text-high",
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border bg-gradient-to-b p-6",
        bgClasses[level as string],
      )}
    >
      <Icon size={48} className={cn(iconClass, "drop-shadow-lg")} />
      <span
        className={cn(
          "text-2xl font-mono font-bold tracking-widest",
          labelClasses[level as string],
        )}
      >
        {label}
      </span>
    </div>
  );
}
