import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  FileWarning,
  Shield,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { formatTimestamp } from "./formatTimestamp";
import type { ActivityLog, CrimeReport, MobileUser } from "./types";

interface AdminPageProps {
  users: MobileUser[];
  logs: ActivityLog[];
  reports: CrimeReport[];
  onClearFlag: (number: string) => void;
}

export function AdminPage({
  users,
  logs,
  reports,
  onClearFlag,
}: AdminPageProps) {
  const verified = users.filter((u) => u.isVerified).length;
  const flagged = users.filter((u) => u.isFlagged).length;
  const suspicious = logs.filter((l) => l.isSuspicious).length;

  const handleClearFlag = (number: string) => {
    onClearFlag(number);
    toast.success("Flag cleared", {
      description: `${number} has been cleared`,
    });
  };

  return (
    <section data-ocid="admin.section" className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="w-8 h-8 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/30 flex items-center justify-center">
          <Shield size={15} className="text-cyber-cyan" />
        </div>
        <div>
          <h2 className="text-xl font-mono font-bold text-foreground">
            Admin Dashboard
          </h2>
          <p className="text-xs font-mono text-muted-foreground">
            System-wide security overview
          </p>
        </div>
      </motion.div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            icon: Users,
            label: "Total Users",
            value: users.length,
            color: "text-cyber-cyan bg-cyber-cyan/10",
          },
          {
            icon: ShieldCheck,
            label: "Verified",
            value: verified,
            color: "text-safe bg-safe/10",
          },
          {
            icon: AlertTriangle,
            label: "Flagged",
            value: flagged,
            color: "text-destructive bg-destructive/10",
          },
          {
            icon: Activity,
            label: "Suspicious Logs",
            value: suspicious,
            color: "text-medium bg-medium/10",
          },
        ].map(({ icon: Icon, label, value, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="rounded-xl border border-border/30 bg-card/50 p-4"
          >
            <div
              className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center mb-2",
                color,
              )}
            >
              <Icon size={15} />
            </div>
            <p className="text-xl font-mono font-bold text-foreground">
              {value}
            </p>
            <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
              {label}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Flagged numbers */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="space-y-3"
      >
        <h3 className="text-sm font-mono font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <AlertTriangle size={13} className="text-destructive" />
          Flagged Numbers
          {flagged > 0 && (
            <Badge
              variant="destructive"
              className="text-[9px] px-1.5 py-0 ml-1"
            >
              {flagged}
            </Badge>
          )}
        </h3>

        {flagged === 0 ? (
          <div className="rounded-xl border border-border/20 bg-card/20 p-6 text-center">
            <ShieldCheck size={20} className="text-safe/40 mx-auto mb-2" />
            <p className="text-xs font-mono text-muted-foreground">
              No flagged numbers
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border/30 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border/30 bg-muted/20 hover:bg-muted/20">
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Number
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground hidden sm:table-cell">
                    Registered
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Actions in Window
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground w-24">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users
                  .filter((u) => u.isFlagged)
                  .map((user) => (
                    <TableRow
                      key={user.number}
                      className="border-border/20 text-xs font-mono bg-destructive/5 hover:bg-destructive/10"
                    >
                      <TableCell className="text-cyber-cyan/80 py-3 font-semibold">
                        {user.number}
                      </TableCell>
                      <TableCell className="text-muted-foreground/60 py-3 hidden sm:table-cell">
                        {formatTimestamp(user.registrationTime)}
                      </TableCell>
                      <TableCell className="py-3">
                        <span className="text-destructive font-semibold">
                          {user.actionTimestamps.length}
                        </span>
                        <span className="text-muted-foreground/60 ml-1">
                          recent actions
                        </span>
                      </TableCell>
                      <TableCell className="py-3">
                        <Button
                          data-ocid="admin.delete_button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleClearFlag(user.number)}
                          className="text-[10px] font-mono border-safe/30 text-safe/70 hover:bg-safe/10 h-6 px-2"
                        >
                          <XCircle size={10} className="mr-1" />
                          Clear Flag
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        )}
      </motion.div>

      {/* All activity log */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="space-y-3"
      >
        <h3 className="text-sm font-mono font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Activity size={13} className="text-cyber-cyan" />
          Full Activity Log
          <Badge
            variant="outline"
            className="text-[9px] px-1.5 py-0 border-cyber-cyan/30 text-cyber-cyan/70 ml-1"
          >
            {logs.length}
          </Badge>
        </h3>

        {logs.length === 0 ? (
          <div className="rounded-xl border border-border/20 bg-card/20 p-6 text-center">
            <Activity
              size={20}
              className="text-muted-foreground/30 mx-auto mb-2"
            />
            <p className="text-xs font-mono text-muted-foreground">
              No activity logged
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border/30 overflow-hidden">
            <ScrollArea className="h-[280px]">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/30 bg-muted/20 hover:bg-muted/20">
                    <TableHead className="font-mono text-xs text-muted-foreground w-12">
                      ID
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground">
                      Number
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground">
                      Action
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground hidden md:table-cell">
                      Timestamp
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground w-24">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow
                      key={log.id}
                      className={cn(
                        "border-border/20 text-xs font-mono",
                        log.isSuspicious
                          ? "bg-destructive/5 hover:bg-destructive/10"
                          : "hover:bg-muted/10",
                      )}
                    >
                      <TableCell className="text-muted-foreground py-2">
                        #{log.id}
                      </TableCell>
                      <TableCell className="text-cyber-cyan/80 py-2 truncate max-w-[90px]">
                        {log.mobileNumber}
                      </TableCell>
                      <TableCell className="text-foreground/80 py-2">
                        <span className="truncate block max-w-[160px]">
                          {log.actionType}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground/60 py-2 hidden md:table-cell">
                        {formatTimestamp(log.timestamp)}
                      </TableCell>
                      <TableCell className="py-2">
                        {log.isSuspicious ? (
                          <Badge
                            variant="destructive"
                            className="text-[9px] px-1.5 py-0"
                          >
                            SUSPICIOUS
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 border-safe/30 text-safe/70"
                          >
                            NORMAL
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        )}
      </motion.div>

      {/* All crime reports */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="space-y-3"
      >
        <h3 className="text-sm font-mono font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <FileWarning size={13} className="text-medium" />
          Crime Reports
          <Badge
            variant="outline"
            className="text-[9px] px-1.5 py-0 border-medium/30 text-medium/70 ml-1"
          >
            {reports.length}
          </Badge>
        </h3>

        {reports.length === 0 ? (
          <div className="rounded-xl border border-border/20 bg-card/20 p-6 text-center">
            <FileWarning
              size={20}
              className="text-muted-foreground/30 mx-auto mb-2"
            />
            <p className="text-xs font-mono text-muted-foreground">
              No crime reports filed
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border/30 overflow-hidden">
            <ScrollArea className="h-[240px]">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/30 bg-muted/20 hover:bg-muted/20">
                    <TableHead className="font-mono text-xs text-muted-foreground w-12">
                      ID
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground">
                      Reported #
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground">
                      Type
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground hidden md:table-cell">
                      Filed By
                    </TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground hidden lg:table-cell">
                      Timestamp
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((r) => (
                    <TableRow
                      key={r.id}
                      className="border-border/20 text-xs font-mono hover:bg-muted/10"
                    >
                      <TableCell className="text-muted-foreground py-2">
                        #{r.id}
                      </TableCell>
                      <TableCell className="text-cyber-cyan/80 py-2 font-semibold">
                        {r.reportedNumber}
                      </TableCell>
                      <TableCell className="py-2">
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 border-medium/30 text-medium/80"
                        >
                          {r.fraudType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground/60 py-2 hidden md:table-cell">
                        {r.reporterNumber || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground/60 py-2 hidden lg:table-cell">
                        {formatTimestamp(r.timestamp)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        )}
      </motion.div>
    </section>
  );
}
