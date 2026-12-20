import { S3Client } from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteObject, headObject, presignGetObject, presignPutObject, publicObjectUrl, putObject } from ".";

const SIGNATURE_PARAMS = /^X-Amz-(Algorithm|Content-Sha256|Credential|Date|Expires|Signature|SignedHeaders)$|^x-id$/;

describe("storage", () => {
  beforeEach(() => {
    vi.stubEnv("R2_ACCOUNT_ID", "acct");
    vi.stubEnv("R2_ACCESS_KEY_ID", "test-key");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "test-secret");
    vi.stubEnv("R2_STATIC_BUCKET", "platform-static");
    vi.stubEnv("R2_MEDIA_BUCKET", "platform-media");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe("presignPutObject", () => {
    it("signs the exact type and size for the media bucket on the account's endpoint", async () => {
      const url = new URL(
        await presignPutObject({
          bucket: "media",
          key: "owner/asset.png",
          contentType: "image/png",
          contentLength: 2048,
          expiresIn: 900,
        }),
      );

      expect(url.host).toBe("acct.r2.cloudflarestorage.com");
      expect(url.pathname).toBe("/platform-media/owner/asset.png");
      expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
      expect(url.searchParams.get("X-Amz-Expires")).toBe("900");
    });

    it("adds no checksum a browser upload could not send", async () => {
      const url = new URL(
        await presignPutObject({
          bucket: "media",
          key: "owner/asset.png",
          contentType: "image/png",
          contentLength: 2048,
          expiresIn: 900,
        }),
      );

      expect([...url.searchParams.keys()].filter((name) => !SIGNATURE_PARAMS.test(name))).toEqual([]);
    });
  });

  describe("publicObjectUrl", () => {
    it("builds a permanent URL for a static object on the bucket's public domain", () => {
      vi.stubEnv("R2_STATIC_PUBLIC_URL", "https://static.test/");

      expect(publicObjectUrl({ bucket: "static", key: "site/videos/a b.mp4" })).toBe(
        "https://static.test/site/videos/a%20b.mp4",
      );
    });

    it("has none for a private bucket or before the static domain is set", () => {
      expect(publicObjectUrl({ bucket: "static", key: "site/a.png" })).toBeNull();

      vi.stubEnv("R2_STATIC_PUBLIC_URL", "https://static.test");
      expect(publicObjectUrl({ bucket: "media", key: "owner/a.png" })).toBeNull();
    });
  });

  describe("presignGetObject", () => {
    it("signs a short-lived read from the static bucket", async () => {
      const url = new URL(await presignGetObject({ bucket: "static", key: "site/a.mp4", expiresIn: 300 }));

      expect(url.pathname).toBe("/platform-static/site/a.mp4");
      expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
      expect(url.searchParams.has("response-content-disposition")).toBe(false);
    });

    it("signs a browser download with its suggested filename", async () => {
      const url = new URL(
        await presignGetObject({
          bucket: "media",
          key: "owner/asset.png",
          expiresIn: 300,
          responseContentDisposition: 'attachment; filename="wildscape-asset.png"',
        }),
      );

      expect(url.searchParams.get("response-content-disposition")).toBe('attachment; filename="wildscape-asset.png"');
    });
  });

  describe("headObject", () => {
    it("reports the stored size and type", async () => {
      vi.spyOn(S3Client.prototype, "send").mockResolvedValue({
        ContentLength: 4096,
        ContentType: "image/png",
      } as never);

      await expect(headObject({ bucket: "media", key: "owner/asset.png" })).resolves.toEqual({
        contentLength: 4096,
        contentType: "image/png",
      });
    });

    it("returns null for a missing object", async () => {
      vi.spyOn(S3Client.prototype, "send").mockRejectedValue(
        Object.assign(new Error("NotFound"), { $metadata: { httpStatusCode: 404 } }) as never,
      );

      await expect(headObject({ bucket: "media", key: "owner/missing.png" })).resolves.toBeNull();
    });

    it("surfaces any other failure", async () => {
      vi.spyOn(S3Client.prototype, "send").mockRejectedValue(
        Object.assign(new Error("Forbidden"), { $metadata: { httpStatusCode: 403 } }) as never,
      );

      await expect(headObject({ bucket: "media", key: "owner/asset.png" })).rejects.toThrow(
        "Storage could not head an object",
      );
    });
  });

  describe("putObject and deleteObject", () => {
    it("send to the resolved bucket name", async () => {
      const send = vi.spyOn(S3Client.prototype, "send").mockResolvedValue({} as never);

      await putObject({ bucket: "media", key: "owner/out.png", body: Buffer.from("x"), contentType: "image/png" });
      await deleteObject({ bucket: "static", key: "site/a.mp4" });

      const [put, remove] = send.mock.calls.map(([command]) => command.input as unknown as Record<string, unknown>);
      expect(put).toMatchObject({ Bucket: "platform-media", Key: "owner/out.png", ContentType: "image/png" });
      expect(remove).toEqual({ Bucket: "platform-static", Key: "site/a.mp4" });
    });

    it("wrap a failure with the action that failed", async () => {
      vi.spyOn(S3Client.prototype, "send").mockRejectedValue(new Error("boom") as never);

      await expect(
        putObject({ bucket: "media", key: "owner/out.png", body: Buffer.from("x"), contentType: "image/png" }),
      ).rejects.toThrow("Storage could not put an object");
    });
  });
});
