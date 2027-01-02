import { query } from "./index";

export async function heartbeat(deployment: string) {
  await query(
    `insert into worker_heartbeats(deployment, last_seen) values ($1, now())
     on conflict (deployment) do update set last_seen = excluded.last_seen`,
    [deployment],
  );
}

export async function workerAvailable(deployment: string) {
  const rows = await query(
    `select 1 from worker_heartbeats
     where deployment = $1 and last_seen > now() - interval '60 seconds'`,
    [deployment],
  );

  return rows.length > 0;
}
