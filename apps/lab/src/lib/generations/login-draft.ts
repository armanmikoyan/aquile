import type { ExtractAtomValue } from "jotai";
import type { GenerationMode } from "@/lib/catalog/types";
import type { studioDraftAtom } from "./draft";

const LOGIN_DRAFT_KEY = "studio:login-draft:v1";
const LOGIN_DRAFT_TTL = 15 * 60_000;

type Destination = GenerationMode | "home";
type LoginDraft = Omit<ExtractAtomValue<typeof studioDraftAtom>, "modelId"> & {
  modelId?: string;
  destination: Destination;
  mode: GenerationMode;
  owner: string | null;
};

export function takeLoginDraft(destination: Destination, owner: string | null): LoginDraft | undefined {
  try {
    const raw = sessionStorage.getItem(LOGIN_DRAFT_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as LoginDraft & { expiresAt: number };
    const valid = saved?.expiresAt > Date.now() && (saved.owner === null || saved.owner === owner);
    if (valid && saved.destination !== destination) return;
    sessionStorage.removeItem(LOGIN_DRAFT_KEY);
    if (valid) return saved;
  } catch {
    // Storage may be disabled or contain an unreadable previous draft.
  }
}

/** Only IDs and roles may survive a redirect, never signed URLs. */
export function saveLoginDraft(draft: LoginDraft) {
  try {
    sessionStorage.setItem(
      LOGIN_DRAFT_KEY,
      JSON.stringify({
        ...draft,
        expiresAt: Date.now() + LOGIN_DRAFT_TTL,
        inputs: draft.destination === "home" ? [] : draft.inputs.map(({ assetId, role }) => ({ assetId, role })),
      }),
    );
  } catch {
    // Same-document login can still use the in-memory atoms.
  }
}
