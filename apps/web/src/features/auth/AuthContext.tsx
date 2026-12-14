import {
  AuthSessionResponse,
  AuthenticatedPrincipal,
  DevAuthPersona,
} from '@softmart/contracts';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { isFirebaseConfigured, webEnv } from '../../config/env';
import { apiRequest } from '../../lib/api-client';
import { getFirebaseAuth } from './firebase';

const DEV_TOKEN_STORAGE_KEY = 'softmart_dev_mock_token';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  principal: AuthenticatedPrincipal | null;
  onboardingRequired: boolean;
  loading: boolean;
  firebaseReady: boolean;
  devMockEnabled: boolean;
  devPersonas: DevAuthPersona[];
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<void>;
  signInWithDevPersona: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [devToken, setDevToken] = useState<string | null>(() =>
    webEnv.allowDevMockAuth ? sessionStorage.getItem(DEV_TOKEN_STORAGE_KEY) : null,
  );
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(null);
  const [onboardingRequired, setOnboardingRequired] = useState(false);
  const [devPersonas, setDevPersonas] = useState<DevAuthPersona[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const firebaseReady = isFirebaseConfigured();
  const devMockEnabled = webEnv.allowDevMockAuth;

  const hydrateSession = useCallback(async (token: string, sync = false) => {
    try {
      const session = await apiRequest<AuthSessionResponse>(
        sync ? '/auth/sync' : '/auth/me',
        sync ? { method: 'POST', body: JSON.stringify({}), token } : { token },
      );
      setPrincipal(session.principal);
      setOnboardingRequired(session.onboardingRequired);
    } catch {
      setPrincipal(null);
      setOnboardingRequired(false);
    }
  }, []);

  useEffect(() => {
    if (devMockEnabled) {
      apiRequest<DevAuthPersona[]>('/auth/dev-personas')
        .then(setDevPersonas)
        .catch(() => setDevPersonas([]));
    }
  }, [devMockEnabled]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      if (devMockEnabled && devToken) {
        hydrateSession(devToken).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFirebaseUser(currentUser);
      if (currentUser) {
        const token = await currentUser.getIdToken();
        await hydrateSession(token, true);
      } else if (devMockEnabled && devToken) {
        await hydrateSession(devToken);
      } else {
        setPrincipal(null);
        setOnboardingRequired(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [devMockEnabled, devToken, hydrateSession]);

  async function signInWithEmail(email: string, password: string): Promise<void> {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Web SDK is not configured. Check apps/web/.env.');
    }
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const token = await credential.user.getIdToken();
    await hydrateSession(token, true);
  }

  async function signUpWithEmail(
    email: string,
    password: string,
    fullName: string,
  ): Promise<void> {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Web SDK is not configured. Check apps/web/.env.');
    }
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: fullName });
    const token = await credential.user.getIdToken(true);
    await hydrateSession(token, true);
  }

  async function signInWithDevPersona(token: string): Promise<void> {
    if (!devMockEnabled) {
      throw new Error('Development quick sign-in is disabled.');
    }
    sessionStorage.setItem(DEV_TOKEN_STORAGE_KEY, token);
    setDevToken(token);
    await hydrateSession(token);
  }

  async function signOut(): Promise<void> {
    sessionStorage.removeItem(DEV_TOKEN_STORAGE_KEY);
    setDevToken(null);
    setPrincipal(null);
    setOnboardingRequired(false);
    const auth = getFirebaseAuth();
    if (auth) {
      await firebaseSignOut(auth);
    }
  }

  async function getIdToken(): Promise<string | null> {
    if (firebaseUser) {
      return firebaseUser.getIdToken();
    }
    if (devMockEnabled && devToken) {
      return devToken;
    }
    return null;
  }

  async function refreshSession(): Promise<void> {
    const token = await getIdToken();
    if (token) {
      await hydrateSession(token);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        principal,
        onboardingRequired,
        loading,
        firebaseReady,
        devMockEnabled,
        devPersonas,
        signInWithEmail,
        signUpWithEmail,
        signInWithDevPersona,
        signOut,
        getIdToken,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
