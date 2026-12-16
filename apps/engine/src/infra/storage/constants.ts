/**
 * The two private R2 buckets, by role. `assets` holds platform own files
 * (demo media); `user` holds what users upload or generate.
 */
export const STORAGE_BUCKETS = { static: "static", media: "media" } as const;

/** R2 ignores the region but the S3 signer needs one; `auto` is R2's value. */
export const R2_REGION = "auto";

/**
 * Headers a signed upload must send with exactly the signed value: the type
 * the engine accepted and the size it checked against the kind's limit.
 */
export const SIGNED_UPLOAD_HEADERS = new Set(["content-type", "content-length"]);

export const NOT_FOUND_STATUS = 404;
