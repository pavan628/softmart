import { Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DevAuthPersona, TenantType, UserRole } from '@softmart/contracts';
import * as admin from 'firebase-admin';

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  name?: string;
  emailVerified: boolean;
  devFallbackRole?: UserRole;
  devFallbackTenantType?: TenantType;
}

export const DEV_AUTH_PERSONAS: DevAuthPersona[] = [
  {
    token: 'dev-mock:seed-platform-admin',
    email: 'admin@datainseek.in',
    fullName: 'Arvind Kulkarni',
    role: UserRole.PLATFORM_ADMIN,
    tenantLabel: 'Datainseek Technologies (Platform)',
  },
  {
    token: 'dev-mock:seed-customer-admin',
    email: 'procurement@bharatforging.in',
    fullName: 'Sneha Deshmukh',
    role: UserRole.CUSTOMER_ADMIN,
    tenantLabel: 'Bharat Forging Works Pvt. Ltd. (Buyer)',
  },
  {
    token: 'dev-mock:seed-vendor-admin',
    email: 'founder@yantraerp.in',
    fullName: 'Rohan Nair',
    role: UserRole.VENDOR_ADMIN,
    tenantLabel: 'YantraERP Solutions Pvt. Ltd. (Vendor)',
  },
];

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseAdminService.name);
  private app: admin.app.App | null = null;
  private mode: 'service-account' | 'project-only' | 'unconfigured' = 'unconfigured';

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const projectId = this.configService.get<string>('firebase.projectId');
    const clientEmail = this.configService.get<string>('firebase.clientEmail');
    const privateKey = this.configService.get<string>('firebase.privateKey');

    if (admin.apps.length > 0) {
      this.app = admin.apps[0] ?? null;
      this.mode =
        clientEmail && privateKey
          ? 'service-account'
          : projectId
            ? 'project-only'
            : 'unconfigured';
      return;
    }

    if (projectId && clientEmail && privateKey) {
      this.app = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        projectId,
      });
      this.mode = 'service-account';
      this.logger.log(`Firebase Admin initialized with service account for project "${projectId}"`);
      return;
    }

    if (projectId) {
      this.app = admin.initializeApp({
        projectId,
      });
      this.mode = 'project-only';
      this.logger.log(`Firebase Admin initialized with project ID "${projectId}"`);
      return;
    }

    this.mode = 'unconfigured';
    this.logger.warn(
      'Firebase Admin is not configured (set FIREBASE_PROJECT_ID and service account credentials).',
    );
  }

  getStatus(): {
    configured: boolean;
    mode: 'service-account' | 'project-only' | 'unconfigured';
  } {
    return {
      configured: this.app !== null,
      mode: this.mode,
    };
  }

  isDevMockEnabled(): boolean {
    const allowDevMockAuth = this.configService.get<boolean>('allowDevMockAuth') ?? false;
    const nodeEnv = this.configService.get<string>('nodeEnv') ?? 'development';
    return nodeEnv === 'development' && allowDevMockAuth;
  }

  async verifyIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
    if (this.isDevMockEnabled() && idToken.startsWith('dev-mock:')) {
      const uid = idToken.slice('dev-mock:'.length).trim();
      if (!uid) {
        throw new UnauthorizedException('Invalid development mock token.');
      }

      const persona = DEV_AUTH_PERSONAS.find((item) => item.token === idToken);
      if (persona) {
        return {
          uid,
          email: persona.email,
          name: persona.fullName,
          emailVerified: true,
          devFallbackRole: persona.role,
          devFallbackTenantType:
            persona.role === UserRole.PLATFORM_ADMIN
              ? TenantType.PLATFORM
              : persona.role === UserRole.VENDOR_ADMIN
                ? TenantType.VENDOR
                : TenantType.CUSTOMER_COMPANY,
        };
      }

      return {
        uid,
        email: `${uid}@softmart.local`,
        name: 'SoftMart Dev User',
        emailVerified: true,
      };
    }

    if (!this.app) {
      throw new UnauthorizedException('Firebase authentication is not configured on this server.');
    }

    try {
      const decoded = await this.app.auth().verifyIdToken(idToken, true);
      if (!decoded.email) {
        throw new UnauthorizedException('Firebase token must include a verified email claim.');
      }
      return {
        uid: decoded.uid,
        email: decoded.email,
        name: typeof decoded.name === 'string' ? decoded.name : undefined,
        emailVerified: Boolean(decoded.email_verified),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.warn(
        `Firebase token verification failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
      throw new UnauthorizedException('Invalid or expired Firebase ID token.');
    }
  }
}
