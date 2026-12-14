export const webEnv = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  allowDevMockAuth:
    import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV_MOCK_AUTH === 'true',
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
    authEmulatorHost: import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_HOST ?? '',
  },
} as const;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    webEnv.firebase.apiKey &&
      webEnv.firebase.authDomain &&
      webEnv.firebase.projectId &&
      webEnv.firebase.appId,
  );
}
