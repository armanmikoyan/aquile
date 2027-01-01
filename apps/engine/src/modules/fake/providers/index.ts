import { createRunwareProvider, type GenerationProvider } from "@/modules/generations";
import { FAKE_PROVIDER } from "./constants";
import { renderFakeOutput } from "./render";
import { asksToFail } from "./utils";

// Replace only the network. Use the real task builder, checkpoint, polls and download parser.
export const fakeProvider: GenerationProvider = {
  name: FAKE_PROVIDER.name,
  async run(job) {
    const readyAt = Date.now() + FAKE_PROVIDER.renderDelayMs;
    const url = "https://output.invalid/" + job.generationId;
    const send: typeof fetch = async (input, init) => {
      if (input === url) {
        const file = await renderFakeOutput(job);
        return new Response(new Uint8Array(file.body), { headers: { "content-type": file.contentType } });
      }
      const [task] = JSON.parse(String(init?.body));
      const row = { taskUUID: task.taskUUID, taskType: task.taskType };
      if (task.taskType !== "getResponse" || Date.now() < readyAt)
        return Response.json({ data: [{ ...row, status: "processing" }] });
      if (asksToFail(job.prompt))
        return Response.json({
          data: [{ ...row, status: "failed", error: { code: FAKE_PROVIDER.failureCode, retryable: false } }],
        });
      return Response.json({ data: [{ ...row, status: "success", [job.settings.mode + "URL"]: url }] });
    };
    return createRunwareProvider(() => "local", send).run(job);
  },
};
