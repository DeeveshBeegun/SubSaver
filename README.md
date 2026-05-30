# SubSaver AI

Track subscriptions, get renewal reminders, and generate cancellation/negotiation messages.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Add your Firebase credentials
Open `firebase.config.ts` and replace all `YOUR_*` placeholders with your actual Firebase project values.
Get them from: Firebase Console → Project Settings → Your Apps.

### 3. Start the app
```bash
npx expo start
```
Press `a` for Android emulator, or scan the QR code with Expo Go on your phone.

---

## Firebase Setup (if you haven't done it yet)

1. Go to https://console.firebase.google.com
2. Create a new project named `SubSaverAI`
3. Add a **Web app** and copy the config into `firebase.config.ts`
4. Enable **Authentication → Email/Password**
5. Create a **Firestore Database** in test mode

### Firestore Indexes needed
Run this query once to trigger the index creation prompt in the Firebase console:
- Collection: `subscriptions`
- Fields: `userId ASC`, `createdAt DESC`
- Fields: `userId ASC`, `status ASC`

---

## Build for Android (APK)

### Development build
```bash
npx expo run:android
```

### Production APK with EAS
```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
```

---

## Project Structure

```
src/
  constants/    # Colors, categories, message templates
  types/        # TypeScript interfaces
  services/     # Firebase Auth, Firestore, Notifications
  hooks/        # useAuth, useSubscriptions
  utils/        # Calculations, message generator
  navigation/   # Stack + Tab navigators
  screens/      # All app screens
  components/   # Reusable UI components
```

---

## Free vs Premium

- **Free**: up to 5 active subscriptions
- **Premium**: unlimited (set `isPremium: true` in Firestore for testing)

To manually enable premium for a test user:
1. Open Firebase Console → Firestore
2. Find the document in the `users` collection with your user's UID
3. Set `isPremium` to `true`
