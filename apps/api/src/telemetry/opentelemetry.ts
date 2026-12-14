import { shutdownAzureMonitor, useAzureMonitor } from '@azure/monitor-opentelemetry';

let telemetryStarted = false;

export function startTelemetry(): void {
  const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING;
  if (!connectionString || telemetryStarted) {
    return;
  }

  useAzureMonitor({
    azureMonitorExporterOptions: {
      connectionString,
    },
  });

  telemetryStarted = true;
}

export async function shutdownTelemetry(): Promise<void> {
  if (telemetryStarted) {
    await shutdownAzureMonitor();
    telemetryStarted = false;
  }
}
