import {
  CreditCardIcon as CreditCard,
  GaugeIcon as Gauge,
  UserCircleIcon as UserRound,
} from "@phosphor-icons/react/ssr";
import type { SettingsTab } from "./types";

export const SETTINGS_NAV: {
  key: SettingsTab;
  label: string;
  href: string;
  icon: typeof UserRound;
}[] = [
  {
    key: "account",
    label: "Account",
    href: "/settings/account",
    icon: UserRound,
  },
  {
    key: "billing",
    label: "Billing",
    href: "/settings/billing",
    icon: CreditCard,
  },
  {
    key: "usage",
    label: "Usage",
    href: "/settings/usage",
    icon: Gauge,
  },
];

export const SETTINGS_COPY = {
  title: "Settings",
  description: "Your account, balance and generation settings.",
  account: {
    title: "Account",
    description: "The email used for sign-in.",
    email: "Email",
    emailHint: "Used for sign-in. Changed through your sign-in method.",
    userId: "User ID",
    createdAt: "Created",
    dateLocale: "en-US",
  },
};
