// backend/src/auth/interfaces/auth-user.interface.ts

export interface AuthUser {
  userId: string;
  sub: string;
  email: string;
  tenantId: string;
}