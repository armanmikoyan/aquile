import { vi } from "vitest";
const serverActions = vi.hoisted(() => ({ markNotificationRead: vi.fn(async () => undefined) }));

vi.mock("@/components/nav/actions", () => serverActions);

export const markNotificationReadMock = serverActions.markNotificationRead;
