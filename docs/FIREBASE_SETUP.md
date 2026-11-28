# RuralRoute AI — Phase 2 Firebase & Security Setup

## 1. Client Environment Configuration (Project ID: `ruralroute`)
Copy `.env.example` to `.env` (or `.env.local`) and fill in your Firebase Web App credentials from **Firebase Console -> Project Settings -> Your apps**:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID` (`ruralroute`)
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Firebase initialization for Authentication, Cloud Firestore, and Cloud Storage is centralized in `src/config/firebase.ts`.

In the Firebase Console for project `ruralroute`:
1. Enable **Authentication -> Sign-in method -> Email/Password**.
2. Create a **Cloud Firestore** database in production mode.
3. Enable **Cloud Storage** in production mode.

## 2. Deploy Firestore & Storage Security Rules
Deploy both `firestore.rules` and `storage.rules` using the Firebase CLI:
```bash
firebase deploy --only firestore:rules,storage
```

The rules enforce:
- Only authenticated owners (`request.auth.uid == uid`) or `ADMIN` accounts can read `users/{uid}`.
- Self-registration (`create`) allows only `BUSINESS_OWNER`, `TRANSPORT_PROVIDER`, and `DRIVER`. Attempting to create `role: "ADMIN"` is rejected by Firestore rules.
- Profile updates (`update`) forbid users from modifying `role`, `uid`, `email`, `createdAt`, or `accountStatus`. Users may update only allowed fields such as `preferredLanguage` (`en`, `te`, `hi`).

## 3. Provisioning ADMIN Accounts Securely
Admin accounts are never created through public registration. To grant `ADMIN` access to a vetted operator using a trusted server environment with the Firebase Admin SDK:
```js
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

initializeApp({ credential: applicationDefault() });

const uid = '<TARGET_FIREBASE_UID>';
await getAuth().setCustomUserClaims(uid, { role: 'ADMIN' });
await getFirestore().collection('users').doc(uid).set(
  {
    uid,
    role: 'ADMIN',
    accountStatus: 'ACTIVE',
    preferredLanguage: 'en',
    updatedAt: FieldValue.serverTimestamp(),
  },
  { merge: true },
);
```
