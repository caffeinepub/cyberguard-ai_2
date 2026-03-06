import { Badge } from "@/components/ui/badge";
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
import { Activity } from "lucide-react";
import { motion } from "motion/react";
import { formatTimestamp } from "./formatTimestamp";
import type { ActivityLog } from "./types";

interface ActivityLogPageProps {
  logs: ActivityLog[];
}

export function ActivityLogPage({ logs }: ActivityLogPageProps) {
  return (
    <section className="space-y-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h2 className="text-xl font-mono font-bold text-foreground">
            Activity Log
          </h2>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">
            All recorded system events
          </p>
        </div>
        <Badge
          variant="outline"
          className="font-mono text-xs border-cyber-cyan/30 text-cyber-cyan/80"
        >
          {logs.length} entries
        </Badge>
      </motion.div>

      {logs.length === 0 ? (
        <div
          data-ocid="activity.empty_state"
          className="rounded-xl border border-border/30 bg-card/40 p-12 text-center"
        >
          <Activity
            size={28}
            className="text-muted-foreground/30 mx-auto mb-3"
          />
          <p className="text-sm font-mono text-muted-foreground">
            No activity recorded yet
          </p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="rounded-xl border border-border/30 overflow-hidden"
        >
          <ScrollArea className="h-[calc(100vh-280px)] min-h-[300px]">
            <Table data-ocid="activity.table">
              <TableHeader>
                <TableRow className="border-border/30 bg-muted/20 hover:bg-muted/20">
                  <TableHead className="font-mono text-xs text-muted-foreground w-12">
                    ID
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Mobile
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Action
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground hidden sm:table-cell">
                    Timestamp
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground w-24">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log, i) => (
                  <TableRow
                    key={log.id}
                    data-ocid={i < 3 ? `activity.row.${i + 1}` : undefined}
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
                    <TableCell className="text-cyber-cyan/80 py-2 truncate max-w-[100px]">
                      {log.mobileNumber}
                    </TableCell>
                    <TableCell className="text-foreground/80 py-2">
                      <span className="truncate block max-w-[180px]">
                        {log.actionType}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground/60 py-2 hidden sm:table-cell">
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
        </motion.div>
      )}
    </section>
  );
}
