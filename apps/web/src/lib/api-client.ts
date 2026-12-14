import { ApiErrorResponse, ApiSuccessResponse } from '@softmart/contracts';
import { webEnv } from '../config/env';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiRequestOptions extends RequestInit {
  token?: string | null;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const response = await fetch(`${webEnv.apiBaseUrl}${normalizedPath}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const payload = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    const errorPayload = !payload.success ? payload.error : undefined;
    throw new ApiClientError(
      errorPayload?.message ?? 'API request failed',
      errorPayload?.statusCode ?? response.status,
      errorPayload?.code ?? 'API_ERROR',
    );
  }

  return payload.data;
}
