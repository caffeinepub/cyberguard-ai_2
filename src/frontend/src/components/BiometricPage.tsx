import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Fingerprint,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  ShieldOff,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";

/* ─── Types ─────────────────────────────────────────────────────────────────── */

interface CredentialRecord {
  credentialId: string; // base64url-encoded
  registeredAt: string; // ISO timestamp
}

interface VerificationResult {
  success: boolean;
  timestamp: string;
  message: string;
}

/* ─── Helpers ───────────────────────────────────────────────────────────────── */

const STORAGE_KEY = "cyberguard_webauthn_credential";

function loadCredential(): CredentialRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CredentialRecord;
  } catch {
    return null;
  }
}

function saveCredential(record: CredentialRecord): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

function clearCredential(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** Convert ArrayBuffer → base64url string */
function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/** Convert base64url string → Uint8Array */
function base64urlToUint8Array(base64url: string): Uint8Array {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "=",
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Check if WebAuthn is available in this browser */
function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator?.credentials?.create === "function" &&
    typeof navigator?.credentials?.get === "function"
  );
}

/* ─── Info section ──────────────────────────────────────────────────────────── */

const SECURITY_TIPS = [
  {
    icon: Fingerprint,
    title: "Your biometric stays on-device",
    body: "Fingerprint data never leaves your device or gets uploaded anywhere. WebAuthn uses cryptographic keys, not raw biometric templates.",
  },
  {
    icon: Lock,
    title: "Phishing-resistant by design",
    body: "WebAuthn credentials are scoped to a specific origin (domain). A phishing site on a different domain cannot use or steal your key.",
  },
  {
    icon: ShieldCheck,
    title: "Hardware-backed security",
    body: "On supported devices, the private key is stored in a Trusted Platform Module (TPM) or Secure Enclave — inaccessible even to the OS.",
  },
];

/* ─── Main Component ────────────────────────────────────────────────────────── */

export function BiometricPage() {
  const [credential, setCredential] = useState<CredentialRecord | null>(() =>
    loadCredential(),
  );
  const [verificationResult, setVerificationResult] =
    useState<VerificationResult | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const webAuthnSupported = isWebAuthnSupported();

  // Pulse the fingerprint icon during scanning
  useEffect(() => {
    setIsScanning(isRegistering || isVerifying);
  }, [isRegistering, isVerifying]);

  /* ── Register ── */
  const handleRegister = useCallback(async () => {
    setError(null);
    setIsRegistering(true);

    try {
      // Random 32-byte challenge
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      // Random user ID — represents this "local" user
      const userId = crypto.getRandomValues(new Uint8Array(16));

      const publicKeyOptions: PublicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: "CyberGuard AI",
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: "CyberGuard User",
          displayName: "CyberGuard User",
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 }, // ES256
          { type: "public-key", alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
        },
        timeout: 60000,
        attestation: "none",
      };

      const newCredential = (await navigator.credentials.create({
        publicKey: publicKeyOptions,
      })) as PublicKeyCredential | null;

      if (!newCredential) {
        throw new Error("Credential creation returned null.");
      }

      const record: CredentialRecord = {
        credentialId: bufferToBase64url(newCredential.rawId),
        registeredAt: new Date().toISOString(),
      };

      saveCredential(record);
      setCredential(record);
      setVerificationResult(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes("cancelled") ||
        msg.includes("NotAllowedError") ||
        (msg.toLowerCase().includes("user") &&
          msg.toLowerCase().includes("cancel"))
      ) {
        setError("Registration was cancelled. Try again when ready.");
      } else {
        setError(`Registration failed: ${msg}`);
      }
    } finally {
      setIsRegistering(false);
    }
  }, []);

  /* ── Verify ── */
  const handleVerify = useCallback(async () => {
    if (!credential) return;
    setError(null);
    setIsVerifying(true);

    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const credentialIdBytes = base64urlToUint8Array(credential.credentialId);
      const credentialId = credentialIdBytes.buffer.slice(
        credentialIdBytes.byteOffset,
        credentialIdBytes.byteOffset + credentialIdBytes.byteLength,
      ) as ArrayBuffer;

      const assertionOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        allowCredentials: [
          {
            type: "public-key",
            id: credentialId,
            transports: ["internal"],
          },
        ],
        userVerification: "required",
        timeout: 60000,
      };

      const assertion = await navigator.credentials.get({
        publicKey: assertionOptions,
      });

      if (assertion) {
        setVerificationResult({
          success: true,
          timestamp: new Date().toISOString(),
          message: "Identity verified — biometric authentication successful.",
        });
      } else {
        setVerificationResult({
          success: false,
          timestamp: new Date().toISOString(),
          message: "Verification failed — no assertion returned.",
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isCancelled =
        msg.includes("NotAllowedError") ||
        (msg.toLowerCase().includes("user") &&
          msg.toLowerCase().includes("cancel"));

      setVerificationResult({
        success: false,
        timestamp: new Date().toISOString(),
        message: isCancelled
          ? "Verification cancelled by user."
          : `Verification failed: ${msg}`,
      });
    } finally {
      setIsVerifying(false);
    }
  }, [credential]);

  /* ── Remove registration ── */
  const handleRemove = useCallback(() => {
    clearCredential();
    setCredential(null);
    setVerificationResult(null);
    setError(null);
  }, []);

  /* ── Unsupported browser ── */
  if (!webAuthnSupported) {
    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <PageIntro />
        <Card className="border-high/30 bg-card">
          <CardContent className="py-10 flex flex-col items-center gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl border border-high/30 bg-high/10 flex items-center justify-center">
              <ShieldOff size={28} className="text-high" />
            </div>
            <div>
              <p className="font-mono font-semibold text-foreground">
                Browser Not Supported
              </p>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                Your browser does not support the Web Authentication API
                (WebAuthn). Try a modern browser such as Chrome, Firefox,
                Safari, or Edge.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <PageIntro />

      {/* ── Fingerprint hero card ─────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card className="border-cyber-cyan/30 bg-card overflow-hidden">
          {/* Subtle grid decoration */}
          <div
            className="absolute inset-0 opacity-30 pointer-events-none bg-hex-grid"
            aria-hidden="true"
          />
          <CardHeader className="pb-4 relative">
            <CardTitle className="flex items-center gap-2 font-mono text-xs text-muted-foreground uppercase tracking-widest">
              <Fingerprint size={14} className="text-cyber-cyan" />
              Biometric Registration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 relative">
            {/* Central fingerprint icon */}
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="relative">
                {/* Outer ring */}
                <motion.div
                  animate={
                    isScanning
                      ? { scale: [1, 1.15, 1], opacity: [0.4, 0.1, 0.4] }
                      : { scale: 1, opacity: 0.15 }
                  }
                  transition={
                    isScanning
                      ? {
                          duration: 1.4,
                          repeat: Number.POSITIVE_INFINITY,
                          ease: "easeInOut",
                        }
                      : {}
                  }
                  className="absolute inset-0 rounded-full border-2 border-cyber-cyan -m-3"
                />
                <motion.div
                  animate={
                    isScanning
                      ? {
                          scale: [1, 1.08, 1],
                          filter: [
                            "drop-shadow(0 0 8px oklch(0.82 0.18 195 / 0.6))",
                            "drop-shadow(0 0 20px oklch(0.82 0.18 195 / 0.9))",
                            "drop-shadow(0 0 8px oklch(0.82 0.18 195 / 0.6))",
                          ],
                        }
                      : {
                          filter:
                            "drop-shadow(0 0 6px oklch(0.82 0.18 195 / 0.3))",
                        }
                  }
                  transition={
                    isScanning
                      ? {
                          duration: 1.4,
                          repeat: Number.POSITIVE_INFINITY,
                          ease: "easeInOut",
                        }
                      : {}
                  }
                >
                  <div
                    className={cn(
                      "w-20 h-20 rounded-2xl border-2 flex items-center justify-center transition-colors duration-300",
                      credential
                        ? "border-safe/50 bg-safe/10"
                        : "border-cyber-cyan/40 bg-cyber-cyan/10",
                    )}
                  >
                    <Fingerprint
                      size={40}
                      className={cn(
                        "transition-colors duration-300",
                        credential ? "text-safe" : "text-cyber-cyan",
                      )}
                      strokeWidth={1.5}
                    />
                  </div>
                </motion.div>
              </div>

              {/* Status label */}
              <div className="text-center space-y-1">
                <AnimatePresence mode="wait">
                  {isRegistering && (
                    <motion.p
                      key="registering"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="text-sm font-mono text-cyber-cyan flex items-center gap-2 justify-center"
                    >
                      <Loader2 size={13} className="animate-spin" />
                      Awaiting biometric scan…
                    </motion.p>
                  )}
                  {isVerifying && (
                    <motion.p
                      key="verifying"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="text-sm font-mono text-cyber-cyan flex items-center gap-2 justify-center"
                    >
                      <Loader2 size={13} className="animate-spin" />
                      Verifying identity…
                    </motion.p>
                  )}
                  {!isRegistering && !isVerifying && (
                    <motion.p
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-sm font-mono text-muted-foreground"
                    >
                      {credential
                        ? "Fingerprint registered and ready"
                        : "No fingerprint registered yet"}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {!credential ? (
                <Button
                  onClick={() => void handleRegister()}
                  disabled={isRegistering}
                  className="font-mono text-sm bg-cyber-cyan/10 border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/20 hover:border-cyber-cyan/70 transition-all"
                >
                  {isRegistering ? (
                    <Loader2 size={14} className="animate-spin mr-1.5" />
                  ) : (
                    <Fingerprint size={14} className="mr-1.5" />
                  )}
                  Register Fingerprint
                </Button>
              ) : (
                <>
                  <Button
                    onClick={() => void handleVerify()}
                    disabled={isVerifying || isRegistering}
                    className="font-mono text-sm bg-safe/10 border border-safe/40 text-safe hover:bg-safe/20 hover:border-safe/70 transition-all"
                  >
                    {isVerifying ? (
                      <Loader2 size={14} className="animate-spin mr-1.5" />
                    ) : (
                      <ShieldCheck size={14} className="mr-1.5" />
                    )}
                    Verify Identity
                  </Button>
                  <Button
                    onClick={handleRegister}
                    disabled={isRegistering || isVerifying}
                    variant="outline"
                    className="font-mono text-sm border-cyber-cyan/30 text-cyber-cyan/70 hover:text-cyber-cyan hover:border-cyber-cyan/60 transition-all"
                  >
                    {isRegistering ? (
                      <Loader2 size={14} className="animate-spin mr-1.5" />
                    ) : (
                      <Fingerprint size={14} className="mr-1.5" />
                    )}
                    Re-register
                  </Button>
                  <Button
                    onClick={handleRemove}
                    disabled={isRegistering || isVerifying}
                    variant="ghost"
                    className="font-mono text-sm text-muted-foreground hover:text-high/80 hover:bg-high/10 transition-all"
                  >
                    <XCircle size={14} className="mr-1.5" />
                    Remove
                  </Button>
                </>
              )}
            </div>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-start gap-2.5 p-3 rounded-md border border-high/30 bg-high/5"
                  role="alert"
                >
                  <AlertCircle
                    size={13}
                    className="text-high mt-0.5 shrink-0"
                  />
                  <p className="text-xs font-mono text-high/80">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Status card ──────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
      >
        <Card className="border-border/40 bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 font-mono text-xs text-muted-foreground uppercase tracking-widest">
              <Info size={14} className="text-cyber-cyan" />
              Authentication Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Registration status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <StatusRow
                label="Registration"
                value={
                  credential ? (
                    <Badge className="font-mono text-xs bg-safe/15 text-safe border-safe/30 hover:bg-safe/20">
                      <CheckCircle2 size={10} className="mr-1" />
                      Registered
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="font-mono text-xs border-muted-foreground/30 text-muted-foreground"
                    >
                      Not Registered
                    </Badge>
                  )
                }
              />
              <StatusRow
                label="Registered At"
                value={
                  credential ? (
                    <span className="font-mono text-xs text-foreground/70 flex items-center gap-1.5">
                      <Clock size={11} className="text-muted-foreground" />
                      {formatTimestamp(credential.registeredAt)}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground/50">
                      —
                    </span>
                  )
                }
              />
              <StatusRow
                label="Last Verification"
                value={
                  verificationResult ? (
                    <Badge
                      className={cn(
                        "font-mono text-xs",
                        verificationResult.success
                          ? "bg-safe/15 text-safe border-safe/30 hover:bg-safe/20"
                          : "bg-high/15 text-high border-high/30 hover:bg-high/20",
                      )}
                    >
                      {verificationResult.success ? (
                        <CheckCircle2 size={10} className="mr-1" />
                      ) : (
                        <XCircle size={10} className="mr-1" />
                      )}
                      {verificationResult.success ? "Passed" : "Failed"}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="font-mono text-xs border-muted-foreground/30 text-muted-foreground"
                    >
                      Not Verified
                    </Badge>
                  )
                }
              />
              <StatusRow
                label="Last Verified At"
                value={
                  verificationResult ? (
                    <span className="font-mono text-xs text-foreground/70 flex items-center gap-1.5">
                      <Clock size={11} className="text-muted-foreground" />
                      {formatTimestamp(verificationResult.timestamp)}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground/50">
                      —
                    </span>
                  )
                }
              />
            </div>

            {/* Verification message */}
            <AnimatePresence>
              {verificationResult && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={cn(
                    "flex items-start gap-2.5 p-3 rounded-md border",
                    verificationResult.success
                      ? "border-safe/25 bg-safe/8"
                      : "border-high/25 bg-high/8",
                  )}
                >
                  {verificationResult.success ? (
                    <CheckCircle2
                      size={13}
                      className="text-safe mt-0.5 shrink-0"
                    />
                  ) : (
                    <XCircle size={13} className="text-high mt-0.5 shrink-0" />
                  )}
                  <p
                    className={cn(
                      "text-xs font-mono",
                      verificationResult.success
                        ? "text-safe/80"
                        : "text-high/80",
                    )}
                  >
                    {verificationResult.message}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Security info ─────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.2 }}
      >
        <Card className="border-border/40 bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 font-mono text-xs text-muted-foreground uppercase tracking-widest">
              <ShieldCheck size={14} className="text-cyber-cyan" />
              How WebAuthn Protects You
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {SECURITY_TIPS.map((tip, i) => {
                const Icon = tip.icon;
                return (
                  <motion.div
                    key={tip.title}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 + i * 0.07 }}
                    className="flex flex-col gap-2.5 p-3.5 rounded-xl border border-cyber-cyan/15 bg-cyber-cyan/5"
                  >
                    <div className="w-8 h-8 rounded-lg border border-cyber-cyan/25 bg-cyber-cyan/10 flex items-center justify-center">
                      <Icon size={15} className="text-cyber-cyan" />
                    </div>
                    <div>
                      <p className="text-xs font-mono font-semibold text-foreground leading-snug">
                        {tip.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {tip.body}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

/* ─── Sub-components ────────────────────────────────────────────────────────── */

function PageIntro() {
  return (
    <div>
      <h2 className="text-base font-mono font-semibold text-foreground">
        Biometric Authentication
      </h2>
      <p className="text-sm text-muted-foreground mt-0.5">
        Register your fingerprint or device biometrics using the WebAuthn
        standard. Your biometric data never leaves your device.
      </p>
    </div>
  );
}

function StatusRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-border/25 last:border-0">
      <span className="text-xs font-mono text-muted-foreground shrink-0">
        {label}
      </span>
      <div className="flex items-center justify-end">{value}</div>
    </div>
  );
}
