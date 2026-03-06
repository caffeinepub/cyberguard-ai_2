import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  FileWarning,
  ShieldCheck,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { formatTimestamp } from "./formatTimestamp";
import type { ActivityLog, CrimeReport, MobileUser } from "./types";

interface OverviewPageProps {
  currentUser: string;
  users: MobileUser[];
  logs: ActivityLog[];
  reports: CrimeReport[];
}

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number;
  colorClass: string;
  delay?: number;
}

function StatCard({
  icon: Icon,
  label,
  value,
  colorClass,
  delay = 0,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className={cn(
        "rounded-xl border bg-card/60 p-4 flex items-center gap-3",
        "border-border/40 hover:border-cyber-cyan/20 transition-colors",
      )}
    >
      <div
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
          colorClass,
        )}
      >
        <Icon size={18} />
      </div>
      <div>
        <p className="text-2xl font-mono font-bold text-foreground">{value}</p>
        <p className="text-xs font-mono text-muted-foreground">{label}</p>
      </div>
    </motion.div>
  );
}

export function OverviewPage({
  currentUser,
  users,
  logs,
  reports,
}: OverviewPageProps) {
  const verified = users.filter((u) => u.isVerified).length;
  const flagged = users.filter((u) => u.isFlagged).length;
  const recentLogs = logs.slice(0, 10);

  return (
    <section data-ocid="overview.section" className="space-y-6">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h2 className="text-xl font-mono font-bold text-foreground">
            Welcome, <span className="text-cyber-cyan">{currentUser}</span>
          </h2>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">
            {formatTimestamp(Date.now())}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-safe">
          <Activity size={12} className="animate-pulse" />
          System Active
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard
          icon={Users}
          label="Registered"
          value={users.length}
          colorClass="bg-cyber-cyan/10 text-cyber-cyan"
          delay={0.05}
        />
        <StatCard
          icon={ShieldCheck}
          label="Verified"
          value={verified}
          colorClass="bg-safe/10 text-safe"
          delay={0.1}
        />
        <StatCard
          icon={AlertTriangle}
          label="Flagged"
          value={flagged}
          colorClass="bg-destructive/10 text-destructive"
          delay={0.15}
        />
        <StatCard
          icon={FileWarning}
          label="Reports"
          value={reports.length}
          colorClass="bg-medium/10 text-medium"
          delay={0.2}
        />
        <StatCard
          icon={Activity}
          label="Activities"
          value={logs.length}
          colorClass="bg-muted text-muted-foreground"
          delay={0.25}
        />
      </div>

      {/* Recent activity feed */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
      >
        <h3 className="text-sm font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Recent Activity
        </h3>

        {recentLogs.length === 0 ? (
          <div
            data-ocid="overview.empty_state"
            className="rounded-xl border border-border/30 bg-card/40 p-8 text-center"
          >
            <Activity
              size={24}
              className="text-muted-foreground/40 mx-auto mb-2"
            />
            <p className="text-sm font-mono text-muted-foreground">
              No activity yet
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border/30 bg-card/40 overflow-hidden">
            <div className="divide-y divide-border/20">
              {recentLogs.map((log, i) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.04 }}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 text-xs font-mono",
                    log.isSuspicious && "bg-destructive/5",
                  )}
                >
                  <div
                    className={cn(
                      "w-1.5 h-1.5 rounded-full shrink-0",
                      log.isSuspicious ? "bg-destructive" : "bg-safe",
                    )}
                  />
                  <span className="text-cyber-cyan/80 truncate max-w-[100px] shrink-0">
                    {log.mobileNumber}
                  </span>
                  <span className="flex-1 text-foreground/80 truncate">
                    {log.actionType}
                  </span>
                  {log.isSuspicious && (
                    <Badge
                      variant="destructive"
                      className="text-[9px] px-1.5 py-0 shrink-0"
                    >
                      SUSPICIOUS
                    </Badge>
                  )}
                  <span className="text-muted-foreground/60 shrink-0 hidden sm:block">
                    {formatTimestamp(log.timestamp)}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </section>
  );
}
