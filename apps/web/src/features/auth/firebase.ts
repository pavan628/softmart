import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { isFirebaseConfigured, webEnv } from '../../config/env';

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let emulatorConnected = false;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) {
    return null;
  }

  if (!firebaseApp) {
    firebaseApp =
      getApps().length > 0
        ? (getApps()[0] ?? null)
        : initializeApp({
            apiKey: webEnv.firebase.apiKey,
            authDomain: webEnv.firebase.authDomain,
            projectId: webEnv.firebase.projectId,
            appId: webEnv.firebase.appId,
          });
  }

  if (!firebaseAuth && firebaseApp) {
    firebaseAuth = getAuth(firebaseApp);
    if (webEnv.firebase.authEmulatorHost && !emulatorConnected) {
      const url = webEnv.firebase.authEmulatorHost.startsWith('http')
        ? webEnv.firebase.authEmulatorHost
        : `http://${webEnv.firebase.authEmulatorHost}`;
      connectAuthEmulator(firebaseAuth, url, { disableWarnings: true });
      emulatorConnected = true;
    }
  }

  return firebaseAuth;
}
