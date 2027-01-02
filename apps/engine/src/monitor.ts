import { setTimeout as sleep } from "node:timers/promises";
import { required } from "@/infra/config/utils";
import { incidentCheck } from "@/infra/monitor";

const origin = required("ENGINE_ORIGIN");
const token = required("TELEGRAM_BOT_TOKEN");
const chatId = required("TELEGRAM_CHAT_ID");

async function notify(text: string) {
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) throw new Error("Alert delivery failed");
}

const checks = ["ready", "worker"].map((target) =>
  incidentCheck(
    target === "ready" ? "API" : target,
    async () => {
      const response = await fetch(new URL("/health/" + target, origin), {
        method: "HEAD",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    },
    notify,
  ),
);

while (true) {
  await Promise.all(
    checks.map(async (check) => {
      // Never log fetch errors that might contain the bot token.
      await check().catch(() => console.error("Alert delivery failed"));
    }),
  );
  await sleep(15000);
}
