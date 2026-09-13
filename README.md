<div align="center">

![AgendaX Hero Banner](assets/agendax-banner.jpg)

# ⚡ AgendaX — Ultimate Life & Productivity Command Center

### **Next-Gen Liquid Glass Productivity, Expense & Security Manager**

[![Download Android APK](https://img.shields.io/badge/📲_Download_Android_APK-v1.03_Release-34D399?style=for-the-badge&logo=android&logoColor=white)](https://github.com/AlbertWaikhom/agendaX/raw/main/agendaX-v1.03.apk)
[![Latest Release](https://img.shields.io/github/v/release/AlbertWaikhom/agendaX?style=for-the-badge&color=818CF8&label=Latest%20Version)](https://github.com/AlbertWaikhom/agendaX/releases/latest)
[![React Native](https://img.shields.io/badge/React%20Native-0.86.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-v57.0-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

[📲 Download APK](#-download--install-apk) • [✨ Key Features](#-key-features) • [📸 Visual Showcase](#-visual-showcase) • [🌟 Daily Life Benefits](#-how-agendax-helps-in-your-daily-life) • [📱 User Guide](#-step-by-step-user-guide) • [🛡️ Security Vault](#-military-grade-security--privacy-vault) • [🛠️ Architecture](#-tech-stack--architecture) • [📦 Build APK](#-how-to-build-standalone-offline-apk) • [👨‍💻 Developer](#-developer--contact)

</div>

---

## 📱 Visual Showcase

<div align="center">

![AgendaX App Interface Showcase](assets/agendax-features-showcase.jpg)

*From Left to Right: (1) Smart Calendar Strip & Event Timelines, (2) Eisenhower Task Matrix & Habit Progress, (3) Native Indian Rupee (₹) Expense Analytics & Biometric Vault.*

</div>

---

## 📖 About AgendaX

**AgendaX** is an all-in-one personal management and lifestyle command center crafted to transform how you plan, organize, and execute your day. Built with **Liquid Glass aesthetics**, dynamic lighting refractions, fluid 60fps spring animations, and tactile haptic feedback, AgendaX combines calendar scheduling, prioritized task tracking, expense budget analytics in Indian Rupees (**₹**), note-taking suite, digital bookmark vaults, and military-grade biometric privacy into a single, cohesive experience.

Designed from the ground up as a **100% offline-first application**, AgendaX keeps all your schedules, financial figures, notes, and personal tasks entirely local on your device via SQLite and AsyncStorage—zero telemetry, zero tracking, and zero dependence on cloud servers.

---

## 📥 Download & Install APK

Get the standalone **AgendaX Android Release APK (v1.03)** and install it directly on your Android phone **100% offline (no PC or Metro dev server required)**:

<div align="center">

### 🚀 [📲 Click Here to Download AgendaX v1.03 APK (Direct)](https://github.com/AlbertWaikhom/agendaX/raw/main/agendaX-v1.03.apk)
*(Standalone Signed Release: `agendaX-v1.03.apk` ~ 90 MB)*

Or alternate mirror: **[Download agendaX-v1.apk (Latest)](https://github.com/AlbertWaikhom/agendaX/raw/main/agendaX-v1.apk)** | **[GitHub Releases Hub](https://github.com/AlbertWaikhom/agendaX/releases)**

</div>

### 🛠️ Quick Installation Guide:
1. **Download**: Tap the download link above directly on your Android phone.
2. **Install**: Open `agendaX-v1.03.apk` in your device's notification tray or Downloads folder.
3. **Allow Permission**: If prompted with *"Install unknown apps"*, tap **Settings** → toggle **Allow from this source**.
4. **Launch**: Open **AgendaX** and experience next-gen liquid productivity!

> **System Compatibility**: Android 8.0 (Oreo) to Android 15+ (API levels 24 to 36).

---

## 🌟 What's New in Version 1.03 (Scenic & Vault Resilience Update)

### 1. 🌄 Dynamic Time-of-Day Scenic Dashboard Header
- **Context-Aware Visual Atmosphere**: Real-time landscape illustrations automatically morph across **Morning** (sunrise & misty mountains), **Afternoon** (vibrant skies & daylight peaks), **Evening** (warm sunset reflection over lake), and **Night** (tranquil moonlit lake under starry skies).
- **Curated Motivational Quotes**: Dynamic greetings ("Good Morning", "Good Afternoon", "Good Evening", "Good Night") paired with ambient quotes tailored to the hour.
- **Interactive Weather Pill**: Live weather badge showing real-time temperature, condition icon, and interactive weather status cycling on tap.

### 2. ⚡ ReactBits Micro-Interactions & Spring Physics
- **Haptic Tactile Stat Cards**: 4 pastel stat cards (*Tasks*, *Events*, *Monthly Spend* with mini bar chart, *Alarms*) powered by spring physics scale-down micro-animations on touch.
- **GSAP-Inspired Staggered Entrances**: Smooth sequenced element introductions on tab focus and deceleration physics scroll.

### 3. 🎯 Bullseye Daily Focus & Productivity Card
- Dynamic daily target completion counter with animated progress bar and milestone motivations (*"Over halfway there"*, *"Great Progress!"*).

### 4. 🔍 Instant In-Memory Quick Search Modal
- Search tasks, calendar events, and notes in real-time directly from the header search button without leaving the dashboard.

### 5. 🛡️ SQLite Backup Vault Auto-Recovery (Critical Fix)
- **Self-Healing Connection Health Check**: Implemented an active connection probe (`SELECT 1;`) inside `Database.getDatabaseAsync()` that detects stale/released JNI native handles and automatically re-opens the SQLite database. Resolves the `NativeDatabase.prepareAsync` NullPointerException.
- **Resilient Attachment Storage**: Wrapped `AttachmentRepository` operations in safe fallbacks to protect offline backup exports.
- **Accurate Status Feedback**: Redesigned modal feedback to clearly distinguish verified backup shares from errors.

---

## ✨ Key Features in Version 1.02

### 1. 🎯 In-App Guided Product Tour & Spotlight Onboarding *(NEW in v1.02)*
- **Interactive Component Illumination**: Highlights actual native UI elements across the Dashboard (Command Center, Daily Focus Progress, Bento Grid, Floating Action Button (+), and Tab Bar).
- **Specular Ambient Mask & Halo**: Darkened backdrop mask (`rgba(3, 7, 18, 0.82)`) with a glowing electric cyan pulsing ring and circular spotlight for the FAB.
- **Floating Liquid Glass Tooltip Card**: Displays step progression (`STEP X OF 5`), pro tips, liquid dot indicators, and Back/Next/Skip/Get Started buttons.
- **Settings Replay Anytime**: Added **"App Tour & Guided Tutorial"** in Settings (`More` tab) to replay the tour anytime.

### 2. 📝 Dedicated Notepad Suite with SQLite Persistence *(NEW in v1.02)*
- **Offline Notes Suite**: Full-fledged note-taking tab with SQLite persistence, search, and category filtering (*Work*, *Personal*, *Ideas*, *Study*, *Finance*).
- **Pinned Notes & Color Tags**: Pin critical notes to the top and customize note card accent colors.
- **Biometric Protection**: Lock sensitive notes behind biometric authentication or custom PIN.
- **Backup & Restore**: Full JSON & ZIP SQLite export/import support.

### 3. 📊 High-Fidelity Expense Analytics & Bar Graph (₹ INR) *(NEW in v1.02)*
- **Interactive Bar Charts**: Visual category breakdown with comparative spend bars and monthly spending limits.
- **Indian Rupee (₹) Native**: Tailored for UPI, Card, Cash, and Digital Wallet transactions.
- **Spending Distribution**: Dynamic donut chart showing percentage allocation across Food, Housing, Utilities, and Shopping.

### 4. 🔔 Audible Alarm & High-Priority Notification Engine *(NEW in v1.02)*
- **Offline Audio Playback**: High-fidelity sound engine with 5 distinct tones (*Classic Bell*, *Gentle Chime*, *Digital Beep*, *Radar Pulse*, *Cosmic Glow*).
- **Control Panel Testing**: Preview ringtones and test high-priority heads-up notifications directly in Settings.
- **Quick Actions**: Notifications include instant `[Mark Completed]` and `[Snooze 10m]` buttons.

### 5. ⚡ Priorities & Task Management
- **Eisenhower Priority Matrix**: Classify tasks by *High*, *Medium*, or *Low* priority with visual color badges.
- **Instant Optimistic Updates**: Checkboxes update with 0ms latency and haptic pulses while persisting asynchronously.
- **Due Date Reminders**: Custom reminder dates and times with audible alerts.

### 6. 📅 Events & Calendar Schedule Manager
- **Calendar Strip Navigation**: Quick-hop between dates with real-time event status indicators.
- **Time Block Scheduling**: Meetings, routines, and deadlines with start/end time selectors.
- **Recurring Schedules**: Daily, weekly, or custom repeat intervals.

### 7. 🔗 Important URLs & Digital Bookmark Vault
- **Media Previews & Fullscreen Zoom**: Save web links with image attachments and open in fullscreen zoom preview.
- **Quick Launch**: Launch saved URLs in the system browser with one tap.
- **Context & Credential Notes**: Securely store login usernames or contextual instructions with each link.

### 8. 🛡️ Military-Grade Security & Page-Wise App Lock
- **Multi-Mode Authentication**: Biometrics (Fingerprint / Face ID), custom 4-6 digit master PIN, and hybrid authentication.
- **Page-Level Protection**: Lock the entire application or protect specific sensitive modules (*Expenses*, *Notes*, *Secure URLs*).
- **Anti-Tamper Keypad**: Translucent liquid glass keypad with ambient light refraction, error shake physics, and haptic feedback.

### 9. 🎨 Liquid Glass Design System
- **Glassmorphism**: Translucent cards, specular highlight rims, and glowing refraction orbs.
- **Curated Themes**: *Cyber Dark*, *Midnight Blue*, *Amber Gold*, and *Cyber Neon*.

---

## 🌟 How AgendaX Helps in Your Daily Life

| Everyday Challenge | How AgendaX Solves It |
| :--- | :--- |
| **Scattered schedules across multiple apps** | Consolidates calendar events, daily routines, and timed deadlines in one central screen. |
| **Financial blind spots at month-end** | Tracks daily UPI and card expenditures in ₹ with instant category breakdown bar graphs. |
| **Lost portals, notes & bookmarks** | Built-in link vault and dedicated Notepad tab with quick-launch buttons and tags. |
| **Privacy concerns on shared devices** | Locks sensitive financial, task, and note data behind biometric fingerprint, Face ID, or PIN. |
| **Cluttered, distracting productivity apps** | Inspiring Liquid Glass interface with haptic feedback that makes planning a pleasure. |
| **Unreliable internet connections** | 100% offline functionality with persistent SQLite local storage—always accessible. |

---

## 📱 Step-by-Step User Guide

### 🚀 1. Getting Started & Guided Tour
1. Launch **AgendaX** on your phone.
2. Experience the **5-step guided spotlight tour** highlighting your Command Center, Today's Focus, Bento Grid, Floating Action Button, and Tab Bar.
3. Replay the tour anytime from **More → App Tour & Guided Tutorial**.

### 📅 2. Creating Events
1. Tap the **`+` (Floating Action Button)** or navigate to the **Events** tab.
2. Enter the **Event Name**, **Date**, **Start/End Time**, and pick a **Theme Color**.
3. Toggle **Set Reminder** for an advance notification alert and tap **Create Event**.

### ✅ 3. Managing Tasks
1. Switch to the **Tasks** tab.
2. Tap **`+ Add Task`**, enter the title, set priority (**High / Medium / Low**), and assign a category.
3. Tap the checkbox to mark tasks completed with instant haptic feedback!

### 💵 4. Logging Expenses
1. Switch to the **Expenses** tab (authenticate with PIN/Biometrics if locked).
2. Tap **`+ Add Expense`**, enter amount in **₹ (INR)**, category, and payment method (*UPI*, *Card*, *Cash*).
3. Review your **Total Spent** card and visual monthly bar graph breakdown.

### 📝 5. Writing & Pinning Notes
1. Switch to the **Notes** tab.
2. Tap **`+ Add Note`**, select a category and accent color, type your content, and toggle **Pin to top**.
3. Filter notes by category or search through titles and body text in real time.

### 🔒 6. Securing with Vault Lock
1. Navigate to **More ➔ Security & App Lock**.
2. Toggle **App Lock** or configure **Page-Specific Locks** (e.g. lock only *Expenses*, *Notes*, and *URLs*).
3. Select your preferred lock method: **Biometrics** or **Custom PIN**.

---

## 🛠️ Tech Stack & Architecture

```text
┌────────────────────────────────────────────────────────┐
│                   AgendaX Client App                   │
├────────────────────────────────────────────────────────┤
│  UI Layer: React Native 0.86 + Expo SDK 57 (TypeScript)│
│  Design: Liquid Glass Translucent StyleSheets          │
│  Navigation: React Navigation Native Stack & Tab Bar   │
├────────────────────────────────────────────────────────┤
│                  Core Service Engines                  │
├──────────────────┬──────────────────┬──────────────────┤
│ Event & Task Svc │  Expense Svc (₹) │ Note & Tour Svc  │
├──────────────────┴──────────────────┴──────────────────┤
│                  Device Hardware APIs                  │
├──────────────────┬──────────────────┬──────────────────┤
│ expo-local-auth  │   expo-haptics   │ expo-audio / db  │
├──────────────────┴──────────────────┴──────────────────┤
│           Offline Persistence (SQLite + Storage)       │
└────────────────────────────────────────────────────────┘
```

- **Framework**: [React Native 0.86](https://reactnative.dev/) with [Expo SDK 57](https://expo.dev/)
- **Language**: TypeScript 6.0 (Strict mode)
- **Navigation**: React Navigation (Native Stack + Custom Liquid Tab Bar)
- **Local Database**: SQLite (`expo-sqlite`) & AsyncStorage (100% Offline-First)
- **Audio & Haptics**: `expo-audio` & `expo-haptics`
- **Biometrics & Security**: `expo-local-authentication`
- **Iconography**: Expo Vector Icons (`Ionicons`)

---

## 📦 How to Build Standalone Offline APK

You can build a standalone **Release APK** that runs 100% offline on any Android phone without needing a computer or Metro server:

### 1-Click Build (Windows)
Double-click `build-apk.bat` in the project root, or run in PowerShell:
```powershell
.\build-apk.bat
```

### Manual Build Command
Ensure JDK 17+ and Android SDK are configured in your environment:
```powershell
# 1. Embed JavaScript bundle & offline assets
npx expo export:embed --entry-file index.ts --platform android --dev false --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res

# 2. Compile Standalone Release APK (with R8 obfuscation & firewall enabled)
cd android
.\gradlew.bat app:assembleRelease
```

📂 **Generated APK Output Path:**
```text
android\app\build\outputs\apk\release\app-release.apk
```

---

## 👨‍💻 Developer & Contact

Developed with ❤️ by **Waikhom Albert Mangang**

- 🐙 **GitHub**: [@AlbertWaikhom](https://github.com/AlbertWaikhom/)
- 💼 **LinkedIn**: [Waikhom Albert Mangang](https://www.linkedin.com/in/waikhom-albert-mangang-9b4362246/)
- 📸 **Instagram**: [@albert_waikhom](https://www.instagram.com/albert_waikhom/)
- 🌐 **Portfolio / Works**: [Creative Vasishtha](https://creativevasishtha.com/)

---

<div align="center">
  <sub>Released under the MIT License • Built with passion for high-performance mobile software</sub>
</div>
