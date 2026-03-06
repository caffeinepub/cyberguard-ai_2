import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useAnalyzeUrl } from "../hooks/useQueries";
import { ScoreBar } from "./ScoreBar";
import { ThreatBadge, ThreatBadgeLarge } from "./ThreatBadge";

const SAMPLE_URLS = [
  { url: "https://google.com", label: "google.com", safe: true },
  {
    url: "http://paypa1-secure-login.xyz/verify?account=12345",
    label: "paypa1-secure-login.xyz",
    safe: false,
  },
  {
    url: "http://amazon-gift-claim-now.tk/free",
    label: "amazon-gift-claim-now.tk",
    safe: false,
  },
];

/* ─── Radar loader ─────────────────────────────────────────────────────────── */
function RadarLoader() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-16 h-16">
        {/* Rings */}
        <div className="absolute inset-0 rounded-full border border-cyber-cyan/10" />
        <div className="absolute inset-2 rounded-full border border-cyber-cyan/15" />
        <div className="absolute inset-4 rounded-full border border-cyber-cyan/20" />
        {/* Sweep */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-0.5 h-7 bg-gradient-to-t from-cyber-cyan to-transparent rounded-full origin-bottom radar-sweep" />
        </div>
        {/* Center dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-cyber-cyan" />
        </div>
      </div>
      <div className="text-center">
        <p className="font-mono text-sm text-cyber-cyan">Scanning URL…</p>
        <p className="text-xs text-muted-foreground mt-1">
          AI threat analysis in progress
        </p>
      </div>
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────────────── */
export function UrlCheckerPage() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useAnalyzeUrl();

  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError("Please enter a URL to analyze.");
      return;
    }
    setError(null);
    mutation.reset();
    try {
      await mutation.mutateAsync(url.trim());
    } catch {
      // handled by mutation.isError
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") void handleAnalyze();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url);
    toast.success("URL copied to clipboard");
  };

  const score = mutation.data ? Number(mutation.data.score) : 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Page intro */}
      <div>
        <h2 className="text-base font-mono font-semibold text-foreground">
          URL Phishing Detection
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Paste any URL to check it for phishing signals, suspicious patterns,
          and known threat indicators.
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
              <Link2 size={14} className="text-cyber-cyan" />
              URL to Analyze
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="url-input" className="sr-only">
                Enter URL
              </Label>
              <div className="flex gap-2">
                <Input
                  id="url-input"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="https://example.com"
                  autoComplete="url"
                  spellCheck={false}
                  className={cn(
                    "font-mono text-sm bg-input border-border focus:border-cyber-cyan focus-visible:ring-cyber-cyan/30",
                    "placeholder:text-muted-foreground/40",
                  )}
                />
                <Button
                  onClick={handleAnalyze}
                  disabled={mutation.isPending}
                  className="shrink-0 font-mono text-sm bg-cyber-cyan/10 border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/20 hover:border-cyber-cyan/70 transition-all"
                >
                  {mutation.isPending ? (
                    <Loader2 size={14} className="animate-spin mr-1.5" />
                  ) : (
                    <Zap size={14} className="mr-1.5" />
                  )}
                  {mutation.isPending ? "Analyzing…" : "Analyze URL"}
                </Button>
              </div>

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

            {/* Sample URLs */}
            <div className="space-y-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                Quick test samples:
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_URLS.map(({ url: sampleUrl, label, safe }) => (
                  <button
                    type="button"
                    key={sampleUrl}
                    onClick={() => {
                      setUrl(sampleUrl);
                      setError(null);
                      mutation.reset();
                    }}
                    className={cn(
                      "text-xs font-mono px-2.5 py-1.5 rounded border transition-all",
                      "flex items-center gap-1.5",
                      safe
                        ? "border-safe/30 text-safe/80 bg-safe/5 hover:bg-safe/10 hover:border-safe/50"
                        : "border-high/30 text-high/80 bg-high/5 hover:bg-high/10 hover:border-high/50",
                    )}
                  >
                    {safe ? (
                      <CheckCircle2 size={10} />
                    ) : (
                      <TriangleAlert size={10} />
                    )}
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Loading / Result panel */}
      <AnimatePresence mode="wait">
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
                <RadarLoader />
              </CardContent>
            </Card>
          </motion.div>
        )}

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
              aria-label="URL analysis result"
              aria-live="polite"
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                  Analysis Result
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Analyzed URL display */}
                <div className="flex items-center gap-2 p-2.5 rounded-md bg-muted/30 border border-border group">
                  <Link2 size={12} className="text-muted-foreground shrink-0" />
                  <span className="font-mono text-xs text-foreground/80 truncate flex-1 min-w-0">
                    {url}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Copy URL"
                    >
                      <Copy size={12} />
                    </button>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Open URL in new tab"
                    >
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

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

                {/* Flags */}
                <div className="space-y-2">
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                    Security Indicators
                    {mutation.data.flags.length > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-high/20 text-high text-xs">
                        {mutation.data.flags.length} found
                      </span>
                    )}
                  </p>
                  {mutation.data.flags.length === 0 ? (
                    <div className="flex items-center gap-2 text-sm text-safe font-mono py-1">
                      <CheckCircle2 size={14} />
                      No suspicious indicators detected
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {mutation.data.flags.map((flag, index) => (
                        <motion.li
                          key={`flag-${flag}`}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-start gap-2 text-sm text-high/90 font-mono"
                        >
                          <TriangleAlert
                            size={13}
                            className="text-high mt-0.5 shrink-0"
                          />
                          {flag}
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
