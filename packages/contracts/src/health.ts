export type ServiceHealthStatus = 'ok' | 'degraded' | 'down';

export interface HealthCheckResponse {
  status: ServiceHealthStatus;
  service: string;
  version: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
  checks: {
    database: {
      status: 'up' | 'down';
      latencyMs?: number;
      error?: string;
    };
    firebase: {
      configured: boolean;
      mode: 'service-account' | 'project-only' | 'unconfigured';
    };
  };
}
