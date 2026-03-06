import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  Shield,
  Smartphone,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQRScanner } from "../../qr-code/useQRScanner";
import type { MobileUser } from "./types";

interface LoginScreenProps {
  onLogin: (number: string) => void;
  getUser: (number: string) => MobileUser | null;
  registerUser: (number: string) => "new" | "existing";
  verifyUser: (number: string) => boolean;
  users: MobileUser[];
}

type LoginTab = "otp" | "qr";
type OtpStep = "enter-number" | "enter-otp";

function generateOTP(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateQRToken(number: string): string {
  return `ccps-auth:${number}:${Date.now()}`;
}

export function LoginScreen({
  onLogin,
  getUser,
  registerUser,
  verifyUser,
  users,
}: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<LoginTab>("otp");
  const [mobileNumber, setMobileNumber] = useState("");
  const [otpStep, setOtpStep] = useState<OtpStep>("enter-number");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isExistingUser, setIsExistingUser] = useState(false);

  // QR scanner state
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const qrScanner = useQRScanner({ facingMode: "environment" });
  const [qrScanSuccess, setQrScanSuccess] = useState("");

  // Handle QR scan result
  useEffect(() => {
    if (qrScanner.qrResults.length > 0) {
      const latest = qrScanner.qrResults[0];
      const data = latest.data;
      if (data.startsWith("ccps-auth:")) {
        const parts = data.split(":");
        const scannedNumber = parts[1];
        const user = getUser(scannedNumber);
        if (user?.isVerified) {
          qrScanner.stopScanning();
          setQrScanSuccess(scannedNumber);
          setTimeout(() => onLogin(scannedNumber), 1200);
        }
      }
    }
  }, [qrScanner.qrResults, getUser, onLogin, qrScanner]);

  // Stop camera when switching away from qr tab
  useEffect(() => {
    if (activeTab !== "qr" && qrScanner.isActive) {
      qrScanner.stopScanning();
    }
  }, [activeTab, qrScanner]);

  const handleSendOtp = useCallback(async () => {
    const num = mobileNumber.trim();
    if (!/^\+?[\d\s\-()]{7,15}$/.test(num)) {
      setError("Enter a valid mobile number");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 800));

    const result = registerUser(num);
    setIsExistingUser(result === "existing");
    const otp = generateOTP();
    setGeneratedOtp(otp);
    setOtpStep("enter-otp");
    setIsLoading(false);
  }, [mobileNumber, registerUser]);

  const handleVerifyOtp = useCallback(async () => {
    if (enteredOtp.trim() !== generatedOtp) {
      setError("Invalid OTP. Please try again.");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 600));

    verifyUser(mobileNumber.trim());
    setSuccess("Identity verified!");
    setIsLoading(false);
    setTimeout(() => onLogin(mobileNumber.trim()), 900);
  }, [enteredOtp, generatedOtp, mobileNumber, verifyUser, onLogin]);

  const handleStartQrScan = useCallback(async () => {
    await qrScanner.startScanning();
  }, [qrScanner]);

  const totalRegistered = users.length;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background grid animation */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-hex-grid opacity-30" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, oklch(0.18 0.06 195 / 0.4) 0%, transparent 60%), radial-gradient(ellipse at 100% 100%, oklch(0.14 0.04 240 / 0.3) 0%, transparent 50%)",
          }}
        />
        {/* Scanning line animation */}
        <motion.div
          className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyber-cyan/30 to-transparent"
          animate={{ top: ["0%", "100%"] }}
          transition={{
            duration: 4,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
        />
      </div>

      {/* Header */}
      <motion.div
        className="relative z-10 text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Logo */}
        <div className="flex items-center justify-center mb-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl border-2 border-cyber-cyan/40 bg-cyber-cyan/5 flex items-center justify-center animate-glow-pulse">
              <Shield size={32} className="text-cyber-cyan" />
            </div>
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-safe pulse-dot" />
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-mono font-bold text-foreground tracking-tight">
          Cyber Crime <span className="text-gradient-cyan">Prevention</span>
        </h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">
          Secure Mobile Authentication System
        </p>
        {totalRegistered > 0 && (
          <Badge
            variant="outline"
            className="mt-2 font-mono text-xs border-cyber-cyan/30 text-cyber-cyan/80"
          >
            {totalRegistered} registered users
          </Badge>
        )}
      </motion.div>

      {/* Login card */}
      <motion.div
        className="relative z-10 w-full max-w-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        <div className="rounded-2xl border border-cyber-cyan/20 bg-card/80 backdrop-blur-md shadow-[0_0_40px_oklch(0.82_0.18_195_/_0.1)] overflow-hidden">
          {/* Top accent line */}
          <div className="h-[2px] bg-gradient-to-r from-transparent via-cyber-cyan to-transparent" />

          <div className="p-6">
            {/* Tab switcher */}
            <div className="flex gap-1 p-1 rounded-lg bg-muted/40 mb-6">
              <button
                data-ocid="login.otp_tab"
                type="button"
                onClick={() => {
                  setActiveTab("otp");
                  setError("");
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-mono transition-all duration-200",
                  activeTab === "otp"
                    ? "bg-card text-cyber-cyan shadow-sm border border-cyber-cyan/20"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Smartphone size={14} />
                Mobile OTP
              </button>
              <button
                data-ocid="login.qr_tab"
                type="button"
                onClick={() => {
                  setActiveTab("qr");
                  setError("");
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-mono transition-all duration-200",
                  activeTab === "qr"
                    ? "bg-card text-cyber-cyan shadow-sm border border-cyber-cyan/20"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <QrCode size={14} />
                QR Login
              </button>
            </div>

            <AnimatePresence mode="wait">
              {/* ── OTP Tab ── */}
              {activeTab === "otp" && (
                <motion.div
                  key="otp"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  {otpStep === "enter-number" ? (
                    <>
                      <div className="space-y-2">
                        <Label className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
                          Mobile Number
                        </Label>
                        <Input
                          data-ocid="login.mobile_input"
                          type="tel"
                          placeholder="+91 98765 43210"
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleSendOtp()
                          }
                          className="font-mono bg-muted/30 border-border/50 focus:border-cyber-cyan/50 focus:ring-cyber-cyan/20"
                        />
                      </div>

                      {error && (
                        <div
                          data-ocid="login.error_state"
                          className="flex items-center gap-2 text-xs font-mono text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                        >
                          <AlertTriangle size={12} />
                          {error}
                        </div>
                      )}

                      <Button
                        data-ocid="login.send_otp_button"
                        onClick={handleSendOtp}
                        disabled={isLoading || !mobileNumber.trim()}
                        className="w-full font-mono bg-cyber-cyan/90 hover:bg-cyber-cyan text-background font-semibold"
                      >
                        {isLoading ? (
                          <Loader2 size={15} className="animate-spin mr-2" />
                        ) : (
                          <Smartphone size={15} className="mr-2" />
                        )}
                        Send OTP
                      </Button>
                    </>
                  ) : (
                    <>
                      {/* Welcome back / new user */}
                      <div
                        className={cn(
                          "rounded-lg px-3 py-2 text-xs font-mono flex items-center gap-2",
                          isExistingUser
                            ? "bg-safe/10 text-safe border border-safe/20"
                            : "bg-cyber-cyan/10 text-cyber-cyan border border-cyber-cyan/20",
                        )}
                      >
                        <CheckCircle2 size={12} />
                        {isExistingUser
                          ? `Welcome back! (${mobileNumber})`
                          : `New registration: ${mobileNumber}`}
                      </div>

                      {/* OTP display box */}
                      <div className="rounded-xl border-2 border-cyber-cyan/40 bg-cyber-cyan/5 p-4 text-center">
                        <p className="text-xs font-mono text-muted-foreground mb-2 uppercase tracking-wider">
                          Your OTP Code
                        </p>
                        <p className="text-3xl font-mono font-bold text-cyber-cyan tracking-[0.3em]">
                          {generatedOtp}
                        </p>
                        <p className="text-[10px] font-mono text-muted-foreground mt-1">
                          Simulated — in production this would be sent via SMS
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
                          Enter OTP
                        </Label>
                        <Input
                          data-ocid="login.otp_input"
                          type="text"
                          inputMode="numeric"
                          placeholder="Enter 6-digit OTP"
                          maxLength={6}
                          value={enteredOtp}
                          onChange={(e) =>
                            setEnteredOtp(e.target.value.replace(/\D/g, ""))
                          }
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleVerifyOtp()
                          }
                          className="font-mono text-center text-lg tracking-[0.3em] bg-muted/30 border-border/50 focus:border-cyber-cyan/50"
                        />
                      </div>

                      {error && (
                        <div
                          data-ocid="login.error_state"
                          className="flex items-center gap-2 text-xs font-mono text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                        >
                          <AlertTriangle size={12} />
                          {error}
                        </div>
                      )}

                      {success && (
                        <div
                          data-ocid="login.success_state"
                          className="flex items-center gap-2 text-xs font-mono text-safe bg-safe/10 rounded-lg px-3 py-2"
                        >
                          <CheckCircle2 size={12} />
                          {success}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setOtpStep("enter-number");
                            setEnteredOtp("");
                            setError("");
                          }}
                          className="font-mono text-sm border-border/50"
                        >
                          Back
                        </Button>
                        <Button
                          data-ocid="login.verify_button"
                          onClick={handleVerifyOtp}
                          disabled={isLoading || enteredOtp.length !== 6}
                          className="flex-1 font-mono bg-safe/90 hover:bg-safe text-safe-foreground font-semibold"
                        >
                          {isLoading ? (
                            <Loader2 size={15} className="animate-spin mr-2" />
                          ) : (
                            <CheckCircle2 size={15} className="mr-2" />
                          )}
                          Verify
                        </Button>
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {/* ── QR Tab ── */}
              {activeTab === "qr" && (
                <motion.div
                  key="qr"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  <p className="text-xs font-mono text-muted-foreground text-center">
                    Scan your registered QR code to login
                  </p>

                  {qrScanSuccess ? (
                    <div className="flex flex-col items-center gap-3 py-6">
                      <div className="w-16 h-16 rounded-full bg-safe/20 flex items-center justify-center border-2 border-safe/40">
                        <CheckCircle2 size={32} className="text-safe" />
                      </div>
                      <p className="font-mono text-sm text-safe">
                        Login successful!
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {qrScanSuccess}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Camera viewfinder */}
                      <div
                        ref={qrContainerRef}
                        className="relative w-full aspect-square rounded-xl overflow-hidden border border-cyber-cyan/20 bg-black/60"
                      >
                        <video
                          ref={qrScanner.videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                        <canvas ref={qrScanner.canvasRef} className="hidden" />

                        {/* Scanning overlay */}
                        {qrScanner.isActive && (
                          <div className="absolute inset-0 pointer-events-none">
                            {/* Corner markers */}
                            <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-cyber-cyan" />
                            <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-cyber-cyan" />
                            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-cyber-cyan" />
                            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-cyber-cyan" />
                            {/* Scanning line */}
                            <motion.div
                              className="absolute left-4 right-4 h-px bg-cyber-cyan/70 shadow-[0_0_8px_oklch(0.82_0.18_195_/_0.8)]"
                              animate={{ top: ["10%", "90%", "10%"] }}
                              transition={{
                                duration: 2,
                                repeat: Number.POSITIVE_INFINITY,
                                ease: "easeInOut",
                              }}
                            />
                          </div>
                        )}

                        {/* Not active placeholder */}
                        {!qrScanner.isActive && !qrScanner.isLoading && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                            <ScanLine
                              size={40}
                              className="text-cyber-cyan/40"
                            />
                            <p className="text-xs font-mono text-muted-foreground text-center px-4">
                              Tap &quot;Start Scanner&quot; to activate camera
                            </p>
                          </div>
                        )}

                        {/* Loading */}
                        {qrScanner.isLoading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                            <Loader2
                              size={28}
                              className="animate-spin text-cyber-cyan"
                            />
                          </div>
                        )}

                        {/* Error */}
                        {qrScanner.error && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 p-4">
                            <AlertTriangle
                              size={24}
                              className="text-destructive"
                            />
                            <p className="text-xs font-mono text-destructive text-center">
                              {qrScanner.error.message}
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={qrScanner.retry}
                              className="font-mono text-xs"
                            >
                              <RefreshCw size={12} className="mr-1" />
                              Retry
                            </Button>
                          </div>
                        )}
                      </div>

                      {!qrScanner.isActive ? (
                        <Button
                          onClick={handleStartQrScan}
                          disabled={qrScanner.isLoading}
                          className="w-full font-mono bg-cyber-cyan/90 hover:bg-cyber-cyan text-background font-semibold"
                        >
                          {qrScanner.isLoading ? (
                            <Loader2 size={15} className="animate-spin mr-2" />
                          ) : (
                            <QrCode size={15} className="mr-2" />
                          )}
                          Start Scanner
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={() => qrScanner.stopScanning()}
                          className="w-full font-mono border-border/50"
                        >
                          Stop Scanner
                        </Button>
                      )}
                    </>
                  )}

                  <p className="text-[10px] font-mono text-muted-foreground text-center">
                    Generate your QR code from the &quot;My QR Code&quot; tab
                    after login
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Footer */}
      <motion.p
        className="relative z-10 mt-6 text-xs font-mono text-muted-foreground/50 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        © {new Date().getFullYear()} CCPS — Secured by{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(
            typeof window !== "undefined" ? window.location.hostname : "",
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-cyber-cyan/60 transition-colors"
        >
          caffeine.ai
        </a>
      </motion.p>
    </div>
  );
}

export { generateQRToken };
