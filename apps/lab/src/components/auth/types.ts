import type { ReactNode } from "react";
import type { OAuthProvider } from "@aquile/contracts/auth";
import type { SessionUser } from "@aquile/contracts/auth";

export type SessionState = {
  user: SessionUser | null;
  loading: boolean;
  unavailable?: boolean;
  exhausted?: boolean;
};

export type SessionResponse = {
  user?: SessionUser | null;
};

export type ErrorMessageBody = {
  error?: unknown;
};

export type OAuthUrlResponse = {
  url?: unknown;
};

export type OAuthStartResult = { ok: true; url: string } | { ok: false; error: string };

export type ProviderIconProps = {
  provider: OAuthProvider;
  className?: string;
};

export type GoogleCredentialResponse = {
  credential?: string;
};

export type GoogleNonce = {
  nonce: string;
  hashedNonce: string;
};

export type GoogleAccountsId = {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    use_fedcm_for_prompt?: boolean;
    nonce?: string;
  }) => void;
  prompt: () => void;
  cancel: () => void;
};

export type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleAccountsId;
    };
  };
};

export type AuthGateProps = {
  children: ReactNode;
};
