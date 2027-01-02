import { afterEach, expect, it } from "vitest";
import { submissionRetry, clearSubmissionRetries } from "./submission-retries";

afterEach(() => sessionStorage.clear());

it("retains A after B and resolves only the matching submission", () => {
  const a = { payload: "A", key: "first" };
  const b = { payload: "B", key: "second" };
  const first = submissionRetry("owner", "video");
  first.save(a);

  const second = submissionRetry("owner", "video");
  second.save(b);

  expect(submissionRetry("owner", "video").current.get("A")).toBe("first");
  expect(submissionRetry("other", "video").current.size).toBe(0);
  expect(submissionRetry("owner", "image").current.size).toBe(0);

  first.resolve(a);
  expect(submissionRetry("owner", "video").current.get("B")).toBe("second");
  second.resolve(b);
  expect(sessionStorage.length).toBe(0);
});

it("restores the previous single-key format and ignores stale responses", () => {
  const old = { payload: "A", key: "old" };
  sessionStorage.setItem("generation:owner:video", JSON.stringify(old));
  const retry = submissionRetry("owner", "video");
  expect(retry.current.get("A")).toBe("old");

  retry.save({ payload: "A", key: "new" });
  retry.resolve(old);
  expect(submissionRetry("owner", "video").current.get("A")).toBe("new");
});

it("clears other accounts without losing a same-account retry", () => {
  sessionStorage.setItem("unrelated", "keep");
  const retry = { payload: "A", key: "first" };
  submissionRetry("one", "video").save(retry);
  submissionRetry("two", "video").save(retry);

  clearSubmissionRetries("two");

  expect(submissionRetry("one", "video").current.size).toBe(0);
  expect(submissionRetry("two", "video").current.get("A")).toBe("first");

  clearSubmissionRetries();
  expect(sessionStorage.length).toBe(1);
  expect(sessionStorage.getItem("unrelated")).toBe("keep");
});
