import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthSubject } from "./types";

const usersMock = vi.hoisted(() => ({
  getById: vi.fn(),
  provision: vi.fn(),
  syncEmail: vi.fn(),
  syncAvatar: vi.fn(),
}));

const supabaseMock = vi.hoisted(() => ({
  verifyAccessToken: vi.fn(),
  sendOtpCode: vi.fn(),
  signInWithGoogleIdToken: vi.fn(),
  verifyOtpCode: vi.fn(),
  refreshSession: vi.fn(),
  signOut: vi.fn(),
  startOAuth: vi.fn(),
  exchangeCode: vi.fn(),
}));

vi.mock("@/modules/users", () => ({ users: usersMock }));
vi.mock("@/infra/supabase", () => supabaseMock);
vi.mock("@/infra/logger", () => ({ logger: { warn: vi.fn(), error: vi.fn() } }));

import * as service from "./service";

const subject: AuthSubject = { authSubject: "11111111-1111-4111-8111-111111111111", email: "arman@aquile.ai" };

describe("auth service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates sessions through the matching provider and resolves both profiles", async () => {
    const session = { user: { id: subject.authSubject, email: subject.email }, accessToken: "access" };
    usersMock.getById.mockResolvedValue({ ...session.user, avatarUrl: null });
    supabaseMock.verifyOtpCode.mockResolvedValueOnce(session);
    supabaseMock.signInWithGoogleIdToken.mockResolvedValueOnce(session);
    await service.createSession({ email: "test@example.com", token: "123456" });
    expect(supabaseMock.verifyOtpCode).toHaveBeenCalledWith("test@example.com", "123456");
    expect(supabaseMock.signInWithGoogleIdToken).not.toHaveBeenCalled();
    await service.createSession({ credential: "google", nonce: "nonce" });
    expect(supabaseMock.signInWithGoogleIdToken).toHaveBeenCalledWith("google", "nonce");
    expect(usersMock.getById).toHaveBeenCalledTimes(2);
  });

  it("shares only overlapping profile reads for the same subject", async () => {
    usersMock.getById.mockImplementation(async (id) => ({ id, email: subject.email, avatarUrl: null }));
    const other = { ...subject, authSubject: "other" };
    const profiles = await Promise.all([subject, subject, other].map(service.ensureUser));
    expect(profiles.map((p) => p.id)).toEqual([subject.authSubject, subject.authSubject, "other"]);
    expect(usersMock.getById).toHaveBeenCalledTimes(2);
    await service.ensureUser(subject);
    expect(usersMock.getById).toHaveBeenCalledTimes(3);
  });

  it("returns the stored profile", async () => {
    usersMock.getById.mockResolvedValue({
      id: subject.authSubject,
      email: subject.email,
      avatarUrl: null,
      createdAt: "2026-11-28T09:00:00.000Z",
    });

    await expect(service.ensureUser(subject)).resolves.toEqual({
      id: subject.authSubject,
      email: subject.email,
      avatarUrl: null,
    });
    expect(usersMock.provision).not.toHaveBeenCalled();
  });

  it("treats a profile that cannot be created because the identity is gone as unauthorized", async () => {
    usersMock.getById.mockResolvedValue(null);
    usersMock.provision.mockRejectedValue(
      Object.assign(new Error('insert or update on table "users" violates foreign key constraint'), {
        code: "23503",
      }),
    );

    await expect(service.ensureUser(subject)).rejects.toMatchObject({ status: 401 });
  });

  it("passes other provisioning failures through", async () => {
    usersMock.getById.mockResolvedValue(null);
    usersMock.provision.mockRejectedValue(new Error("database unavailable"));

    await expect(service.ensureUser(subject)).rejects.toThrow("database unavailable");
  });

  it("provisions a missing profile for a live identity", async () => {
    usersMock.getById.mockResolvedValue(null);
    usersMock.provision.mockResolvedValue({
      id: subject.authSubject,
      email: subject.email,
      avatarUrl: null,
      createdAt: "2026-11-28T09:00:00.000Z",
    });

    await expect(service.ensureUser(subject)).resolves.toEqual({
      id: subject.authSubject,
      email: subject.email,
      avatarUrl: null,
    });
  });
});

it("shares one concurrent token rotation and forgets the result once settled", async () => {
  supabaseMock.refreshSession.mockReset();
  const session = { user: { id: subject.authSubject }, refreshToken: "rotated" };
  usersMock.getById.mockResolvedValue({ ...session.user, avatarUrl: null });
  supabaseMock.refreshSession.mockResolvedValue(session);

  const first = service.refreshSession("original");
  const second = service.refreshSession("original");
  const other = service.refreshSession("other");

  expect(first).toBe(second);
  expect(first).not.toBe(other);
  await Promise.all([first, second, other]);
  expect(supabaseMock.refreshSession).toHaveBeenCalledTimes(2);

  supabaseMock.refreshSession.mockRejectedValueOnce(new Error("expired"));
  await expect(service.refreshSession("original")).rejects.toThrow("expired");
  await expect(service.refreshSession("original")).resolves.toMatchObject({ refreshToken: "rotated" });
});
