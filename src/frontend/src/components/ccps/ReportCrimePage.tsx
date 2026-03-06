import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Loader2,
  Send,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { formatTimestamp } from "./formatTimestamp";
import type { CrimeReport } from "./types";
import { FRAUD_TYPES } from "./types";

interface ReportCrimePageProps {
  currentUser: string;
  reports: CrimeReport[];
  onSubmitReport: (
    reportedNumber: string,
    fraudType: string,
    description: string,
    reporterNumber: string,
  ) => void;
}

const FRAUD_COLOR: Record<string, string> = {
  Phishing: "border-destructive/40 text-destructive/80",
  "Scam Call": "border-medium/40 text-medium/80",
  "Identity Fraud": "border-high/40 text-high/80",
  "Fake Registration": "border-cyber-cyan/40 text-cyber-cyan/80",
  Other: "border-muted text-muted-foreground",
};

export function ReportCrimePage({
  currentUser,
  reports,
  onSubmitReport,
}: ReportCrimePageProps) {
  const [reportedNumber, setReportedNumber] = useState("");
  const [fraudType, setFraudType] = useState("");
  const [description, setDescription] = useState("");
  const [reporterNumber, setReporterNumber] = useState(currentUser);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleSubmit = useCallback(async () => {
    if (!reportedNumber.trim()) {
      setSubmitError("Reported number is required");
      return;
    }
    if (!/^\+?[\d\s\-()]{7,15}$/.test(reportedNumber.trim())) {
      setSubmitError("Enter a valid mobile number to report");
      return;
    }
    if (!fraudType) {
      setSubmitError("Select a fraud type");
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setSubmitError("Provide at least 10 characters of description");
      return;
    }

    setSubmitError("");
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));

    onSubmitReport(
      reportedNumber.trim(),
      fraudType,
      description.trim(),
      reporterNumber.trim(),
    );

    toast.success("Crime report submitted", {
      description: `${fraudType} report filed for ${reportedNumber}`,
    });

    setReportedNumber("");
    setFraudType("");
    setDescription("");
    setIsSubmitting(false);
  }, [reportedNumber, fraudType, description, reporterNumber, onSubmitReport]);

  return (
    <section className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-xl font-mono font-bold text-foreground">
          Report a Crime
        </h2>
        <p className="text-xs font-mono text-muted-foreground mt-0.5">
          Report suspicious mobile numbers or fraudulent activity
        </p>
      </motion.div>

      {/* Form */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="rounded-xl border border-border/30 bg-card/50 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
              Reported Number <span className="text-destructive">*</span>
            </Label>
            <Input
              data-ocid="report.reported_input"
              type="tel"
              placeholder="+91 98765 43210"
              value={reportedNumber}
              onChange={(e) => setReportedNumber(e.target.value)}
              className="font-mono bg-muted/20 border-border/40 focus:border-cyber-cyan/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
              Fraud Type <span className="text-destructive">*</span>
            </Label>
            <Select value={fraudType} onValueChange={setFraudType}>
              <SelectTrigger
                data-ocid="report.fraud_select"
                className="font-mono bg-muted/20 border-border/40 focus:border-cyber-cyan/40"
              >
                <SelectValue placeholder="Select type..." />
              </SelectTrigger>
              <SelectContent className="font-mono">
                {FRAUD_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
            Description <span className="text-destructive">*</span>
          </Label>
          <Textarea
            data-ocid="report.description_input"
            placeholder="Describe the fraudulent activity in detail..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="font-mono bg-muted/20 border-border/40 focus:border-cyber-cyan/40 resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
            Your Number (Reporter)
          </Label>
          <Input
            data-ocid="report.reporter_input"
            type="tel"
            placeholder="Your mobile number"
            value={reporterNumber}
            onChange={(e) => setReporterNumber(e.target.value)}
            className="font-mono bg-muted/20 border-border/40 focus:border-cyber-cyan/40"
          />
        </div>

        {submitError && (
          <div
            data-ocid="report.error_state"
            className="flex items-center gap-2 text-xs font-mono text-destructive bg-destructive/10 rounded-lg px-3 py-2"
          >
            <AlertTriangle size={12} />
            {submitError}
          </div>
        )}

        <Button
          data-ocid="report.submit_button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full font-mono bg-cyber-cyan/90 hover:bg-cyber-cyan text-background font-semibold"
        >
          {isSubmitting ? (
            <Loader2 size={15} className="animate-spin mr-2" />
          ) : (
            <Send size={15} className="mr-2" />
          )}
          Submit Report
        </Button>
      </motion.div>

      {/* Reports list */}
      {reports.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          <h3 className="text-sm font-mono font-semibold text-muted-foreground uppercase tracking-wider">
            Submitted Reports ({reports.length})
          </h3>

          <div className="space-y-2">
            {reports.map((report, i) => (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.05 }}
                className="rounded-xl border border-border/30 bg-card/40 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <FileWarning
                      size={13}
                      className="text-muted-foreground shrink-0"
                    />
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {report.reportedNumber}
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[9px] px-1.5 py-0 shrink-0",
                      FRAUD_COLOR[report.fraudType] ?? FRAUD_COLOR.Other,
                    )}
                  >
                    {report.fraudType}
                  </Badge>
                </div>
                <p className="text-xs font-mono text-muted-foreground line-clamp-2">
                  {report.description}
                </p>
                <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground/60">
                  <span>
                    Reported by: {report.reporterNumber || "Anonymous"}
                  </span>
                  <span>{formatTimestamp(report.timestamp)}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {reports.length === 0 && (
        <div
          data-ocid="report.empty_state"
          className="rounded-xl border border-border/20 bg-card/20 p-8 text-center"
        >
          <CheckCircle2 size={24} className="text-safe/40 mx-auto mb-2" />
          <p className="text-sm font-mono text-muted-foreground">
            No reports submitted yet
          </p>
        </div>
      )}
    </section>
  );
}
