import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileText,
  Loader2,
  Mail,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useAnalyzeEmail } from "../hooks/useQueries";
import { ScoreBar } from "./ScoreBar";
import { ThreatBadge, ThreatBadgeLarge } from "./ThreatBadge";

const SAMPLE_PHISHING_EMAIL = `From: security@paypal-account-alert.com
Subject: URGENT: Your account has been compromised - Verify immediately!

Dear Valued Customer,

We have detected suspicious activity on your PayPal account. Your account has been temporarily limited.

To restore full access, click the link below and verify your identity within 24 hours:

http://paypal-secure-verify.xyz/confirm?token=abc123&redirect=login

You will need to provide:
- Full name
- Credit card number
- Social Security Number
- Bank account details

FAILURE TO VERIFY WILL RESULT IN PERMANENT ACCOUNT SUSPENSION.

Do not reply to this email. This is an automated security message.

PayPal Security Team
© 2024 PayPal Inc. All rights reserved.`;

/* ─── Email preview accordion ──────────────────────────────────────────────── */
function EmailPreview({ content }: { content: string }) {
  const [open, setOpen] = useState(false);
  const preview = content.slice(0, 120).replace(/\n/g, " ");

  return (
    <div className="rounded-md border border-border overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-xs font-mono text-muted-foreground hover:bg-muted/30 transition-colors"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 min-w-0">
          <FileText size={12} className="shrink-0" />
          <span className="truncate">
            {open ? "Analyzed email content" : `${preview}…`}
          </span>
        </span>
        <ChevronDown
          size={13}
          className={cn(
            "shrink-0 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <pre className="px-3 pb-3 pt-2 text-xs font-mono text-foreground/60 whitespace-pre-wrap break-words leading-relaxed border-t border-border bg-muted/10 max-h-48 overflow-y-auto">
              {content}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────────────── */
export function EmailAnalyzerPage() {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useAnalyzeEmail();

  const handleAnalyze = async () => {
    if (!content.trim()) {
      setError("Please paste email content to analyze.");
      return;
    }
    setError(null);
    mutation.reset();
    try {
      await mutation.mutateAsync(content.trim());
    } catch {
      // handled by mutation.isError
    }
  };

  const handleLoadSample = () => {
    setContent(SAMPLE_PHISHING_EMAIL);
    setError(null);
    mutation.reset();
  };

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const score = mutation.data ? Number(mutation.data.score) : 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Page intro */}
      <div>
        <h2 className="text-base font-mono font-semibold text-foreground">
          Email Content Analysis
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Paste the full content of a suspicious email to detect phishing
          patterns, social engineering, and malicious links.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card className="border-border bg-card">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="flex items-center gap-2 font-mono text-xs text-muted-foreground uppercase tracking-widest">
                <Mail size={14} className="text-cyber-cyan" />
                Email Content
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLoadSample}
                className="text-xs font-mono border-border hover:border-cyber-cyan/50 hover:text-cyber-cyan gap-1.5"
              >
                <FileText size={12} />
                Load Sample Phishing Email
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-content" className="sr-only">
                Email content
              </Label>
              <Textarea
                id="email-content"
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setError(null);
                }}
                rows={8}
                placeholder={
                  "Paste the full email content here…\n\nExample:\nFrom: support@suspicious-domain.xyz\nSubject: URGENT: Your account needs verification\n\nDear user, click here to verify your credentials immediately..."
                }
                className={cn(
                  "font-mono text-sm resize-none bg-input border-border",
                  "focus:border-cyber-cyan focus-visible:ring-cyber-cyan/30",
                  "placeholder:text-muted-foreground/35",
                )}
              />

              <AnimatePresence>
                {(error || mutation.isError) && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="text-xs text-high font-mono flex items-center gap-1.5"
                    role="alert"
                  >
                    <AlertCircle size={12} />
                    {error ?? `Analysis failed: ${mutation.error?.message}`}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-muted-foreground font-mono tabular-nums">
                {content.length.toLocaleString()} chars
                {wordCount > 0 && <> · {wordCount.toLocaleString()} words</>}
              </p>
              <Button
                onClick={handleAnalyze}
                disabled={mutation.isPending || !content.trim()}
                className="font-mono text-sm bg-cyber-cyan/10 border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/20 hover:border-cyber-cyan/70 transition-all"
              >
                {mutation.isPending ? (
                  <Loader2 size={14} className="animate-spin mr-1.5" />
                ) : (
                  <Zap size={14} className="mr-1.5" />
                )}
                {mutation.isPending ? "Analyzing…" : "Analyze Email"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <AnimatePresence mode="wait">
        {/* Loading state */}
        {mutation.isPending && (
          <motion.div
            key="loading"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="border-cyber-cyan/20 bg-card">
              <CardContent className="py-10">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="w-14 h-14 rounded-full border border-cyber-cyan/15 flex items-center justify-center">
                      <Mail size={22} className="text-cyber-cyan" />
                    </div>
                    <div className="absolute inset-0 rounded-full border border-cyber-cyan/30 animate-ping" />
                  </div>
                  <div className="text-center">
                    <p className="font-mono text-sm text-cyber-cyan">
                      Analyzing email content…
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Checking for phishing patterns &amp; social engineering
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Results */}
        {mutation.isSuccess && mutation.data && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <Card
              className={cn(
                "border bg-card",
                (mutation.data.threatLevel as string) === "HighRisk"
                  ? "border-high/30 shadow-glow-high"
                  : (mutation.data.threatLevel as string) === "MediumRisk"
                    ? "border-medium/30"
                    : "border-safe/30 shadow-glow-safe",
              )}
              aria-label="Email analysis result"
              aria-live="polite"
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                  Email Analysis Result
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Analyzed email preview (collapsible) */}
                {content && <EmailPreview content={content} />}

                {/* Main result grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ThreatBadgeLarge level={mutation.data.threatLevel} />
                  <div className="space-y-4 flex flex-col justify-center">
                    <ScoreBar
                      score={score}
                      threatLevel={mutation.data.threatLevel}
                    />
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {mutation.data.explanation}
                    </p>
                  </div>
                </div>

                {/* Phishing indicators */}
                <div className="space-y-2">
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                    Phishing Indicators Detected
                    {mutation.data.indicators.length > 0 && (
                      <span
                        className={cn(
                          "ml-2 px-1.5 py-0.5 rounded text-xs",
                          (mutation.data.threatLevel as string) === "HighRisk"
                            ? "bg-high/20 text-high"
                            : "bg-medium/20 text-medium",
                        )}
                      >
                        {mutation.data.indicators.length}
                      </span>
                    )}
                  </p>
                  {mutation.data.indicators.length === 0 ? (
                    <div className="flex items-center gap-2 text-sm text-safe font-mono py-1">
                      <CheckCircle2 size={14} />
                      No phishing indicators found
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {mutation.data.indicators.map((indicator, index) => (
                        <motion.li
                          key={`indicator-${indicator}`}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-start gap-2 text-sm font-mono"
                        >
                          <TriangleAlert
                            size={13}
                            className={cn(
                              "mt-0.5 shrink-0",
                              (mutation.data.threatLevel as string) ===
                                "HighRisk"
                                ? "text-high"
                                : "text-medium",
                            )}
                          />
                          <span
                            className={cn(
                              (mutation.data.threatLevel as string) ===
                                "HighRisk"
                                ? "text-high/80"
                                : "text-medium/80",
                            )}
                          >
                            {indicator}
                          </span>
                        </motion.li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Verdict footer */}
                <div className="pt-2 border-t border-border/50 flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono">
                    Verdict:
                  </span>
                  <ThreatBadge level={mutation.data.threatLevel} size="sm" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
