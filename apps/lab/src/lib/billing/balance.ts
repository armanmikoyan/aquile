import "server-only";
import type { Balance as EngineBalance } from "@aquile/contracts/billing";
import { microsToUSD } from "@/lib/billing/money";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export async function getBalance() {
  const data = await engineGet<{ balance: EngineBalance }>(ENGINE_PATHS.balance);
  const balance = data?.balance;

  if (!balance || !Number.isSafeInteger(balance.availableMicros) || !Number.isSafeInteger(balance.reservedMicros)) {
    return { available: 0, reserved: 0, unavailable: true };
  }

  return {
    available: microsToUSD(balance.availableMicros),
    reserved: microsToUSD(balance.reservedMicros),
    unavailable: false,
  };
}
