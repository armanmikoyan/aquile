import type { ReactNode } from "react";
import { Settings } from "@/components/settings";

export default function Layout({ children }: { children: ReactNode }) {
  return <Settings>{children}</Settings>;
}
