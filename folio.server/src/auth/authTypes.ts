export interface AuthUser {
  id: string;
  displayName: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: AuthUser;
}

export interface LoginInput {
  email: string;
  password: string;
  deviceName?: string;
}

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
}
