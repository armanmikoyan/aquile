/** Keep a slow upstream read from holding a page open indefinitely. */
export const ENGINE_READ_TIMEOUT_MS = 8_000;

export const ENGINE_PATHS = {
  site: "/api/v1/site",
  offerings: "/api/v1/offerings",
  availability: "/api/v1/models/availability",
  quote: "/api/v1/pricing/quote",
  user: "/api/v1/users/me",
  balance: "/api/v1/billing/balance",
  transactions: "/api/v1/billing/transactions",
  topUps: "/api/v1/billing/top-ups",
  notifications: "/api/v1/notifications",
  media: "/api/v1/media",
  favorites: "/api/v1/favorites",
  generations: "/api/v1/generations",
};
