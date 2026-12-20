export type OAuthCookie = {
  codeVerifier: string;
  flowId: string | null;
  next: string;
};

export type OAuthRouteContext = {
  params: Promise<{ provider: string }>;
};
