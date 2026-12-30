import type { ReactNode } from "react";

export type User = {
  id: string;
  email: string | null;
  createdAt: string;
};

export type SettingsTab = "account" | "billing" | "usage";

export type SettingsProps = {
  children: ReactNode;
};

export type FieldProps = {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
};
