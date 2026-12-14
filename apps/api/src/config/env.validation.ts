import { plainToInstance } from 'class-transformer';
import {
  IsBooleanString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsIn(['development', 'test', 'staging', 'production'])
  @IsOptional()
  NODE_ENV?: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  @IsOptional()
  PORT?: number;

  @IsString()
  @IsOptional()
  API_PREFIX?: string;

  @IsString()
  @IsOptional()
  CORS_ORIGINS?: string;

  @IsString()
  DATABASE_URL!: string;

  @IsString()
  @IsOptional()
  FIREBASE_PROJECT_ID?: string;

  @IsString()
  @IsOptional()
  FIREBASE_CLIENT_EMAIL?: string;

  @IsString()
  @IsOptional()
  FIREBASE_PRIVATE_KEY?: string;

  @IsBooleanString()
  @IsOptional()
  ALLOW_DEV_MOCK_AUTH?: string;

  @IsString()
  @IsOptional()
  OTEL_SERVICE_NAME?: string;

  @IsString()
  @IsOptional()
  APPLICATIONINSIGHTS_CONNECTION_STRING?: string;
}

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const normalized = {
    ...config,
    PORT: config.PORT !== undefined ? Number(config.PORT) : undefined,
  };

  const validatedConfig = plainToInstance(EnvironmentVariables, normalized, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(validatedConfig, { skipMissingProperties: false });

  if (errors.length > 0) {
    throw new Error(`Environment validation error: ${errors.toString()}`);
  }

  if (
    (validatedConfig.NODE_ENV === 'production' || validatedConfig.NODE_ENV === 'staging') &&
    validatedConfig.ALLOW_DEV_MOCK_AUTH === 'true'
  ) {
    throw new Error('ALLOW_DEV_MOCK_AUTH cannot be enabled in staging or production.');
  }

  return normalized;
}
