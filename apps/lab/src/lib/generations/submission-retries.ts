type Retry = { payload: string; key: string };
const retryPrefix = "generation:";
const fallback = new Map<string, Map<string, string>>();

function readRetries(storageKey: string) {
  const retries = new Map<string, string>();

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
    // Older tabs stored a single unresolved request.
    const entries = Array.isArray(saved) ? saved : [saved];

    for (const entry of entries) {
      if (typeof entry?.payload === "string" && typeof entry.key === "string") {
        retries.set(entry.payload, entry.key);
      }
    }
  } catch {
    // Storage may be unavailable or contain a damaged entry.
  }

  return retries;
}

/** Keep unresolved requests separate even if responses arrive out of order. */
export function submissionRetry(owner: string, mode: string) {
  const storageKey = retryPrefix + owner + ":" + mode;
  const current = fallback.get(storageKey) ?? readRetries(storageKey);

  function persist(retries: Map<string, string>) {
    fallback.set(storageKey, retries);

    try {
      if (retries.size === 0) {
        sessionStorage.removeItem(storageKey);
      } else {
        const entries = Array.from(retries, ([payload, key]) => ({ payload, key }));
        sessionStorage.setItem(storageKey, JSON.stringify(entries));
      }

      fallback.delete(storageKey);
    } catch {
      // Retain the in-memory copy until storage is writable again.
    }
  }

  return {
    current,
    save({ payload, key }: Retry) {
      current.set(payload, key);
      persist(current);
    },
    resolve({ payload, key }: Retry) {
      // A different request may have completed since this one started.
      const latest = fallback.get(storageKey) ?? readRetries(storageKey);
      if (latest.get(payload) !== key) {
        return;
      }

      latest.delete(payload);
      persist(latest);
    },
  };
}

/** Discard prior prompts on an explicit sign-out or a switch to another account. */
export function clearSubmissionRetries(keepOwner?: string) {
  function shouldRemove(key: string) {
    if (!key.startsWith(retryPrefix)) return false;
    return !keepOwner || !key.startsWith(retryPrefix + keepOwner + ":");
  }

  for (const key of fallback.keys()) {
    if (shouldRemove(key)) fallback.delete(key);
  }

  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (key && shouldRemove(key)) sessionStorage.removeItem(key);
    }
  } catch {
    // The in-memory entries have already been cleared.
  }
}
