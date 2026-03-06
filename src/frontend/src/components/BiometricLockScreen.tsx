import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ArrowRight,
  Fingerprint,
  Loader2,
  Shield,
  ShieldOff,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

/* ─── Constants ──────────────────────────────────────────────── */

const STORAGE_KEY = "cyberguard_webauthn_credential";
const SESSION_KEY = "cyberguard_session_unlocked";

/* ─── Helpers ──────────────────────────────────────────────────── */

interface CredentialRecord {
  credentialId: string;
  registeredAt: string;
}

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

function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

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

function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator?.credentials?.create === "function" &&
    typeof navigator?.credentials?.get === "function"
  );
}

/* ─── Status types ─────────────────────────────────────────────── */

type LockStatus =
  | "idle"
  | "scanning"
  | "verifying"
  | "success"
  | "error"
  | "registering";

/* ─── Component ─────────────────────────────────────────────────── */

interface BiometricLockScreenProps {
  onUnlock: () => void;
}

export function BiometricLockScreen({ onUnlock }: BiometricLockScreenProps) {
  const [credential, setCredential] = useState<CredentialRecord | null>(() =>
    loadCredential(),
  );
  const [status, setStatus] = useState<LockStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const webAuthnSupported = isWebAuthnSupported();
  const hasCredential = credential !== null;
  const isScanning =
    status === "scanning" || status === "verifying" || status === "registering";

  // Keep stable refs for auto-prompt effect
  const onUnlockRef = useRef(onUnlock);
  onUnlockRef.current = onUnlock;
  const initialCredentialRef = useRef(loadCredential());

  /* ── Register ── */
  const handleRegister = useCallback(async () => {
    setError(null);
    setStatus("registering");

    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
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
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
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

      if (!newCredential) throw new Error("Credential creation returned null.");

      const record: CredentialRecord = {
        credentialId: bufferToBase64url(newCredential.rawId),
        registeredAt: new Date().toISOString(),
      };

      saveCredential(record);
      setCredential(record);
      setStatus("success");

      // Unlock after brief success animation
      setTimeout(() => {
        sessionStorage.setItem(SESSION_KEY, "1");
        onUnlock();
      }, 900);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isCancelled =
        msg.includes("cancelled") ||
        msg.includes("NotAllowedError") ||
        (msg.toLowerCase().includes("user") &&
          msg.toLowerCase().includes("cancel"));

      setError(
        isCancelled
          ? "Registration was cancelled. Tap to try again."
          : `Registration failed: ${msg}`,
      );
      setStatus("error");
    }
  }, [onUnlock]);

  /* ── Verify ── */
  const handleVerify = useCallback(async () => {
    if (!credential) return;
    setError(null);
    setStatus("scanning");

    // Brief "scanning" state before actual prompt
    await new Promise((r) => setTimeout(r, 400));
    setStatus("verifying");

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
          { type: "public-key", id: credentialId, transports: ["internal"] },
        ],
        userVerification: "required",
        timeout: 60000,
      };

      const assertion = await navigator.credentials.get({
        publicKey: assertionOptions,
      });

      if (assertion) {
        setStatus("success");
        setTimeout(() => {
          sessionStorage.setItem(SESSION_KEY, "1");
          onUnlock();
        }, 700);
      } else {
        setError("Verification failed — no assertion returned.");
        setStatus("error");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isCancelled =
        msg.includes("NotAllowedError") ||
        (msg.toLowerCase().includes("user") &&
          msg.toLowerCase().includes("cancel"));

      setError(
        isCancelled
          ? "Verification was cancelled. Tap to try again."
          : `Verification failed: ${msg}`,
      );
      setStatus("error");
    }
  }, [credential, onUnlock]);

  /* ── Skip biometrics ── */
  const handleSkip = useCallback(() => {
    sessionStorage.setItem(SESSION_KEY, "1");
    onUnlock();
  }, [onUnlock]);

  // Auto-prompt on mount if credential exists
  useEffect(() => {
    if (initialCredentialRef.current !== null && isWebAuthnSupported()) {
      const timer = setTimeout(() => {
        void handleVerify();
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [handleVerify]);

  /* ── Status text ── */
  const statusText =
    status === "registering"
      ? "Awaiting biometric scan…"
      : status === "scanning"
        ? "Awaiting biometric scan…"
        : status === "verifying"
          ? "Verifying identity…"
          : status === "success"
            ? "Identity verified"
            : hasCredential
              ? "Fingerprint registered — tap to unlock"
              : "Register your fingerprint to secure the app";

  return (
    <motion.div
      key="lock-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-background overflow-hidden"
    >
      {/* Atmospheric background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0 bg-hex-grid opacity-20" />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, oklch(0.14 0.06 195 / 0.35) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-0 right-0 w-[300px] h-[300px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, oklch(0.14 0.04 240 / 0.2) 0%, transparent 70%)",
          }}
        />
      </div>

      {/* Scanlines overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        aria-hidden="true"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, oklch(0 0 0 / 0.03) 2px, oklch(0 0 0 / 0.03) 4px)",
          zIndex: 1,
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-6 w-full max-w-sm text-center">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="flex flex-col items-center gap-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className="w-9 h-9 rounded-md border border-cyber-cyan/40 bg-cyber-cyan/10 flex items-center justify-center animate-glow-pulse">
                <Shield size={17} className="text-cyber-cyan" />
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-safe pulse-dot" />
            </div>
            <span className="font-mono font-bold text-xl text-foreground tracking-tight">
              CyberGuard<span className="text-cyber-cyan"> AI</span>
            </span>
          </div>
          <p className="font-mono text-xs text-muted-foreground tracking-widest uppercase">
            Biometric Security Lock
          </p>
        </motion.div>

        {/* Fingerprint scanner visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            delay: 0.2,
            duration: 0.45,
            type: "spring",
            stiffness: 200,
          }}
          className="relative flex items-center justify-center"
        >
          {/* Concentric pulse rings */}
          {isScanning && (
            <>
              <motion.div
                animate={{ scale: [1, 1.5, 1.8], opacity: [0.5, 0.2, 0] }}
                transition={{
                  duration: 1.8,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeOut",
                }}
                className="absolute w-32 h-32 rounded-full border border-cyber-cyan/40"
              />
              <motion.div
                animate={{ scale: [1, 1.35, 1.6], opacity: [0.4, 0.15, 0] }}
                transition={{
                  duration: 1.8,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeOut",
                  delay: 0.3,
                }}
                className="absolute w-32 h-32 rounded-full border border-cyber-cyan/30"
              />
            </>
          )}

          {/* Success rings */}
          {status === "success" && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: [0.8, 1.3, 1.1], opacity: [0, 0.6, 0] }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="absolute w-40 h-40 rounded-full border-2 border-safe/60"
            />
          )}

          {/* Main icon container */}
          <motion.div
            animate={
              isScanning
                ? {
                    scale: [1, 1.06, 1],
                    filter: [
                      "drop-shadow(0 0 10px oklch(0.82 0.18 195 / 0.5))",
                      "drop-shadow(0 0 28px oklch(0.82 0.18 195 / 0.9))",
                      "drop-shadow(0 0 10px oklch(0.82 0.18 195 / 0.5))",
                    ],
                  }
                : status === "success"
                  ? {
                      filter:
                        "drop-shadow(0 0 20px oklch(0.72 0.19 150 / 0.8))",
                    }
                  : status === "error"
                    ? {
                        filter:
                          "drop-shadow(0 0 14px oklch(0.62 0.22 25 / 0.6))",
                      }
                    : {
                        filter:
                          "drop-shadow(0 0 8px oklch(0.82 0.18 195 / 0.35))",
                      }
            }
            transition={
              isScanning
                ? {
                    duration: 1.4,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                  }
                : { duration: 0.3 }
            }
          >
            <div
              className={cn(
                "w-28 h-28 rounded-3xl border-2 flex items-center justify-center transition-colors duration-300",
                status === "success"
                  ? "border-safe/60 bg-safe/10"
                  : status === "error"
                    ? "border-high/50 bg-high/8"
                    : "border-cyber-cyan/40 bg-cyber-cyan/8",
              )}
            >
              {status === "error" && !webAuthnSupported ? (
                <ShieldOff size={48} className="text-high" strokeWidth={1.5} />
              ) : (
                <Fingerprint
                  size={52}
                  strokeWidth={1.25}
                  className={cn(
                    "transition-colors duration-300",
                    status === "success"
                      ? "text-safe"
                      : status === "error"
                        ? "text-high"
                        : "text-cyber-cyan",
                  )}
                />
              )}
            </div>
          </motion.div>
        </motion.div>

        {/* Status message */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="space-y-2 min-h-[48px]"
        >
          <AnimatePresence mode="wait">
            <motion.p
              key={status}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "font-mono text-sm font-medium flex items-center justify-center gap-2",
                status === "success"
                  ? "text-safe"
                  : status === "error"
                    ? "text-high"
                    : isScanning
                      ? "text-cyber-cyan"
                      : "text-muted-foreground",
              )}
            >
              {isScanning && (
                <Loader2 size={13} className="animate-spin shrink-0" />
              )}
              {statusText}
            </motion.p>
          </AnimatePresence>

          {/* Error detail */}
          <AnimatePresence>
            {error && status === "error" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-start gap-2 px-3 py-2 rounded-lg border border-high/25 bg-high/6"
                role="alert"
              >
                <AlertCircle size={12} className="text-high mt-0.5 shrink-0" />
                <p className="text-xs font-mono text-high/80 text-left">
                  {error}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Action button */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="w-full space-y-3"
        >
          {!webAuthnSupported ? (
            <div className="space-y-3">
              <div className="px-4 py-3 rounded-xl border border-high/25 bg-high/6">
                <p className="text-xs font-mono text-high/80 text-center">
                  WebAuthn is not supported in this browser.
                  <br />
                  Use Chrome, Safari, Firefox, or Edge.
                </p>
              </div>
            </div>
          ) : status === "success" ? (
            <div className="flex items-center justify-center gap-2 text-safe font-mono text-sm">
              <Loader2 size={13} className="animate-spin" />
              Unlocking…
            </div>
          ) : hasCredential ? (
            <Button
              onClick={() => void handleVerify()}
              disabled={isScanning}
              className="w-full h-12 font-mono text-sm bg-cyber-cyan/12 border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/22 hover:border-cyber-cyan/65 transition-all group"
            >
              {isScanning ? (
                <>
                  <Loader2 size={15} className="animate-spin mr-2" />
                  Verifying…
                </>
              ) : (
                <>
                  <Fingerprint size={15} className="mr-2" />
                  Verify Fingerprint
                  <ArrowRight
                    size={13}
                    className="ml-auto opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                  />
                </>
              )}
            </Button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-mono text-muted-foreground px-2">
                Secure your CyberGuard AI session with fingerprint, Face ID, or
                Windows Hello.
              </p>
              <Button
                onClick={() => void handleRegister()}
                disabled={isScanning}
                className="w-full h-12 font-mono text-sm bg-cyber-cyan/12 border border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/22 hover:border-cyber-cyan/65 transition-all group"
              >
                {isScanning ? (
                  <>
                    <Loader2 size={15} className="animate-spin mr-2" />
                    Awaiting scan…
                  </>
                ) : (
                  <>
                    <Fingerprint size={15} className="mr-2" />
                    Register Fingerprint
                    <ArrowRight
                      size={13}
                      className="ml-auto opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                    />
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Skip link */}
          {status !== "success" && (
            <button
              type="button"
              onClick={handleSkip}
              className="w-full py-2 font-mono text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors"
            >
              Continue without biometrics
            </button>
          )}
        </motion.div>

        {/* Footer hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          className="font-mono text-[10px] text-muted-foreground/35 tracking-wide"
        >
          Your biometric data never leaves this device
        </motion.p>
      </div>
    </motion.div>
  );
}
