# KINETRA — Personal Fitness Platform

KINETRA is a small-group fitness PWA designed for 5–10 friends. Anyone with the app link may open it and register using Google. Every Google account receives a strictly private data space. Sharing is opt-in and is not implemented by default; no member can read another member's measurements, workouts, nutrition, or wellness data.

## Product specification

### Users and access
- Public-by-link access: anyone with the deployed URL can open the app and sign in with Google.
- One personal profile per Google account (Firebase UID is the stable owner identifier).
- No admin access to members' private fitness data.
- No public profiles, leaderboard, group feed, or automatic sharing in this release.
- A future opt-in sharing feature must use explicit consent and separate Firestore documents/rules.

### Main modules
1. Home dashboard: body metrics, weekly workout count, habit consistency.
2. Workout: five-day athletic training split, exercise checklist, rest timer, session log.
3. Progress: body measurements and history.
4. Nutrition & recovery: habit, water, sleep, and wellness notes.
5. Profile: Google sign-in/out, sync status, JSON export/import, local data reset.

### Architecture
- PWA: HTML, CSS, vanilla JavaScript.
- Authentication: Firebase Authentication with Google provider.
- Cloud database: Cloud Firestore.
- Local storage: browser localStorage for offline-first records (scoped by Firebase UID after login).
- Hosting: GitHub Pages (HTTPS required for production OAuth origins).
- Backup: user-controlled JSON export/import.

## Firebase setup (free Spark plan)
1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App and copy its Firebase config into `firebase-config.js`.
3. Authentication → Sign-in method → enable Google.
4. Authentication → Settings → Authorized domains: add the exact GitHub Pages hostname (for example `username.github.io`).
5. Firestore Database → Create database.
6. Firestore → Rules: paste `firestore.rules` and Publish.
7. Upload the CONTENTS of this folder to the GitHub Pages publishing root. `index.html`, `app.js`, `firebase-sync.js`, `firebase-config.js`, `sw.js`, and `manifest.webmanifest` must sit together at the root.
8. Open the GitHub Pages URL and sign in with Google.

`firebase-config.js` contains the public web app configuration, not an admin secret. Never put service-account credentials or private keys in this PWA.

## Data isolation and migration
- Cloud paths are `/users/{firebaseUid}/private/fitness`.
- Firestore rules require `request.auth.uid == userId`; all other paths are denied.
- Local data is namespaced by UID after sign-in to prevent accounts sharing one browser from seeing the same local record set.
- Older Cepi Body Transformation data is not automatically assigned to the first Google account. Export it from the old app and import it after signing into the intended account.
- Each member should export periodic JSON backups. Local storage is not a substitute for backup.

## Free-tier and privacy notes
Firebase Spark quotas and terms can change. Monitor Firebase usage. Keep photos stored locally in this first release; Firebase Storage and automatic image upload are intentionally not used. Google login requires internet; the app's local features remain available offline after the PWA is installed and loaded.

## Important current limitations
- Cloud sync currently stores one personal fitness document per account. The current client merge strategy is suitable for a small personal dataset, but it is not a full conflict-resolution engine for simultaneous edits on multiple devices.
- The current workout checklist is a lightweight tracker, not yet a detailed per-set load/repetition workout logger.
- No medical diagnosis or automated clinical recommendations are provided.


## KINETRA Exercise Media Expansion (current build)
This build adds dedicated 3-step photo sequences for:
- Dumbbell Step-Up
- Dumbbell Reverse Lunge
- Barbell Hip Thrust
- Dumbbell Walking Lunge

The app currently has 17 mapped exercise photo sequences (51 individual images) across the 33 workout slots. It does NOT yet have unique step-by-step photo sequences for all 33 slots. Unmapped exercises intentionally show a notice instead of borrowing an unrelated exercise photo. Treat generated photo assets as visual illustrations and follow the written technique instructions; ask a qualified trainer to check form where needed.

Firebase configuration, Google authentication integration, Firestore rules, and sync code are retained from the uploaded repository. The JavaScript files were syntax-checked; live Firebase sign-in and cross-device sync were not tested as part of this packaging step.
