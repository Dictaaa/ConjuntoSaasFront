export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  locale: string;
  timezone: string;
  isPlatformAdmin: boolean;
  mfaEnabled: boolean;
  mustChangePassword: boolean;
}