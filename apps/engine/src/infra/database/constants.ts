export const POOL_MIN_CONNECTIONS = 0;
// Leave room for the 30s readiness probe to reuse a connection.
export const POOL_IDLE_TIMEOUT_MS = 45_000;
export const POOL_CONNECTION_TIMEOUT_MS = 5000;
