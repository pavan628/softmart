export interface AppConfiguration {
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  databaseUrl: string;
  firebase: {
    projectId?: string;
    clientEmail?: string;
    privateKey?: string;
    emulatorHost?: string;
  };
  allowDevMockAuth: boolean;
  telemetry: {
    serviceName: string;
    appInsightsConnectionString?: string;
  };
}

export default (): AppConfiguration => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3001', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL ?? '',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || undefined,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || undefined,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined,
    emulatorHost: process.env.FIREBASE_AUTH_EMULATOR_HOST || undefined,
  },
  allowDevMockAuth:
    process.env.NODE_ENV === 'development' && process.env.ALLOW_DEV_MOCK_AUTH === 'true',
  telemetry: {
    serviceName: process.env.OTEL_SERVICE_NAME ?? 'softmart-api',
    appInsightsConnectionString: process.env.APPLICATIONINSIGHTS_CONNECTION_STRING || undefined,
  },
});
