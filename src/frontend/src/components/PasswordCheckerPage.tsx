import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  XCircle,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAnalyzePassword } from "../hooks/useQueries";
import type { StrengthLevel } from "../hooks/useQueries";
import { ScoreBar } from "./ScoreBar";
import { StrengthBadge, StrengthBadgeLarge } from "./StrengthBadge";

/* ─── Helpers ──────────────────────────────────────────────────────────────── */

function getStrengthColor(level: StrengthLevel): string {
  const map: Record<string, string> = {
    Weak: "text-weak",
    Moderate: "text-moderate",
    Strong: "text-strong",
    VeryStrong: "text-very-strong",
  };
  return map[level as string] ?? "text-foreground";
}

function getStrengthLabel(level: StrengthLevel): string {
  return (level as string) === "VeryStrong" ? "Very Strong" : (level as string);
}

/* ─── Segmented strength meter ─────────────────────────────────────────────── */

const STRENGTH_SEGMENTS = [
  { id: "weak", threshold: 0, activeColor: "bg-weak" },
  { id: "mod", threshold: 30, activeColor: "bg-moderate" },
  { id: "strong", threshold: 60, activeColor: "bg-strong" },
  { id: "vs", threshold: 85, activeColor: "bg-very-strong" },
];

function SegmentedMeter({ score }: { score: number }) {
  return (
    <div className="flex gap-1 h-1.5" aria-hidden="true">
      {STRENGTH_SEGMENTS.map((seg) => (
        <div
          key={seg.id}
          className={cn(
            "flex-1 rounded-full transition-all duration-500",
            score > seg.threshold ? seg.activeColor : "bg-muted",
          )}
        />
      ))}
    </div>
  );
}

/* ─── Complexity checklist ─────────────────────────────────────────────────── */

interface ComplexityRule {
  label: string;
  test: (pw: string) => boolean;
}

const COMPLEXITY_RULES: ComplexityRule[] = [
  { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { label: "At least 12 characters", test: (pw) => pw.length >= 12 },
  { label: "Contains uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { label: "Contains lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { label: "Contains a number", test: (pw) => /\d/.test(pw) },
  {
    label: "Contains special character",
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

function ComplexityChecklist({ password }: { password: string }) {
  if (!password) return null;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
      {COMPLEXITY_RULES.map((rule) => {
        const passes = rule.test(password);
        return (
          <div
            key={rule.label}
            className={cn(
              "flex items-center gap-1.5 text-xs font-mono transition-colors",
              passes ? "text-safe/80" : "text-muted-foreground/60",
            )}
          >
            {passes ? (
              <CheckCircle2 size={11} className="text-safe shrink-0" />
            ) : (
              <XCircle
                size={11}
                className="text-muted-foreground/40 shrink-0"
              />
            )}
            {rule.label}
          </div>
        );
      })}
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────────────── */

export function PasswordCheckerPage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mutation = useAnalyzePassword();
  // Keep mutation fns in a ref so the debounced callback stays stable
  const mutationRef = useRef(mutation);
  mutationRef.current = mutation;

  // Debounced real-time check — stable callback via mutationRef
  const handlePasswordChange = useCallback((value: string) => {
    setPassword(value);
    setError(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.length === 0) {
      mutationRef.current.reset();
      return;
    }

    debounceRef.current = setTimeout(() => {
      void mutationRef.current.mutateAsync(value);
    }, 500);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleManualCheck = async () => {
    if (!password.trim()) {
      setError("Please enter a password to check.");
      return;
    }
    setError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await mutation.mutateAsync(password);
  };

  const score = mutation.data ? Number(mutation.data.score) : 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Page intro */}
      <div>
        <h2 className="text-base font-mono font-semibold text-foreground">
          Password Strength Evaluator
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Check your password's strength and get AI-powered tips for
          improvement. Your password is never stored.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card className="border-border bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 font-mono text-xs text-muted-foreground uppercase tracking-widest">
              <KeyRound size={14} className="text-cyber-cyan" />
              Password Input
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Security notice */}
            <div className="flex items-start gap-2.5 p-3 rounded-md border border-cyber-cyan/20 bg-cyber-cyan/5">
              <Lock size={13} className="text-cyber-cyan mt-0.5 shrink-0" />
              <p className="text-xs font-mono text-cyber-cyan/75 leading-relaxed">
                Analyzed securely on-device. Only the strength result is stored
                — your actual password is never saved or transmitted.
              </p>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="password-input"
                className="text-xs font-mono text-muted-foreground uppercase tracking-wider"
              >
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password-input"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  placeholder="Enter a password to evaluate…"
                  className={cn(
                    "font-mono text-sm bg-input border-border pr-10",
                    "focus:border-cyber-cyan focus-visible:ring-cyber-cyan/30",
                    "placeholder:text-muted-foreground/40",
                  )}
                  autoComplete="new-password"
                  name="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {/* Real-time inline strength feedback */}
              {password.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-2"
                >
                  <SegmentedMeter score={score} />
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-muted-foreground">
                      {password.length} characters
                    </span>
                    <span className="flex items-center gap-1.5">
                      {mutation.isPending && (
                        <Loader2
                          size={10}
                          className="animate-spin text-cyber-cyan"
                        />
                      )}
                      {mutation.data && (
                        <span
                          className={getStrengthColor(
                            mutation.data.strengthLevel,
                          )}
                        >
                          {getStrengthLabel(mutation.data.strengthLevel)}
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Complexity checklist — always visible while typing */}
                  <ComplexityChecklist password={password} />
                </motion.div>
              )}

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
                    {error ?? `Check failed: ${mutation.error?.message}`}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={handleManualCheck}
                disabled={mutation.isPending || !password}
                className="font-mono text-sm bg-cyber-cyan/10 border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/20 hover:border-cyber-cyan/70 transition-all"
              >
                {mutation.isPending ? (
                  <Loader2 size={14} className="animate-spin mr-1.5" />
                ) : (
                  <Zap size={14} className="mr-1.5" />
                )}
                Check Password
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <AnimatePresence mode="wait">
        {/* Initial loading (no prior result) */}
        {mutation.isPending && !mutation.data && (
          <motion.div
            key="loading"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="border-cyber-cyan/20 bg-card">
              <CardContent className="py-8">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 size={26} className="animate-spin text-cyber-cyan" />
                  <p className="font-mono text-sm text-cyber-cyan">
                    Evaluating password strength…
                  </p>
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
                (mutation.data.strengthLevel as string) === "Weak"
                  ? "border-weak/30"
                  : (mutation.data.strengthLevel as string) === "Moderate"
                    ? "border-moderate/30"
                    : (mutation.data.strengthLevel as string) === "Strong"
                      ? "border-strong/30"
                      : "border-very-strong/30",
              )}
              aria-label="Password strength result"
              aria-live="polite"
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                  Strength Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Main result grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <StrengthBadgeLarge level={mutation.data.strengthLevel} />
                  <div className="space-y-4 flex flex-col justify-center">
                    <ScoreBar
                      score={score}
                      strengthLevel={mutation.data.strengthLevel}
                    />
                    <div className="rounded-md border border-border bg-muted/20 px-3 py-2.5 space-y-0.5">
                      <p className="text-xs font-mono text-muted-foreground">
                        Score:{" "}
                        <span
                          className={cn(
                            "font-bold",
                            getStrengthColor(mutation.data.strengthLevel),
                          )}
                        >
                          {score}
                        </span>
                        <span className="text-muted-foreground">/100</span>
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {score >= 85
                          ? "Excellent — highly resistant to attacks"
                          : score >= 60
                            ? "Good, but additional complexity helps"
                            : score >= 30
                              ? "Moderate — add length and special chars"
                              : "Weak — very vulnerable to brute-force"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* AI improvement tips */}
                {mutation.data.tips.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      {(mutation.data.strengthLevel as string) === "VeryStrong"
                        ? "Strengths"
                        : "AI Improvement Tips"}
                    </p>
                    <ul className="space-y-2">
                      {mutation.data.tips.map((tip, index) => {
                        const isStrong =
                          (mutation.data!.strengthLevel as string) ===
                          "VeryStrong";
                        return (
                          <motion.li
                            key={`tip-${tip}`}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-start gap-2.5 text-sm font-mono"
                          >
                            {isStrong ? (
                              <CheckCircle2
                                size={13}
                                className="text-very-strong mt-0.5 shrink-0"
                              />
                            ) : (
                              <XCircle
                                size={13}
                                className="text-high/70 mt-0.5 shrink-0"
                              />
                            )}
                            <span className="text-foreground/75 leading-relaxed">
                              {tip}
                            </span>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {mutation.data.tips.length === 0 && (
                  <div className="flex items-center gap-2 text-sm text-very-strong font-mono py-1">
                    <CheckCircle2 size={14} />
                    All security checks passed!
                  </div>
                )}

                {/* Strength badge footer */}
                <div className="pt-2 border-t border-border/50 flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono">
                    Strength:
                  </span>
                  <StrengthBadge
                    level={mutation.data.strengthLevel}
                    size="sm"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
