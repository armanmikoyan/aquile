import "@/test/mocks/session";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMock } from "@/test/mocks/fetch";
import { routerMock, setPathname } from "@/test/mocks/navigation";
import { NAVIGATION_SETTLED_EVENT, NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";
import {
  SESSION_FRESH_MS,
  SIGNED_IN_EVENT,
  SIGNED_OUT_EVENT,
  SIGN_OUT_FAILED_EVENT,
  SIGN_OUT_MIN_MS,
} from "./constants";
import { onSessionVerified, retrySession, useLoginHref, useRequireAuth, useSessionUser, useSignOut } from "./hooks";
import { reloadPage, replacePage } from "./utils";

vi.mock("./utils", () => ({ reloadPage: vi.fn(), replacePage: vi.fn() }));

afterEach(() => {
  window.history.replaceState(null, "", "/");
  vi.mocked(reloadPage).mockClear();
  vi.mocked(replacePage).mockClear();
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const user = { id: "user-1", email: "arman@aquile.ai" };

describe("useSessionUser", () => {
  it("waits for an independent same-account check after repeated authorization failures", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const { result } = renderHook(() => useSessionUser());
    await waitFor(() => expect(result.current.user).toEqual(user));

    const resume = vi.fn();
    const wrongAccount = vi.fn();
    const stop = onSessionVerified("another-user", wrongAccount, false);
    onSessionVerified(user.id, resume, false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockResolvedValueOnce(json({ user }));
    act(() => retrySession());
    await waitFor(() => expect(resume).toHaveBeenCalledOnce());
    expect(wrongAccount).not.toHaveBeenCalled();
    stop();
  });

  it("clears the current account when another tab confirms sign-out", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const { result } = renderHook(() => useSessionUser());
    await waitFor(() => expect(result.current.user).toEqual(user));

    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "aquile:sign-out", newValue: "event" }));
    });

    expect(result.current.user).toBeNull();
    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it("loads the current user", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const { result } = renderHook(() => useSessionUser());

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.user).toEqual(user));
    expect(result.current.loading).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/session", expect.objectContaining({ cache: "no-store" }));
  });

  it("settles on no user for a signed-out response", async () => {
    const { result } = renderHook(() => useSessionUser());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it("stops automatic session checks after three retries", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementation(async () => json({}, 503));
      const { result, unmount } = renderHook(() => useSessionUser());
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);
      expect(result.current.exhausted).toBe(true);

      unmount();
      const remounted = renderHook(() => useSessionUser());
      await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("online"));
        await vi.advanceTimersByTimeAsync(60000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);

      fetchMock.mockResolvedValueOnce(json({ user }));
      await act(async () => {
        retrySession();
        retrySession();
      });
      expect(fetchMock).toHaveBeenCalledTimes(5);
      expect(remounted.result.current.user).toEqual(user);
    } finally {
      vi.useRealTimers();
    }
  });

  it("marks a failed check unavailable instead of signing out", async () => {
    fetchMock.mockResolvedValueOnce(json({ error: "Nope" }, 500));
    const { result } = renderHook(() => useSessionUser());

    await waitFor(() => expect(result.current.unavailable).toBe(true));
    expect(result.current.user).toBeNull();
  });

  it("rechecks an unavailable session when back online", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useSessionUser());

    await waitFor(() => expect(result.current.unavailable).toBe(true));
    fetchMock.mockResolvedValueOnce(json({ user }));
    act(() => window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(result.current.user).toEqual(user));
  });

  it("keeps the last known account when revalidation fails", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const { result } = renderHook(() => useRequireAuth());
    await waitFor(() => expect(result.current.user).toEqual(user));

    fetchMock.mockResolvedValueOnce(json({}, 503));
    await act(async () => {
      window.dispatchEvent(new Event(SIGNED_IN_EVENT));
    });
    expect(result.current.user).toEqual(user);
    expect(routerMock.replace).not.toHaveBeenCalled();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it.each([null, { id: "other" }])("discards mounted account data on an identity change to %j", async (next) => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const { result } = renderHook(() => useSessionUser());
    await waitFor(() => expect(result.current.user).toEqual(user));

    const cleared = vi.fn();
    window.addEventListener(SIGNED_OUT_EVENT, cleared, { once: true });
    fetchMock.mockResolvedValueOnce(json({ user: next }));
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(cleared).toHaveBeenCalledOnce();
    expect(reloadPage).toHaveBeenCalledOnce();
    expect(result.current.user).toBeNull();
  });

  it("shares one request between components that mount together", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const first = renderHook(() => useSessionUser());
    const second = renderHook(() => useSessionUser());

    await waitFor(() => {
      expect(first.result.current.user).toEqual(user);
      expect(second.result.current.user).toEqual(user);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reuses a fresh session for a later mount without another request", async () => {
    fetchMock.mockImplementation(async () => json({ user }));
    const first = renderHook(() => useSessionUser());

    await waitFor(() => expect(first.result.current.user).toEqual(user));
    first.unmount();

    const second = renderHook(() => useSessionUser());

    expect(second.result.current).toEqual({ user, loading: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("revalidates for a later mount once the session check is stale", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);
    fetchMock.mockImplementation(async () => json({ user }));
    const first = renderHook(() => useSessionUser());

    await waitFor(() => expect(first.result.current.user).toEqual(user));
    first.unmount();
    now.mockReturnValue(1_000 + SESSION_FRESH_MS);

    const second = renderHook(() => useSessionUser());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(second.result.current.user).toEqual(user);
    now.mockRestore();
  });

  it("retries a failed check on the next mount", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const first = renderHook(() => useSessionUser());

    await waitFor(() => expect(first.result.current.unavailable).toBe(true));
    first.unmount();
    fetchMock.mockResolvedValueOnce(json({ user }));

    const second = renderHook(() => useSessionUser());

    await waitFor(() => expect(second.result.current.user).toEqual(user));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("applies a sign-in that happened while nothing was mounted", async () => {
    const first = renderHook(() => useSessionUser());

    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();
    fetchMock.mockResolvedValueOnce(json({ user }));

    act(() => window.dispatchEvent(new Event(SIGNED_IN_EVENT)));
    const second = renderHook(() => useSessionUser());

    await waitFor(() => expect(second.result.current.user).toEqual(user));
  });

  it("revalidates when another sign-in flow completes", async () => {
    const { result } = renderHook(() => useSessionUser());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();

    fetchMock.mockResolvedValueOnce(json({ user }));

    act(() => window.dispatchEvent(new Event(SIGNED_IN_EVENT)));

    await waitFor(() => expect(result.current.user).toEqual(user));
    expect(reloadPage).toHaveBeenCalledOnce();
  });
});

describe("useSignOut", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("clears the session through the BFF and reloads a public page", async () => {
    setPathname("/assets");
    const { result } = renderHook(() => useSignOut());

    await act(async () => {
      await result.current.signOut();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/session", { method: "DELETE" });
    expect(routerMock.replace).not.toHaveBeenCalled();
    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it.each(["offline", "server", "unexpected 200"])("does not announce a failed logout (%s)", async (reason) => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    const { result } = renderHook(() => ({ auth: useSessionUser(), ...useSignOut() }));
    await waitFor(() => expect(result.current.auth.user).toEqual(user));
    const failed = vi.fn();
    const cleared = vi.fn();
    window.addEventListener(SIGN_OUT_FAILED_EVENT, failed, { once: true });
    window.addEventListener(SIGNED_OUT_EVENT, cleared);
    if (reason === "offline") fetchMock.mockRejectedValueOnce(new Error("offline"));
    else fetchMock.mockResolvedValueOnce(json({}, reason === "server" ? 503 : 200));

    await act(() => result.current.signOut());
    expect(result.current.pending).toBe(false);
    expect(result.current.auth.user).toEqual(user);
    expect(failed).toHaveBeenCalledOnce();
    expect(cleared).not.toHaveBeenCalled();
    expect(reloadPage).not.toHaveBeenCalled();
    window.removeEventListener(SIGNED_OUT_EVENT, cleared);
  });

  it("ignores a check that completes after local logout", async () => {
    let resolve!: (response: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((done) => (resolve = done)));
    const { result } = renderHook(() => ({ auth: useSessionUser(), ...useSignOut() }));

    await act(() => result.current.signOut());
    await act(async () => {
      resolve(json({ user }));
    });
    expect(result.current.auth).toEqual({ user: null, loading: false });
    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it("drives the navigation bar and holds it for a moment before settling", async () => {
    vi.useFakeTimers();
    setPathname("/assets");
    const events: string[] = [];
    const record = (event: Event) => events.push(event.type);
    window.addEventListener(NAVIGATION_START_EVENT, record);
    window.addEventListener(NAVIGATION_SETTLED_EVENT, record);

    const { result } = renderHook(() => useSignOut());

    await act(async () => {
      await result.current.signOut();
    });

    expect(events).toEqual([NAVIGATION_START_EVENT]);

    act(() => vi.advanceTimersByTime(SIGN_OUT_MIN_MS - 1));
    expect(events).toEqual([NAVIGATION_START_EVENT]);

    act(() => vi.advanceTimersByTime(1));
    expect(events).toEqual([NAVIGATION_START_EVENT, NAVIGATION_SETTLED_EVENT]);

    window.removeEventListener(NAVIGATION_START_EVENT, record);
    window.removeEventListener(NAVIGATION_SETTLED_EVENT, record);
    vi.useRealTimers();
  });

  it("lets a protected route's auth gate go home instead of login", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    setPathname("/settings/account");
    window.history.replaceState(null, "", "/settings/account");
    const { result } = renderHook(() => ({
      auth: useRequireAuth(),
      signOut: useSignOut(),
    }));

    await waitFor(() => expect(result.current.auth.user).toEqual(user));

    await act(async () => {
      await result.current.signOut.signOut();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/session", { method: "DELETE" });
    expect(replacePage).toHaveBeenCalledWith("/");
    expect(routerMock.replace).not.toHaveBeenCalled();
  });
});

describe("useLoginHref", () => {
  it("defers history updates until navigation finishes committing", async () => {
    const navigation = new EventTarget();
    const original = Object.getOwnPropertyDescriptor(window, "navigation");
    Object.defineProperty(window, "navigation", { configurable: true, value: navigation });
    try {
      setPathname("/assets");
      const { result } = renderHook(() => useLoginHref());
      act(() => {
        window.history.pushState(null, "", "/assets?q=tree");
        navigation.dispatchEvent(new Event("currententrychange"));
      });
      expect(result.current).toBe("/login?next=%2Fassets");
      await waitFor(() => expect(result.current).toBe("/login?next=%2Fassets%3Fq%3Dtree"));
    } finally {
      if (original) Object.defineProperty(window, "navigation", original);
      else Reflect.deleteProperty(window, "navigation");
    }
  });

  it("keeps filters and query-only navigation but excludes auth parameters and fragments", () => {
    setPathname("/assets");
    window.history.replaceState(null, "", "/assets?kinds=image&code=abc&token=secret#anchor");
    const { result } = renderHook(() => useLoginHref());
    expect(result.current).toBe("/login?next=%2Fassets%3Fkinds%3Dimage");
    act(() => {
      window.history.replaceState(null, "", "/assets?kinds=video");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current).toBe("/login?next=%2Fassets%3Fkinds%3Dvideo");
  });

  it("keeps the current page for the return trip", () => {
    setPathname("/assets");
    const { result } = renderHook(() => useLoginHref());

    expect(result.current).toBe("/login?next=%2Fassets");
  });
});

describe("useRequireAuth", () => {
  it("redirects a signed-out visitor to login", async () => {
    setPathname("/settings/account");
    const { result } = renderHook(() => useRequireAuth());

    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/login?next=%2Fsettings%2Faccount"));
    expect(result.current.user).toBeNull();
  });

  it("keeps a signed-in visitor in place", async () => {
    fetchMock.mockResolvedValueOnce(json({ user }));
    setPathname("/settings/account");
    const { result } = renderHook(() => useRequireAuth());

    await waitFor(() => expect(result.current.user).toEqual(user));
    expect(routerMock.replace).not.toHaveBeenCalled();
  });
});
