import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Clock,
  Eye,
  KeyRound,
  Link2,
  LockKeyhole,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Wifi,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { useDashboardStats, useScanHistory } from "../hooks/useQueries";
import type { ThreatLevel } from "../hooks/useQueries";
import { ThreatBadge } from "./ThreatBadge";

/* ─── Helpers ──────────────────────────────────────────────────────────────── */

function nanosToRelativeTime(nanoTs: bigint): string {
  const nowMs = Date.now();
  const tsMs = Number(nanoTs / 1_000_000n);
  const diffMs = nowMs - tsMs;
  if (diffMs < 0) return "just now";
  if (diffMs < 60_000) return `${Math.floor(diffMs / 1000)}s ago`;
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m ago`;
  if (diffMs < 86_400_000) return `${Math.floor(diffMs / 3_600_000)}h ago`;
  return `${Math.floor(diffMs / 86_400_000)}d ago`;
}

function getThreatLevelFromSummary(resultSummary: string): ThreatLevel | null {
  const lower = resultSummary.toLowerCase();
  if (lower.includes("high risk")) return "HighRisk" as ThreatLevel;
  if (lower.includes("medium risk")) return "MediumRisk" as ThreatLevel;
  if (lower.includes("safe")) return "Safe" as ThreatLevel;
  return null;
}

const SCAN_TYPE_ICONS: Record<string, React.ElementType> = {
  URL: Link2,
  Email: Mail,
  Password: KeyRound,
};

/* ─── Cyber Tips ──────────────────────────────────────────────────────────── */

const CYBER_TIPS = [
  {
    id: "verify-sender",
    icon: Eye,
    tip: "Always verify the sender's email address, not just the display name.",
  },
  {
    id: "unique-password",
    icon: LockKeyhole,
    tip: "Use a unique password for every account — never reuse credentials.",
  },
  {
    id: "hover-links",
    icon: Link2,
    tip: "Hover over links before clicking to preview the actual destination URL.",
  },
  {
    id: "public-wifi",
    icon: Wifi,
    tip: "Avoid entering sensitive data on public Wi-Fi without a VPN.",
  },
  {
    id: "urgency-flag",
    icon: AlertTriangle,
    tip: "Urgency and fear are phishing red flags. Always pause and verify.",
  },
  {
    id: "two-factor",
    icon: ShieldCheck,
    tip: "Enable two-factor authentication on all critical accounts.",
  },
];

function CyberTipBanner() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % CYBER_TIPS.length);
    }, 6000);
    return () => clearInterval(t);
  }, []);

  const tip = CYBER_TIPS[index];
  const Icon = tip.icon;

  return (
    <div className="relative overflow-hidden rounded-lg border border-cyber-cyan/20 bg-cyber-cyan/5 px-4 py-3">
      {/* Animated left accent bar */}
      <div className="absolute left-0 inset-y-0 w-0.5 bg-cyber-cyan/60 rounded-full" />
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.3 }}
          className="flex items-start gap-3 pl-3"
        >
          <Icon size={14} className="text-cyber-cyan mt-0.5 shrink-0" />
          <p className="text-xs font-mono text-cyber-cyan/80 leading-relaxed">
            <span className="text-cyber-cyan font-semibold">TIP: </span>
            {tip.tip}
          </p>
        </motion.div>
      </AnimatePresence>
      {/* Tip progress dots */}
      <div className="flex gap-1 mt-2.5 pl-3">
        {CYBER_TIPS.map((t, i) => (
          <button
            type="button"
            key={t.id}
            onClick={() => setIndex(i)}
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-all duration-300",
              i === index
                ? "bg-cyber-cyan"
                : "bg-cyber-cyan/20 hover:bg-cyber-cyan/40",
            )}
            aria-label={`Show tip ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

/* ─── Stat Card ────────────────────────────────────────────────────────────── */

function StatCard({
  title,
  value,
  icon: Icon,
  colorClass,
  borderClass,
  delay,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  colorClass: string;
  borderClass: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
    >
      <Card
        className={cn("relative overflow-hidden border bg-card", borderClass)}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-current/5 to-transparent opacity-20" />
        <CardContent className="pt-5 pb-4 px-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1 truncate">
                {title}
              </p>
              <p
                className={cn(
                  "text-3xl font-mono font-bold tabular-nums",
                  colorClass,
                )}
              >
                {value}
              </p>
            </div>
            <div
              className={cn(
                "p-2 rounded-md border shrink-0",
                borderClass,
                "bg-card",
              )}
            >
              <Icon size={18} className={colorClass} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ─── Threat Distribution ─────────────────────────────────────────────────── */

function ThreatDistributionChart({
  safe,
  medium,
  high,
  total,
}: {
  safe: number;
  medium: number;
  high: number;
  total: number;
}) {
  const safePct = total > 0 ? (safe / total) * 100 : 0;
  const mediumPct = total > 0 ? (medium / total) * 100 : 0;
  const highPct = total > 0 ? (high / total) * 100 : 0;

  const bars = [
    {
      label: "Safe",
      count: safe,
      pct: safePct,
      color: "bg-safe",
      textColor: "text-safe",
    },
    {
      label: "Medium Risk",
      count: medium,
      pct: mediumPct,
      color: "bg-medium",
      textColor: "text-medium",
    },
    {
      label: "High Risk",
      count: high,
      pct: highPct,
      color: "bg-high",
      textColor: "text-high",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Segmented stacked bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-mono text-muted-foreground mb-1">
          <span>Threat breakdown</span>
          <span>{total} total</span>
        </div>
        <div className="flex h-4 rounded-md overflow-hidden gap-0.5 bg-muted/50">
          {bars.map(({ label, pct, color }) =>
            pct > 0 ? (
              <motion.div
                key={label}
                className={cn("h-full", color)}
                initial={{ width: "0%" }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                title={`${label}: ${pct.toFixed(1)}%`}
              />
            ) : null,
          )}
        </div>
      </div>

      {/* Individual labeled bars */}
      <div className="space-y-2.5">
        {bars.map(({ label, count, pct, color, textColor }, i) => (
          <div key={label} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-muted-foreground">{label}</span>
              <span className={cn("font-semibold tabular-nums", textColor)}>
                {count}{" "}
                <span className="text-muted-foreground font-normal">
                  ({pct.toFixed(0)}%)
                </span>
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <motion.div
                className={cn("h-full rounded-full", color)}
                initial={{ width: "0%" }}
                animate={{ width: `${pct}%` }}
                transition={{
                  duration: 0.7,
                  delay: 0.3 + i * 0.1,
                  ease: "easeOut",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────────────────────── */

export function DashboardPage() {
  const queryClient = useQueryClient();
  const statsQuery = useDashboardStats();
  const historyQuery = useScanHistory();

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] }),
      queryClient.invalidateQueries({ queryKey: ["scanHistory"] }),
    ]);
  }, [queryClient]);

  const stats = statsQuery.data;
  const history = historyQuery.data ?? [];
  const isLoading = statsQuery.isLoading;
  const isRefreshing = statsQuery.isFetching || historyQuery.isFetching;

  const totalScans = stats ? Number(stats.totalScans) : 0;
  const safeCount = stats ? Number(stats.safeCount) : 0;
  const mediumRiskCount = stats ? Number(stats.mediumRiskCount) : 0;
  const highRiskCount = stats ? Number(stats.highRiskCount) : 0;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-mono font-bold text-foreground flex items-center gap-2">
            Security Overview
            {isRefreshing && (
              <span className="inline-flex items-center gap-1 text-xs text-cyber-cyan font-normal">
                <RefreshCw size={11} className="animate-spin" />
                refreshing
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Real-time AI-powered cyber threat detection
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="font-mono text-xs border-border hover:border-cyber-cyan hover:text-cyber-cyan gap-2 shrink-0"
        >
          <RefreshCw size={13} className={cn(isRefreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Cyber tip banner */}
      <CyberTipBanner />

      {/* Stat cards */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        aria-live="polite"
        aria-label="Security statistics"
      >
        {isLoading ? (
          ["s1", "s2", "s3", "s4"].map((id) => (
            <Skeleton key={id} className="h-24 rounded-lg" />
          ))
        ) : (
          <>
            <StatCard
              title="Total Scans"
              value={totalScans}
              icon={Activity}
              colorClass="text-cyber-cyan"
              borderClass="border-cyber-cyan/20"
              delay={0}
            />
            <StatCard
              title="Safe"
              value={safeCount}
              icon={ShieldCheck}
              colorClass="text-safe"
              borderClass="border-safe/20"
              delay={0.08}
            />
            <StatCard
              title="Medium Risk"
              value={mediumRiskCount}
              icon={ShieldAlert}
              colorClass="text-medium"
              borderClass="border-medium/20"
              delay={0.16}
            />
            <StatCard
              title="High Risk"
              value={highRiskCount}
              icon={ShieldX}
              colorClass="text-high"
              borderClass="border-high/20"
              delay={0.24}
            />
          </>
        )}
      </div>

      {/* Threat distribution */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
              Threat Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-2 w-3/4" />
              </div>
            ) : totalScans === 0 ? (
              <div className="py-6 flex flex-col items-center gap-3 text-center">
                <div className="w-10 h-10 rounded-full border border-border flex items-center justify-center">
                  <Activity size={18} className="text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground font-mono">
                  No scans yet — run your first analysis
                </p>
              </div>
            ) : (
              <ThreatDistributionChart
                safe={safeCount}
                medium={mediumRiskCount}
                high={highRiskCount}
                total={totalScans}
              />
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Scan history */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
      >
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
              Recent Scan History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {historyQuery.isLoading ? (
              <div className="p-4 space-y-3">
                {["r1", "r2", "r3", "r4"].map((id) => (
                  <Skeleton key={id} className="h-10 w-full" />
                ))}
              </div>
            ) : history.length === 0 ? (
              <div className="py-10 flex flex-col items-center gap-3 text-center">
                <div className="w-10 h-10 rounded-full border border-border flex items-center justify-center">
                  <Clock size={18} className="text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground font-mono">
                  No scan history yet
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="font-mono text-xs text-muted-foreground uppercase tracking-wider w-14">
                        #
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground uppercase tracking-wider w-28">
                        Type
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
                        Input
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
                        Result
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground uppercase tracking-wider w-20 text-right">
                        <Clock size={11} className="inline mr-1" />
                        Time
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history
                      .slice()
                      .sort((a, b) => Number(b.timestamp - a.timestamp))
                      .slice(0, 20)
                      .map((record) => {
                        const threatLevel = getThreatLevelFromSummary(
                          record.resultSummary,
                        );
                        const ScanIcon =
                          SCAN_TYPE_ICONS[record.scanType] ?? Activity;
                        return (
                          <TableRow
                            key={Number(record.id)}
                            className="border-border/50 hover:bg-muted/20 transition-colors"
                          >
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {Number(record.id)}
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded border border-cyber-cyan/25 text-cyber-cyan bg-cyber-cyan/5">
                                <ScanIcon size={10} />
                                {record.scanType}
                              </span>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-foreground/70 max-w-[160px]">
                              <span
                                className="block truncate"
                                title={record.inputSummary}
                              >
                                {record.inputSummary}
                              </span>
                            </TableCell>
                            <TableCell>
                              {threatLevel ? (
                                <ThreatBadge level={threatLevel} size="sm" />
                              ) : (
                                <span className="text-xs font-mono text-muted-foreground">
                                  {record.resultSummary}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs text-muted-foreground">
                              {nanosToRelativeTime(record.timestamp)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
