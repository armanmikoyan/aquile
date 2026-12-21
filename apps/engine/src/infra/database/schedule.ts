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
