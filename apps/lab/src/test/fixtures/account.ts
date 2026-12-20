import type { Notification } from "@/components/nav/types";
import type { User } from "@/components/settings/types";
export const testNotifications: Notification[] = [
  {
    id: "ntf_1",
    generationId: "gen_1",
    type: "generation_succeeded",
    readAt: null,
    createdAt: "2026-11-13T14:32:00.000Z",
  },
  {
    id: "ntf_2",
    generationId: "gen_2",
    type: "generation_succeeded",
    readAt: "2026-11-13T14:20:00.000Z",
    createdAt: "2026-11-13T14:08:00.000Z",
  },
  {
    id: "ntf_3",
    generationId: "gen_3",
    type: "generation_failed",
    readAt: "2026-11-13T13:10:00.000Z",
    createdAt: "2026-11-13T13:03:00.000Z",
  },
];

export const testUser: User = {
  id: "usr_01",
  email: "arman@wildscape.ai",
  createdAt: "2026-08-14T09:00:00.000Z",
};
