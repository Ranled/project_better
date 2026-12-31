# BETTER — Complete Google Play Store Shipping Guide

**App Name:** BETTER  
**Package Name (Application ID):** `com.raianvallejo.projectbetter`  
**Developer:** Raian Lee D. Vallejo  
**Release Version:** `1.0.0` (`versionCode: 1`)  

---

## 1. Your Ready-to-Upload Release Kit (`playstore-assets/`)

Every required visual asset, video, policy, and signed build is organized in `playstore-assets/`:

| Google Play Console Field | File Path | Spec |
|---|---|---|
| **App Bundle (Production / Testing)** | `playstore-assets/build/BETTER-com.raianvallejo.projectbetter-v1.0.0.aab` | Signed Android App Bundle (`.aab`) |
| **Direct Test APK (for your phone)** | `playstore-assets/build/BETTER-com.raianvallejo.projectbetter-v1.0.0.apk` | Compact signed `.apk` (~22 MB) |
| **App Icon** | `playstore-assets/app-icon-512x512.png` | `512 × 512 px`, 32-bit PNG |
| **Feature Graphic** | `playstore-assets/feature-graphic-1024x500.png` | `1024 × 500 px`, PNG |
| **Phone Screenshots (6 slides)** | `playstore-assets/screenshots/01-own-your-day.png` through `06-built-for-streaks.png` | `1080 × 1920 px` (9:16 PNG) |
| **Promo Video (Upload to YouTube)** | `playstore-assets/video/BETTER-promo-video-16x9.mp4` | `1920 × 1080 px`, 30 fps, H.264 + AAC |
| **Social Launch Reel (TikTok/Reels/Shorts)** | `playstore-assets/video/BETTER-promo-reel-9x16.mp4` | `1080 × 1920 px`, 30 fps, H.264 + AAC |
| **Privacy Policy Page (Host Online)** | `playstore-assets/privacy-policy.html` | Ready-to-host static HTML |

> [!CAUTION]
> **BACK UP YOUR UPLOAD KEYSTORE IMMEDIATELY!**  
> Your release signing key lives at:  
> `apps/mobile/android/app/better-release.keystore`  
> - **Key Alias:** `better`  
> - **Store / Key Password:** `better2026`  
> Save an encrypted backup copy to Google Drive, an external USB drive, or a password manager. Never commit it to a public GitHub repo.

---

## 2. Ready-to-Paste Google Play Store Listing Copy

### App Name (max 30 characters)
```text
BETTER: Daily Schedule & Streak
```
*(31 chars — if Play Console trims to 30, use:* **`BETTER — Daily Routine & Streak`** *→ wait, exact ≤30-char pick:* **`BETTER: Daily Routine & Streak`** = 30 chars, or simply **`BETTER: Schedule & Streak`** = 25 chars!)*

### Short Description (max 80 characters — exact: 74 chars)
```text
One-page whole-day schedule, daily routine tracker, and streak builder.
```

### Full Description (max 4,000 characters)
```text
Own your whole day — on one clean page.

BETTER is a fast, distraction-free daily schedule, routine planner, and streak tracker designed for people who want consistent execution without bloated menus, endless tabs, or complicated setup.

Open BETTER and see your entire day at a glance: your active streak, daily progress bar, weekly check-ins, and chronological routine blocks.

WHAT MAKES BETTER DIFFERENT

• ONE-PAGE CLARITY
No digging through nested folders or five tabs. Your whole-day schedule, routine filters, streak, and weekly momentum all live on one sleek, responsive screen.

• BUILT FOR DAILY STREAKS
Stay locked in with an active streak counter, customizable daily streak rules (1+ Task, 50%, 75%, or 100% completion), and a visual Mon–Sun streak strip that turns every completed day into visible momentum.

• SMART NOW & NEXT FOCUS
Your current or upcoming schedule block automatically highlights in deep navy so you always know what to execute next — with a 1-tap Done button right on the hero card.

• EFFORTLESS WHOLE-DAY ROUTINE PLANNING
Add or edit schedule blocks in seconds using 1-tap quick templates (Workout, Deep Work, Study, Walk, Hydrate, Sleep Prep), ±15-minute time steppers, duration pills (15m to 2h), icons, and Daily Routine vs. Single-Day toggles.

• MORNING, MIDDAY & EVENING FILTERS
Switch seamlessly between All Day, Morning, Midday, and Evening blocks to stay focused on the part of the day that matters right now.

• WEEKLY CONSISTENCY INSIGHTS
Track your weekly completion average, total blocks completed, and Mon–Sun consistency pill bars — tap any day to review or update your schedule.

• 100% OFFLINE, PRIVATE & AD-FREE
No account required. No ads. No tracking. Your routines and streaks stay privately on your phone with optional local reminders.

Start small. Show up daily. Get BETTER.
```

### Store Settings
- **App or Game:** App
- **Free or Paid:** Free
- **Category:** Productivity
- **Tags (choose up to 5):** `Productivity`, `Planner`, `Habit tracker`, `Routine`, `Schedule`
- **Release Notes (`<en-US>`):**
```text
Initial release of BETTER — your clean one-page whole-day schedule, daily routine planner, and streak tracker.
• Daily Streak hero card & 1-tap quick check-off
• Whole-day chronological schedule with NOW & NEXT highlights
• Morning, Midday, and Evening routine filters
• Weekly consistency ring & Mon–Sun progress chart
• Fast block editor with templates, durations, and optional local reminders
• 100% offline and private
```

---

## 3. Step-by-Step Guide to Ship to Google Play Store

### Step 1: Create Your Google Play Developer Account
1. Go to [play.google.com/console](https://play.google.com/console) and sign in with your Google account.
2. Choose **Personal** (individual developer — Raian Lee D. Vallejo) or **Organization** (requires D-U-N-S number).
3. Pay the one-time **$25 USD** registration fee and complete identity verification (valid government ID + phone/email verification).

### Step 2: Enable GitHub Pages for Your Landing Page & Privacy Policy URL
Your landing page (`index.html`) and Google Play–compliant Privacy Policy (`privacy.html`) are pushed directly to `https://github.com/Ranled/project_better`.
1. Open [github.com/Ranled/project_better/settings/pages](https://github.com/Ranled/project_better/settings/pages).
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Within ~60 seconds, your live HTTPS URLs will be active:
   - **Landing Page:** `https://ranled.github.io/project_better/`
   - **Google Play Privacy Policy URL:** `https://ranled.github.io/project_better/privacy.html` (paste this exact URL into Play Console → App content → Privacy policy!)

### Step 3: Upload the Promo Video to YouTube
Google Play Console accepts promo videos via a **YouTube URL** (never direct MP4 upload):
1. Upload `playstore-assets/video/BETTER-promo-video-16x9.mp4` to your YouTube channel.
2. Set visibility to **Public** (or **Unlisted** — never Private), disable ads on the video, and copy the full `https://www.youtube.com/watch?v=...` link.
3. *(Bonus)* Upload `playstore-assets/video/BETTER-promo-reel-9x16.mp4` to YouTube Shorts, TikTok, and Instagram Reels to promote launch day!

### Step 4: Create Your App in Play Console
1. Click **Create app**.
2. Enter:
   - **App name:** `BETTER: Schedule & Streak`
   - **Default language:** English (United States)
   - **App or game:** App
   - **Free or paid:** Free
3. Accept the Developer Program Policies & US export laws, then click **Create app**.

### Step 5: Complete All "App Content" Declarations (Dashboard → Policy → App content)
Fill out each section cleanly:
1. **Privacy policy:** Paste your live HTTPS URL from Step 2.
2. **App access:** Select **"All functionality in my app is available without any access restrictions"** (no login needed!).
3. **Ads:** Select **"No, my app does not contain ads."**
4. **Content rating (IARC):** Start questionnaire → Utility / Productivity → answer **No** to violence, sexual content, profanity, controlled substances, user-generated content, location sharing, and digital purchases → Submit (earns **Everyone / PEGI 3**).
5. **Target audience and content:** Select **13–15, 16–17, and 18 and over** (avoids strict under-13 Families Policy review delays while remaining open to teens & adults).
6. **News apps:** No.
7. **Data safety:**
   - *"Does your app collect or share any of the required user data types?"* → Select **No** (all schedules, routines, and streaks stay strictly in local device AsyncStorage and are never transmitted off-device).
8. **Government apps:** No.
9. **Financial features:** My app doesn't provide any financial features.
10. **Health apps:** My app does not have any health features.

### Step 6: Set Up Your Main Store Listing (Grow → Main store listing)
1. Paste the **App name**, **Short description**, and **Full description** from Section 2 above.
2. Upload **`playstore-assets/app-icon-512x512.png`** as **App icon**.
3. Upload **`playstore-assets/feature-graphic-1024x500.png`** as **Feature graphic**.
4. Paste your **YouTube Promo Video URL** from Step 3 into **Video**.
5. Upload all 6 files from **`playstore-assets/screenshots/`** (`01-own-your-day.png` through `06-built-for-streaks.png`) under **Phone screenshots**.
6. Under **Store settings**, select Category **Productivity**, add your contact email, and save.

### Step 7: Upload the `.aab` Bundle & Complete Closed Testing
> [!IMPORTANT]
> **Personal Play Console Accounts (created after Nov 2023):** Google Play requires a **Closed Testing** track with at least **12 opted-in testers** continuously opted in for **14 days** before unlocking Production access.

1. Go to **Test and release → Testing → Closed testing → Manage track → Create new release**.
2. Opt in to **Play App Signing** (recommended — click **Continue**, Google manages your final distribution signing key while your local `better-release.keystore` acts as your Upload Key).
3. Upload **`playstore-assets/build/BETTER-com.raianvallejo.projectbetter-v1.0.0.aab`**.
   - Play Console automatically reads `com.raianvallejo.projectbetter`, `versionCode 1`, and `versionName 1.0.0`.
4. Paste the **Release notes** from Section 2, click **Next → Save → Go to overview → Send changes for review**.
5. Under **Testers**, create an email list of 12+ friends/testers (Android phones with Google Play), share the **Join on Android / Web** opt-in link once Google approves the closed test, and keep them opted in for 14 days.
6. After 14 days of active closed testing, click **Apply for production** on your Dashboard, answer the brief production-readiness questions, and promote your release to **Production**!

---

## 4. How to Ship Future Updates (`v1.0.1`, `v1.1.0`, etc.)

Whenever you update BETTER later:
1. Open `apps/mobile/android/app/build.gradle` and increment `versionCode` (e.g. `1` → `2`) and `versionName` (e.g. `"1.0.0"` → `"1.0.1"`). Also update `version` & `android.versionCode` in `apps/mobile/app.json`.
2. Build a new Play Store `.aab` from PowerShell:
```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
cd apps\mobile\android
.\gradlew.bat bundleRelease "-Pexpo.useLegacyPackaging=false" --no-daemon
```
3. Upload the new `apps/mobile/android/app/build/outputs/bundle/release/app-release.aab` to Play Console → Production → Create new release.
