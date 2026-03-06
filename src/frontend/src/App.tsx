import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import {
  Activity,
  FileWarning,
  LayoutDashboard,
  LogOut,
  QrCode,
  Shield,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";

import { PwaInstallBanner } from "./components/PwaInstallBanner";
import { ActivityLogPage } from "./components/ccps/ActivityLogPage";
import { AdminPage } from "./components/ccps/AdminPage";
import { LoginScreen } from "./components/ccps/LoginScreen";
import { NumbersPage } from "./components/ccps/NumbersPage";
import { OverviewPage } from "./components/ccps/OverviewPage";
import { QRCodePage } from "./components/ccps/QRCodePage";
import { ReportCrimePage } from "./components/ccps/ReportCrimePage";
import { useCCPSStore } from "./components/ccps/useCCPSStore";
import { useMetaTags } from "./hooks/useMetaTags";

import type { Tab } from "./components/ccps/types";

interface NavItem {
  id: Tab;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Home",
    icon: LayoutDashboard,
  },
  { id: "qrcode", label: "My QR Code", shortLabel: "QR", icon: QrCode },
  {
    id: "activity",
    label: "Activity Log",
    shortLabel: "Activity",
    icon: Activity,
  },
  { id: "numbers", label: "Numbers", shortLabel: "Numbers", icon: Users },
  {
    id: "report",
    label: "Report Crime",
    shortLabel: "Report",
    icon: FileWarning,
  },
  { id: "admin", label: "Admin", shortLabel: "Admin", icon: ShieldAlert },
];

const SESSION_KEY = "ccps_session_user";

export default function App() {
  const [currentUser, setCurrentUser] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const store = useCCPSStore();

  useMetaTags({
    title: "Cyber Crime Prevention System — CCPS",
    description:
      "Monitor and prevent cyber crimes related to mobile number misuse. Real-time activity logging, phishing detection, and crime reporting.",
  });

  const handleLogin = useCallback(
    (number: string) => {
      try {
        sessionStorage.setItem(SESSION_KEY, number);
      } catch {
        // ignore
      }
      setCurrentUser(number);
      store.logAction(number, "User logged in");
    },
    [store],
  );

  const handleLogout = useCallback(() => {
    if (currentUser) {
      store.logAction(currentUser, "User logged out");
    }
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setCurrentUser(null);
  }, [currentUser, store]);

  const handleLogAction = useCallback(
    (number: string, action: string) => {
      store.logAction(number, action);
    },
    [store],
  );

  // Not logged in — show login screen
  if (!currentUser) {
    return (
      <>
        <LoginScreen
          onLogin={handleLogin}
          getUser={store.getUser}
          registerUser={store.registerUser}
          verifyUser={store.verifyUser}
          users={store.users}
        />
        <Toaster richColors position="bottom-right" />
        <PwaInstallBanner />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Header ──────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center h-14 gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative">
                <div className="w-8 h-8 rounded-md border border-cyber-cyan/40 bg-cyber-cyan/8 flex items-center justify-center animate-glow-pulse">
                  <img
                    src="/assets/generated/ccps-icon-192.dim_192x192.png"
                    alt="CCPS"
                    className="w-5 h-5 object-contain rounded"
                  />
                </div>
                <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-safe pulse-dot" />
              </div>
              <span className="font-mono font-bold text-sm sm:text-base text-foreground tracking-tight">
                CCPS
                <span className="text-cyber-cyan hidden sm:inline">
                  {" "}
                  — Cyber Crime Prevention
                </span>
              </span>
            </div>

            {/* Desktop nav */}
            <nav
              className="hidden lg:flex items-center gap-0.5 flex-1 justify-center"
              aria-label="Main navigation"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    data-ocid={`nav.${item.id}_link`}
                    type="button"
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-mono transition-all duration-150",
                      isActive
                        ? "text-cyber-cyan bg-cyber-cyan/8"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/30",
                    )}
                  >
                    <Icon size={13} />
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-underline"
                        className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-cyber-cyan"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 35,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* User + logout */}
            <div className="flex items-center gap-2 ml-auto shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                <Shield size={11} className="text-cyber-cyan/60" />
                <span className="max-w-[100px] truncate">{currentUser}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-150"
                aria-label="Logout"
              >
                <LogOut size={13} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Content ────────────────────────────────────── */}
      <main className="flex-1 pb-20 lg:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === "overview" && (
                <OverviewPage
                  currentUser={currentUser}
                  users={store.users}
                  logs={store.logs}
                  reports={store.reports}
                />
              )}
              {activeTab === "qrcode" && (
                <QRCodePage
                  currentUser={currentUser}
                  onLogAction={handleLogAction}
                />
              )}
              {activeTab === "activity" && (
                <ActivityLogPage logs={store.logs} />
              )}
              {activeTab === "numbers" && <NumbersPage users={store.users} />}
              {activeTab === "report" && (
                <ReportCrimePage
                  currentUser={currentUser}
                  reports={store.reports}
                  onSubmitReport={store.submitReport}
                />
              )}
              {activeTab === "admin" && (
                <AdminPage
                  users={store.users}
                  logs={store.logs}
                  reports={store.reports}
                  onClearFlag={store.clearFlag}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* ── Footer (desktop) ────────────────────────────────── */}
      <footer className="hidden lg:block border-t border-border/20 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Shield size={11} className="text-cyber-cyan/50" />
              <span>CCPS — Cyber Crime Prevention System</span>
            </div>
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(
                typeof window !== "undefined" ? window.location.hostname : "",
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              © {new Date().getFullYear()}. Built with ♥ using caffeine.ai
            </a>
          </div>
        </div>
      </footer>

      {/* ── Mobile bottom nav ──────────────────────────────── */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border/40 bg-background/95 backdrop-blur-md mobile-safe-bottom"
        aria-label="Bottom navigation"
      >
        <div className="flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                data-ocid={`nav.${item.id}_link`}
                type="button"
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 text-[9px] font-mono transition-all min-h-[52px]",
                  isActive
                    ? "text-cyber-cyan"
                    : "text-muted-foreground hover:text-foreground/70",
                )}
              >
                <div
                  className={cn(
                    "relative flex items-center justify-center w-7 h-7 rounded-xl transition-all duration-200",
                    isActive ? "bg-cyber-cyan/15" : "",
                  )}
                >
                  <Icon size={15} />
                  {isActive && (
                    <motion.div
                      layoutId="bottom-nav-pill"
                      className="absolute inset-0 rounded-xl bg-cyber-cyan/10"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 35,
                      }}
                    />
                  )}
                </div>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <Toaster richColors position="bottom-right" />
      <PwaInstallBanner />
    </div>
  );
}
