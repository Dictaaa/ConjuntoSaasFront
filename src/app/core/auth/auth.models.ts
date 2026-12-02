import { Membership } from '../../shared/models/membership';
import { User } from '../../shared/models/user';

export interface LoginRequest {
  email: string;
  password: string;
  mfaCode?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number | string;
}

export interface MeResponse {
  user: User;
  memberships: Membership[];
}

export type LoginResponse = AuthTokens & MeResponse;