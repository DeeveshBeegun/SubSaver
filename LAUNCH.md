# SubSaver AI — Play Store Launch Checklist

One document to take the app from code → live on Google Play. Work top to bottom.
Items marked **[code ✅]** are already done in this repo; the rest are actions you
take in external consoles.

---

## 0. Prerequisites (one-time setup)

- [ ] **Google Play Developer account** ($25 one-time) → https://play.google.com/console
- [ ] **Expo account** (free) → https://expo.dev
- [ ] Install the EAS CLI:
  ```bash
  npm install -g eas-cli
  eas login
  ```

---

## 1. App configuration — [code ✅]

Already set in `app.json`:
- Name: **SubSaver AI**
- Package: **com.deeveshbeegun.subsaver** *(permanent — never changes after launch)*
- `versionCode: 1`, `version: 1.0.0`
- Real icons + splash in `assets/` (regenerate with `npm run generate-icons`)
- `eas.json` build profiles (production → Android App Bundle)

Nothing to do unless you want to rebrand.

---

## 2. Firebase — verify before launch

The app uses Firebase Auth + Firestore (config in `firebase.config.ts`).

- [ ] **Lock down Firestore Security Rules** (critical — without this, anyone can read/write all data). In Firebase Console → Firestore → Rules:
  ```
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      match /users/{uid} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
      match /subscriptions/{id} {
        allow read: if request.auth != null && request.auth.uid == resource.data.userId;
        allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
        allow update, delete: if request.auth != null && request.auth.uid == resource.data.userId;
      }
      match /analytics_events/{id} {
        allow create: if request.auth != null;
        allow read, update, delete: if false;
      }
    }
  }
  ```
- [ ] Confirm **Email/Password** sign-in is enabled (Firebase Console → Authentication → Sign-in method).

---

## 3. Google Play Billing — create the products

The app's purchase code is wired **[code ✅]** (`src/services/billing.service.ts`),
but the products must exist in Play Console with **exactly** these IDs:

| Plan | Product ID (must match `PLAN_SKUS`) | Price |
|------|--------------------------------------|-------|
| Monthly | `subsaver_pro_monthly` | Rs 299 / month |
| Annual | `subsaver_pro_annual` | Rs 2,499 / year |

- [ ] Play Console → **Monetize → Subscriptions** → create both, add a base plan + offer, set price, **activate** them.
- [ ] Add yourself as a **license tester** (Play Console → Setup → License testing) so you can test purchases without being charged.

> ⚠️ Billing only works in a **real build** (step 5), not Expo Go.
> ⚠️ Recommended before scaling: add **server-side receipt validation** (see the `TODO` in `billing.service.ts`).

---

## 4. Privacy policy — host it

- [ ] Host `PRIVACY_POLICY.md` at a public URL. Easiest: push repo to GitHub → enable **GitHub Pages**, or paste into a free host (e.g. https://www.freeprivacypolicy.com or a Google Site).
- [ ] Copy the public URL — you'll paste it into Play Console (step 6).

---

## 5. Build the app

```bash
# First time only — generates Android credentials/keystore (let EAS manage it)
eas build:configure

# Production build → produces an .aab (Android App Bundle)
eas build --platform android --profile production
```

- [ ] Download the resulting `.aab` (or let EAS upload it directly in step 7).
- [ ] *(Optional)* Build an internal-testing APK first to sanity-check on a device:
  ```bash
  eas build --platform android --profile preview
  ```

---

## 6. Play Console — store listing

Create the app in Play Console, then complete:

- [ ] **App name / short & full description**
- [ ] **App icon** (512×512 — export from `assets/icon.png`)
- [ ] **Feature graphic** (1024×500) — *needs to be created*
- [ ] **Screenshots** — at least 2 phone screenshots (run the app, capture Home + Insights)
- [ ] **Category:** Finance
- [ ] **Privacy Policy URL** (from step 4)
- [ ] **Contact email:** deeveshbeegun@gmail.com

### Data Safety form answers
| Question | Answer |
|---|---|
| Collects data? | **Yes** |
| Data types | Email address, Name, App activity (analytics), Purchase history |
| Payment info stored by app? | **No** (handled by Google Play) |
| Encrypted in transit? | **Yes** |
| Users can request deletion? | **Yes** |
| Data shared with third parties? | **No** |
| Used for tracking/ads? | **No** |

- [ ] Complete **Content rating** questionnaire
- [ ] Complete **Target audience** (not directed at children)

---

## 7. Release

- [ ] Start with **Internal testing** track → add testers → verify sign-up, add subscription, paywall, **real purchase**, restore, cancel.
- [ ] Submit the build (or `eas submit -p android`):
  ```bash
  eas submit --platform android --profile production
  ```
- [ ] Promote Internal → **Closed/Open testing** → **Production**.
- [ ] First production review can take a few days. Subsequent updates are faster.

---

## 8. Post-launch

- [ ] Watch the **Firestore `analytics_events`** collection to measure the funnel
      (`app_open → paywall_viewed → upgrade_started → upgrade_completed`, plus
      `free_limit_hit`, `subscription_cancelled`).
- [ ] For each update: bump `version` in `app.json`; EAS auto-increments
      `versionCode` (configured in `eas.json`).

---

## Status summary

| Gate | Status |
|------|--------|
| App config, icons, splash | ✅ done in repo |
| Billing code + restore | ✅ done in repo |
| Analytics funnel | ✅ done in repo |
| Privacy policy text | ✅ written (`PRIVACY_POLICY.md`) — **host it** |
| Firestore security rules | ⛔ apply in Firebase Console (step 2) |
| Play Console SKUs | ⛔ create (step 3) |
| Store listing + graphics | ⛔ feature graphic + screenshots needed (step 6) |
| Build & submit | ⛔ run `eas build` (step 5) |
