import { EventEmitter } from "node:events";
import { logger } from "@/infra/logger";

const bus = new EventEmitter();

/** A durable publisher can retry when there are no listeners or any delivery failed. */
export async function publish<T>(name: string, payload: T): Promise<boolean> {
  const listeners = bus.listeners(name);
  const results = await Promise.allSettled(
    listeners.map((listener) => Promise.resolve().then(() => listener(payload))),
  );
  for (const result of results) {
    if (result.status === "rejected") logger.error({ err: result.reason, event: name }, "Event handler failed");
  }
  return results.length > 0 && results.every((result) => result.status === "fulfilled");
}

/** Listen until the returned function is called. */
export function subscribe<T>(name: string, handler: (payload: T) => Promise<void> | void): () => void {
  bus.on(name, handler);

  return () => {
    bus.off(name, handler);
  };
}
