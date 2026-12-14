import { HealthCheckResponse } from '@softmart/contracts';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api-client';

interface HealthState {
  loading: boolean;
  data: HealthCheckResponse | null;
  error: string | null;
}

export function useSystemHealth(): HealthState {
  const [state, setState] = useState<HealthState>({
    loading: true,
    data: null,
    error: null,
  });

  useEffect(() => {
    let active = true;

    apiRequest<HealthCheckResponse>('/health')
      .then((data) => {
        if (active) {
          setState({ loading: false, data, error: null });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setState({
            loading: false,
            data: null,
            error: err instanceof Error ? err.message : 'Unable to reach API',
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
