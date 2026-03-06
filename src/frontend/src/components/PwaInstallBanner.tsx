import { usePwaInstall } from "@/hooks/usePwaInstall";
import { Download, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const DISMISSED_KEY = "cyberguard-pwa-banner-dismissed";

export function PwaInstallBanner() {
  const { canInstall, install, isInstalled } = usePwaInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      return false;
    }
  });

  // Re-read from localStorage in case it was set in another tab
  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISSED_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // localStorage unavailable — ignore
    }
  }, []);

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
    setDismissed(true);
  };

  const handleInstall = async () => {
    await install();
    handleDismiss();
  };

  const isVisible = canInstall && !isInstalled && !dismissed;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.section
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 80 }}
          transition={{ type: "spring", stiffness: 340, damping: 30 }}
          // Sits above the mobile bottom nav (z-50) but below any modals.
          // On mobile the bottom nav is 56px tall + safe-area. We match that
          // with pb-[calc(64px+env(safe-area-inset-bottom,0px))] on mobile.
          className="fixed bottom-0 inset-x-0 z-[60] px-3 pb-[calc(64px+env(safe-area-inset-bottom,0px))] md:pb-4 md:px-4 pointer-events-none"
          aria-label="Install CyberGuard AI app"
        >
          {/* Banner card */}
          <div
            className="
              pointer-events-auto
              max-w-sm mx-auto md:mx-0 md:ml-auto
              rounded-xl border border-[oklch(0.82_0.18_195_/_0.35)]
              bg-[oklch(0.1_0.02_240_/_0.97)]
              backdrop-blur-md
              shadow-[0_0_24px_oklch(0.82_0.18_195_/_0.2),0_8px_32px_oklch(0_0_0_/_0.6)]
              overflow-hidden
            "
          >
            {/* Subtle top cyan accent line */}
            <div className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[oklch(0.82_0.18_195_/_0.8)] to-transparent" />

            <div className="flex items-center gap-3 px-4 py-3">
              {/* App icon */}
              <div className="shrink-0">
                <img
                  src="/assets/generated/cyberguard-icon-192.dim_192x192.png"
                  alt="CyberGuard AI icon"
                  width={40}
                  height={40}
                  className="rounded-lg border border-[oklch(0.82_0.18_195_/_0.25)]"
                />
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-mono font-semibold text-[oklch(0.92_0.02_210)] leading-tight">
                  Install CyberGuard AI
                </p>
                <p className="text-[11px] font-mono text-[oklch(0.55_0.03_220)] mt-0.5 leading-tight">
                  Add to home screen for quick access
                </p>
              </div>

              {/* Install button */}
              <button
                type="button"
                onClick={handleInstall}
                aria-label="Install app"
                className="
                  shrink-0 flex items-center gap-1.5
                  px-3 py-1.5 rounded-md
                  bg-[oklch(0.82_0.18_195_/_0.15)]
                  border border-[oklch(0.82_0.18_195_/_0.45)]
                  text-[oklch(0.82_0.18_195)]
                  text-xs font-mono font-semibold
                  transition-all duration-150
                  hover:bg-[oklch(0.82_0.18_195_/_0.25)]
                  hover:shadow-[0_0_10px_oklch(0.82_0.18_195_/_0.35)]
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.82_0.18_195_/_0.6)]
                  active:scale-95
                "
              >
                <Download size={12} />
                Install
              </button>

              {/* Dismiss button */}
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss install banner"
                className="
                  shrink-0 flex items-center justify-center
                  w-6 h-6 rounded-md
                  text-[oklch(0.55_0.03_220)]
                  transition-all duration-150
                  hover:text-[oklch(0.92_0.02_210)]
                  hover:bg-[oklch(0.25_0.02_240_/_0.5)]
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.82_0.18_195_/_0.6)]
                  active:scale-95
                "
              >
                <X size={13} />
              </button>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
