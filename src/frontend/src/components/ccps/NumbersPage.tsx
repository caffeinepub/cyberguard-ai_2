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
import { AlertTriangle, ShieldCheck, Users } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { formatTimestamp } from "./formatTimestamp";
import type { MobileUser } from "./types";

interface NumbersPageProps {
  users: MobileUser[];
}

type Filter = "all" | "verified" | "flagged";

export function NumbersPage({ users }: NumbersPageProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = users.filter((u) => {
    if (filter === "verified") return u.isVerified;
    if (filter === "flagged") return u.isFlagged;
    return true;
  });

  const FILTERS: {
    id: Filter;
    label: string;
    count: number;
    icon: React.ElementType;
  }[] = [
    { id: "all", label: "All", count: users.length, icon: Users },
    {
      id: "verified",
      label: "Verified",
      count: users.filter((u) => u.isVerified).length,
      icon: ShieldCheck,
    },
    {
      id: "flagged",
      label: "Flagged",
      count: users.filter((u) => u.isFlagged).length,
      icon: AlertTriangle,
    },
  ];

  return (
    <section className="space-y-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h2 className="text-xl font-mono font-bold text-foreground">
            Registered Numbers
          </h2>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">
            Mobile number registry
          </p>
        </div>
        <Badge
          variant="outline"
          className="font-mono text-xs border-cyber-cyan/30 text-cyber-cyan/80"
        >
          {filtered.length} numbers
        </Badge>
      </motion.div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 rounded-lg bg-muted/30 w-fit">
        {FILTERS.map(({ id, label, count, icon: Icon }) => (
          <button
            key={id}
            data-ocid="numbers.filter.tab"
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-all duration-150",
              filter === id
                ? "bg-card text-cyber-cyan border border-cyber-cyan/20 shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon size={11} />
            {label}
            <span
              className={cn(
                "ml-0.5 text-[10px] px-1 py-0 rounded",
                filter === id
                  ? "text-cyber-cyan/80"
                  : "text-muted-foreground/60",
              )}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div
          data-ocid="numbers.empty_state"
          className="rounded-xl border border-border/30 bg-card/40 p-12 text-center"
        >
          <Users size={28} className="text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm font-mono text-muted-foreground">
            No numbers in this category
          </p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="rounded-xl border border-border/30 overflow-hidden"
        >
          <ScrollArea className="h-[calc(100vh-320px)] min-h-[280px]">
            <Table data-ocid="numbers.table">
              <TableHeader>
                <TableRow className="border-border/30 bg-muted/20 hover:bg-muted/20">
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Number
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground hidden sm:table-cell">
                    Registered
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Verified
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user, i) => (
                  <TableRow
                    key={user.number}
                    data-ocid={i < 3 ? `numbers.row.${i + 1}` : undefined}
                    className={cn(
                      "border-border/20 text-xs font-mono",
                      user.isFlagged
                        ? "bg-destructive/5 hover:bg-destructive/10"
                        : "hover:bg-muted/10",
                    )}
                  >
                    <TableCell className="text-cyber-cyan/80 py-3 font-semibold">
                      {user.number}
                    </TableCell>
                    <TableCell className="text-muted-foreground/60 py-3 hidden sm:table-cell">
                      {formatTimestamp(user.registrationTime)}
                    </TableCell>
                    <TableCell className="py-3">
                      {user.isVerified ? (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 border-safe/40 text-safe/80"
                        >
                          <ShieldCheck size={9} className="mr-0.5" />
                          YES
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 border-muted text-muted-foreground/60"
                        >
                          NO
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-3">
                      {user.isFlagged ? (
                        <Badge
                          variant="destructive"
                          className="text-[9px] px-1.5 py-0"
                        >
                          <AlertTriangle size={9} className="mr-0.5" />
                          FLAGGED
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 border-safe/30 text-safe/70"
                        >
                          CLEAR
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
