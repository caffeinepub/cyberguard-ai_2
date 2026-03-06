import { cn } from "@/lib/utils";
import { Shield, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import type { StrengthLevel } from "../hooks/useQueries";

interface StrengthBadgeProps {
  level: StrengthLevel;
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
  Weak: {
    label: "WEAK",
    icon: ShieldX,
    className: "text-weak border-weak/40 bg-weak/10",
    iconClass: "text-weak",
  },
  Moderate: {
    label: "MODERATE",
    icon: ShieldAlert,
    className: "text-moderate border-moderate/40 bg-moderate/10",
    iconClass: "text-moderate",
  },
  Strong: {
    label: "STRONG",
    icon: Shield,
    className: "text-strong border-strong/40 bg-strong/10",
    iconClass: "text-strong",
  },
  VeryStrong: {
    label: "VERY STRONG",
    icon: ShieldCheck,
    className: "text-very-strong border-very-strong/40 bg-very-strong/10",
    iconClass: "text-very-strong",
  },
};

export function StrengthBadge({
  level,
  size = "md",
  className,
}: StrengthBadgeProps) {
  const {
    label,
    icon: Icon,
    className: levelClass,
    iconClass,
  } = config[level as string];

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5 gap-1",
    md: "text-sm px-3 py-1 gap-1.5",
    lg: "text-base px-4 py-2 gap-2 font-semibold",
  };

  const iconSizes = { sm: 12, md: 14, lg: 18 };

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

export function StrengthBadgeLarge({ level }: { level: StrengthLevel }) {
  const { label, icon: Icon, iconClass } = config[level as string];

  const bgClasses: Record<string, string> = {
    Weak: "from-weak/20 to-weak/5 border-weak/30",
    Moderate: "from-moderate/20 to-moderate/5 border-moderate/30",
    Strong: "from-strong/20 to-strong/5 border-strong/30",
    VeryStrong: "from-very-strong/20 to-very-strong/5 border-very-strong/30",
  };

  const labelClasses: Record<string, string> = {
    Weak: "text-weak",
    Moderate: "text-moderate",
    Strong: "text-strong",
    VeryStrong: "text-very-strong",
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
