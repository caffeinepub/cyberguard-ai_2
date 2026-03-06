# Cyber Crime Prevention System

## Current State
New standalone project. No existing code.

## Requested Changes (Diff)

### Add
- Mobile number registration with simulated OTP verification (OTP displayed on screen)
- Real-time activity logging: date, time (HH:MM:SS), short day name (Mon/Tue/Wed/Thu/Fri/Sat/Sun)
- Auto-flagging: if a mobile number performs 5+ actions within 60 seconds, flag as suspicious
- QR code authentication: generate a session QR code users can scan to log in
- Cyber crime reporting: users report a phone number with fraud type and description
- Admin dashboard: view all activity logs, registered numbers, flagged numbers, submitted reports
- PWA support and mobile-first layout

### Modify
- N/A (new project)

### Remove
- N/A (new project)

## Implementation Plan

### Backend (Motoko)
1. `MobileUser` record: mobile number, registration timestamp, OTP (temp), verified flag, action count, last action timestamps (for flagging), flagged flag
2. `ActivityLog` record: id, mobile number, action type, timestamp (ISO string with day abbreviation), flagged
3. `CrimeReport` record: id, reported number, fraud type, description, reporter number, timestamp
4. Functions:
   - `registerMobile(number)` -- creates user record, generates 6-digit OTP, logs activity
   - `verifyOTP(number, otp)` -- verifies code, marks verified, logs activity
   - `generateQRToken(number)` -- generates session token for QR login
   - `verifyQRToken(token)` -- validates QR session token
   - `logActivity(number, actionType)` -- records activity, checks flagging threshold
   - `submitReport(reportedNumber, fraudType, description, reporterNumber)` -- stores report
   - `getActivityLogs()` -- returns all logs sorted by time desc
   - `getRegisteredNumbers()` -- returns all mobile users
   - `getFlaggedNumbers()` -- returns flagged users
   - `getReports()` -- returns all crime reports
   - `getDashboardStats()` -- returns counts: total registered, total flagged, total reports, total activities

### Frontend
1. **Landing / Login Screen** -- mobile number entry form + OTP step + QR code tab
2. **Home / Dashboard** (post-login) -- summary stats cards, recent activity feed
3. **Activity Log tab** -- full table with timestamp, number, action, flag indicator
4. **Registered Numbers tab** -- list of all numbers with status (verified/flagged)
5. **Reports tab** -- submit crime report form + list of submitted reports
6. **Admin Dashboard tab** -- flagged numbers list, all reports, full activity log
7. Mobile-first bottom nav, PWA manifest + service worker
8. Real-time timestamp formatting: "Mon, 06 Mar 2026 14:32:05"
