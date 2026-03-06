import { useCallback, useState } from "react";
import type { ActivityLog, CrimeReport, MobileUser } from "./types";

const STORAGE_KEYS = {
  users: "ccps_users",
  logs: "ccps_logs",
  reports: "ccps_reports",
  logCounter: "ccps_log_counter",
  reportCounter: "ccps_report_counter",
};

const FLAG_ACTION_THRESHOLD = 5;
const FLAG_TIME_WINDOW_MS = 60_000; // 60 seconds

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

function saveJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function useCCPSStore() {
  const [users, setUsers] = useState<MobileUser[]>(() =>
    loadJSON<MobileUser[]>(STORAGE_KEYS.users, []),
  );
  const [logs, setLogs] = useState<ActivityLog[]>(() =>
    loadJSON<ActivityLog[]>(STORAGE_KEYS.logs, []),
  );
  const [reports, setReports] = useState<CrimeReport[]>(() =>
    loadJSON<CrimeReport[]>(STORAGE_KEYS.reports, []),
  );
  const [logCounter, setLogCounter] = useState<number>(() =>
    loadJSON<number>(STORAGE_KEYS.logCounter, 0),
  );
  const [reportCounter, setReportCounter] = useState<number>(() =>
    loadJSON<number>(STORAGE_KEYS.reportCounter, 0),
  );

  const persistUsers = useCallback((next: MobileUser[]) => {
    setUsers(next);
    saveJSON(STORAGE_KEYS.users, next);
  }, []);

  const getUser = useCallback(
    (number: string) => users.find((u) => u.number === number) ?? null,
    [users],
  );

  const addActivityLog = useCallback(
    (
      mobileNumber: string,
      actionType: string,
      isSuspicious = false,
    ): number => {
      const id = logCounter + 1;
      setLogCounter(id);
      saveJSON(STORAGE_KEYS.logCounter, id);

      const entry: ActivityLog = {
        id,
        mobileNumber,
        actionType,
        timestamp: Date.now(),
        isSuspicious,
      };

      setLogs((prev) => {
        const next = [entry, ...prev];
        saveJSON(STORAGE_KEYS.logs, next);
        return next;
      });

      return id;
    },
    [logCounter],
  );

  const checkAndFlagUser = useCallback((number: string): boolean => {
    const now = Date.now();
    let flagged = false;

    setUsers((prev) => {
      const idx = prev.findIndex((u) => u.number === number);
      if (idx === -1) return prev;

      const user = prev[idx];
      const recentTimestamps = [...user.actionTimestamps, now].filter(
        (t) => now - t < FLAG_TIME_WINDOW_MS,
      );

      flagged =
        !user.isFlagged && recentTimestamps.length >= FLAG_ACTION_THRESHOLD;

      const updated: MobileUser = {
        ...user,
        actionTimestamps: recentTimestamps,
        isFlagged: user.isFlagged || flagged,
      };

      const next = [...prev];
      next[idx] = updated;
      saveJSON(STORAGE_KEYS.users, next);
      return next;
    });

    return flagged;
  }, []);

  const registerUser = useCallback(
    (number: string): "new" | "existing" => {
      const exists = users.find((u) => u.number === number);
      if (exists) return "existing";

      const newUser: MobileUser = {
        number,
        registrationTime: Date.now(),
        isVerified: false,
        isFlagged: false,
        actionTimestamps: [],
      };

      persistUsers([...users, newUser]);
      addActivityLog(number, "Registration initiated");
      return "new";
    },
    [users, persistUsers, addActivityLog],
  );

  const verifyUser = useCallback(
    (number: string): boolean => {
      const idx = users.findIndex((u) => u.number === number);
      if (idx === -1) return false;

      const next = [...users];
      next[idx] = { ...next[idx], isVerified: true };
      persistUsers(next);
      addActivityLog(number, "OTP Verified");
      checkAndFlagUser(number);
      return true;
    },
    [users, persistUsers, addActivityLog, checkAndFlagUser],
  );

  const logAction = useCallback(
    (number: string, action: string) => {
      addActivityLog(number, action);
      const flagged = checkAndFlagUser(number);
      if (flagged) {
        addActivityLog(
          number,
          "AUTO-FLAGGED: suspicious activity detected",
          true,
        );
      }
    },
    [addActivityLog, checkAndFlagUser],
  );

  const clearFlag = useCallback(
    (number: string) => {
      setUsers((prev) => {
        const idx = prev.findIndex((u) => u.number === number);
        if (idx === -1) return prev;
        const next = [...prev];
        next[idx] = { ...next[idx], isFlagged: false, actionTimestamps: [] };
        saveJSON(STORAGE_KEYS.users, next);
        return next;
      });
      addActivityLog(number, "Flag cleared by admin");
    },
    [addActivityLog],
  );

  const submitReport = useCallback(
    (
      reportedNumber: string,
      fraudType: string,
      description: string,
      reporterNumber: string,
    ) => {
      const id = reportCounter + 1;
      setReportCounter(id);
      saveJSON(STORAGE_KEYS.reportCounter, id);

      const report: CrimeReport = {
        id,
        reportedNumber,
        fraudType,
        description,
        reporterNumber,
        timestamp: Date.now(),
      };

      setReports((prev) => {
        const next = [report, ...prev];
        saveJSON(STORAGE_KEYS.reports, next);
        return next;
      });

      if (reporterNumber) {
        addActivityLog(reporterNumber, `Crime report submitted: ${fraudType}`);
        checkAndFlagUser(reporterNumber);
      }
    },
    [reportCounter, addActivityLog, checkAndFlagUser],
  );

  return {
    users,
    logs,
    reports,
    getUser,
    registerUser,
    verifyUser,
    logAction,
    clearFlag,
    submitReport,
  };
}
