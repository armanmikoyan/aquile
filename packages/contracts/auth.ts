export interface SessionUser {
  id: string;
  email: string | null;
  avatarUrl: string | null;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: SessionUser;
}

export interface OAuthStart {
  url: string;
  codeVerifier: string;
  flowId: string | null;
}

export type OAuthProvider = "google" | "github";

export interface RefreshSessionRequest {
  refreshToken: string;
}

export interface SessionResponse {
  user: SessionUser;
}
