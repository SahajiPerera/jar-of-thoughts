# 🫙 Jar of Thoughts

A warm, personal emotional keepsake app where you write thoughts on digital paper chits and drop them into themed glass jars. Revisit them later — sometimes years later — exactly as you wrote them.

> *Not a notes app. Not a journal. A quiet corner for pieces of your heart.*

---

## ✨ Features

### Core Experience
- **Glass jar shelf** — jars sit on illustrated wooden planks, fill up as you add thoughts
- **Write & drop** — double-tap a jar to write, your thought drops in as a paper chit
- **Read & drag** — open a jar, pull out a chit, read it with its original timestamp
- **Drag to delete** — drag a chit to the 🔥 fire pit to burn it permanently
- **Drag to archive** — drag a chit to the 📦 steel box to archive it safely

### Jars
- 7 default jars: Love ❤️, Life 🌿, Sadness 🌧, Neutral ☁️, Dreams ✨, Gratitude 🌻, Unsent Words 🔥
- Add custom jars with your own name, emoji, and colour
- Edit a jar's name, emoji, or colour, or delete it (long-press on mobile, right-click on desktop)
- Choose from an expanded set of emojis and colours when creating a jar
- Handwritten label on each jar showing its name

### Thoughts
- Automatic timestamp on every thought (date + time, never entered manually)
- Relative time display ("Written 8 months ago")
- Time capsule locking: lock a thought for 1 month / 3 months / 6 months / 1 year
- Locked thoughts show as sealed in the jar until the date arrives
- Delete a locked time capsule before its unlock date
- Move thoughts between jars
- Pin thoughts to keep them at the top of their jar
- Edit thoughts after writing them
- Attach up to four compressed pictures to a thought; images are included in backups
- Record up to three minutes of audio per thought; voice recordings are stored locally in IndexedDB and stay on this device
- Archive instead of delete
- Storage quota warnings appear if pictures and thoughts exceed browser storage limits

### Shelf System
- Responsive rack layout: jars automatically reflow into shelf rows based on screen width
- Drag jars to snap them into shelf positions; occupied positions swap, lower shelves auto-scroll into view, and the layout is saved on this device
- Search jars by name without changing their shelf positions
- Desktop: more jars per shelf row; Mobile: fewer, more rows
- Smooth reflow animation when screen resizes or new jars are added
- Scrollable shelves with fire + archive bar fixed at the bottom

### Search & Stats
- Search across all thoughts by keyword, or search within an open jar (locked capsule contents are excluded from keyword matches)
- Stats page: total thoughts, jar breakdown, donut chart, 6-month writing activity bar chart, monthly jar activity, active days, average words, journey span
- Archive page: view archived thoughts grouped by jar, including picture thumbnails; restore or permanently delete entries

### Themes & Appearance
- 5 colour themes: **Amber** (warm brown), **Sage** (forest green), **Rose** (dusty rose), **Slate** (blue-grey), **Lavender** (purple)
- Each theme has a **light** and **dark** variant (10 total)
- Preference saved locally, persists across sessions
- Stats, Search, and Archive all follow the active theme

### Backup & Restore
- **Export**: saves all jars, thoughts, archive, and settings to a JSON file
  - On Android: shares via native share sheet (Drive, Gmail, etc.)
  - On browser: downloads as a file
- **Import**: restore everything from an exported file
- Voice note audio stays in this device's IndexedDB; exports and cloud sync do not include recordings

### PWA / Android
- Installable as a PWA — open in Chrome → Add to Home Screen → works like a native app
- Full offline support via service worker
- Android APK buildable via Capacitor + Android Studio
- Custom app icon
- Android back button navigates within app (doesn't exit)

---

## 🛠 Tech Stack

| Layer | Tool |
|---|---|
| Framework | React + Vite |
| Styling | Tailwind CSS v4 + inline styles |
| Animations | Framer Motion |
| Routing | React Router |
| Date handling | dayjs |
| Icons | Lucide React |
| Authentication | Firebase Authentication (email/password) |
| Cloud database | Cloud Firestore with per-user data and offline cache |
| Local storage | IndexedDB for voice recordings; localStorage for theme preferences |
| PWA | vite-plugin-pwa + Workbox |
| Android | Capacitor |

Firebase provides the account service and cloud database. Firestore syncs jars, thoughts, and archive entries across signed-in devices. Voice recordings remain on the device where they were made.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (LTS) — [nodejs.org](https://nodejs.org)
- Git — [git-scm.com](https://git-scm.com)

### Install & Run

```bash
git clone https://github.com/YOUR_USERNAME/jar-of-thoughts.git
cd jar-of-thoughts
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📱 Install on Phone (PWA — No App Store)

1. Run `npm run build` then `npx vercel --prod` to deploy (free on [vercel.com](https://vercel.com))
2. Open your Vercel URL in **Chrome on Android**
3. Tap the three-dot menu → **Add to Home Screen**
4. Done — it installs like a real app, works offline, no Play Store needed

---

## 🤖 Build Android APK (Optional)

If you want a native APK via Capacitor:

```bash
npm run build
npx cap sync android
```

Then open the `android/` folder in Android Studio and run on your device.

---

## 📂 Project Structure

```
jar-of-thoughts/
├── public/
│   ├── manifest.json       # PWA manifest
│   ├── icon-192.png
│   └── icon-512.png
├── src/
│   ├── contexts/
│   │   ├── AuthProvider.jsx # Firebase authentication state and actions
│   │   └── DataProvider.jsx # Per-user Firestore sync, migration, and CRUD
│   ├── hooks/
│   │   ├── useJars.js      # Jar data adapter
│   │   ├── useThoughts.js  # Thought/archive data adapter
│   │   ├── useAuth.js      # Authentication hook
│   │   ├── useData.js      # Shared Firestore data hook
│   │   └── useTheme.js     # Shared theme reader
│   ├── utils/
│   │   ├── images.js       # Compresses selected images for local storage
│   │   └── audioStore.js   # Stores voice note blobs in IndexedDB
│   ├── firebase.js         # Firebase app, Auth, and Firestore initialization
│   ├── components/
│   │   ├── JarSVG.jsx      # Glass jar illustration
│   │   ├── ChitPaper.jsx   # Draggable paper chit
│   │   ├── VoiceRecorder.jsx # Records voice notes
│   │   ├── AudioPlayer.jsx  # Plays stored voice notes
│   │   ├── AppHeader.jsx   # Shared top bar
│   │   └── ...
│   ├── screens/
│   │   ├── Home.jsx        # Shelf + all interactions
│   │   ├── Login.jsx       # Email/password sign-in and account creation
│   │   ├── Stats.jsx       # Analytics
│   │   ├── Search.jsx      # Keyword search
│   │   └── Archive.jsx     # Archived thoughts
│   ├── App.jsx             # Router
│   ├── main.jsx
│   └── index.css
├── vite.config.js
└── package.json
```

---

## 🔥 Firebase Setup

The Firebase web app configuration is in `src/firebase.js`. Before using the app, complete these steps in the Firebase console for that project:

1. In **Authentication → Sign-in method**, enable **Email/Password**. Add your deployed site hostname under **Authentication → Settings → Authorized domains** if it is not already listed.
2. Create a **Cloud Firestore** database.
3. In **Firestore → Rules**, publish rules that restrict each account to its own data:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

The app stores records under `users/{uid}/jars`, `users/{uid}/thoughts`, and `users/{uid}/archive`; account initialization metadata is under `users/{uid}/meta`. Do not replace these rules with public read/write access. The Firebase web configuration is included in the client app; Firestore rules, not a hidden client key, enforce user data access.

On the first account used on a device, the app may offer to upload legacy jars and thoughts stored there. That legacy data is assigned to at most one account on that device; the choice is remembered, so a later account will not inherit it. Sign in to the intended account before accepting the migration. If you skip it or need to move legacy data later, use Export/Import backup. New jars and thoughts are stored in that account's Firestore data and are not shared through localStorage. Theme preferences remain local to each device. Firestore's local cache supports offline reads and queues writes to sync when the device reconnects.

Voice recordings are device-local and do not sync between accounts or devices. Export a backup from the Stats page regularly; backup files include the jar and thought records, but not voice audio.

---

## 🙏 Built with

Playfair Display & Inter via Google Fonts. Fire and steel box animations hand-crafted in SVG + Framer Motion. No AI-generated content inside the jars — only yours.

---

*Made with warmth. Every note becomes a small preserved moment in time.*
