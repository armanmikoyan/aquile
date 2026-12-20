import "server-only";
import type { Balance as EngineBalance } from "@aquile/contracts/billing";
import { microsToUSD } from "@/lib/billing/money";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export async function getBalance() {
  const data = await engineGet<{ balance: EngineBalance }>(ENGINE_PATHS.balance);

  return {
    available: microsToUSD(data?.balance.availableMicros ?? 0),
    reserved: microsToUSD(data?.balance.reservedMicros ?? 0),
  };
}
