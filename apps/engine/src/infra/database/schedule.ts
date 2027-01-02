import { query } from "./index";

/** One process wins each interval, even when a deployment starts multiple workers together. */
export async function claimSchedule(name: string, intervalMs: number) {
  const rows = await query(
    `insert into maintenance_schedule(name,next_run)
 values ($1,now()+$2*interval '1 millisecond')
 on conflict(name) do update set next_run=excluded.next_run
 where maintenance_schedule.next_run<=now() returning name`,
    [name, intervalMs],
  );
  return rows.length > 0;
}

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
