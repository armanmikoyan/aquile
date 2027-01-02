type Probe = () => Promise<boolean>;
type Notify = (message: string) => Promise<void>;

/** Debounce brief failures. A failed notification is retried on the next tick. */
export function incidentCheck(name: string, probe: Probe, notify: Notify) {
  let failures = 0;
  let reported = false;

  return async () => {
    const healthy = await probe().catch(() => false);
    failures = healthy ? 0 : failures + 1;
    const incident = failures >= 3;
    if (reported === incident) return;

    await notify(`Aquile ${name} ${incident ? "unavailable" : "recovered"}`);
    reported = incident;
  };
}
