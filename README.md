# Project: BETTER — Daily Schedule, Routine & Streak

**by Raian Lee D. Vallejo** · Android Package: `com.raianvallejo.projectbetter`

BETTER is a fast, one-page, 100% offline Android app for managing your whole-day schedule, repeating routines, and daily streaks.

## Live Pages (GitHub Pages)
- **Landing Page:** https://ranled.github.io/project_better/
- **Google Play Privacy Policy:** https://ranled.github.io/project_better/privacy.html

## Repository Structure
```text
project_better/
├── index.html              Product landing page (GitHub Pages root)
├── privacy.html            Google Play–compliant Privacy Policy
├── privacy/index.html      Clean /privacy/ redirect route
├── site/                   Design tokens, base styles, page CSS, and web screenshots
├── apps/mobile/            Expo (React Native) one-page BETTER Android app
├── playstore-assets/       512px Play icon, 1024x500 Feature Graphic, 6 Screenshot PubMats,
│                           16:9 & 9:16 Promo Videos, and Play Store Shipping Guide
├── packages/core/          Shared TypeScript utilities
└── supabase/               Optional schema
```

## Quick Start
```powershell
npm install
npm run typecheck:mobile
npm run mobile
```

For Google Play Store submission steps, store listing copy, and release bundle instructions, see [playstore-assets/PLAYSTORE_SHIPPING_GUIDE.md](playstore-assets/PLAYSTORE_SHIPPING_GUIDE.md).
