import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "@/infra/config";
import { R2_REGION, SIGNED_UPLOAD_HEADERS, STORAGE_BUCKETS } from "./constants";
import type {
  ObjectHead,
  ObjectLocation,
  PresignGetObjectInput,
  PresignPutObjectInput,
  PutObjectInput,
  StorageBucket,
} from "./types";
import { isNotFound, storageError } from "./utils";

let client: S3Client | undefined;

/** Cloudflare R2 through its S3 API; callers authorise before every call. */
function getClient(): S3Client {
  client ??= new S3Client({
    region: R2_REGION,
    endpoint: config.r2Endpoint(),
    // One host for both buckets (`<endpoint>/<bucket>/<key>`), so CORS and
    // image allowlists name a single origin.
    forcePathStyle: true,
    credentials: { accessKeyId: config.r2AccessKeyId(), secretAccessKey: config.r2SecretAccessKey() },
    // The SDK's default CRC32 checksums would be signed into presigned URLs,
    // and a browser upload cannot send them.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  return client;
}

function bucketName(bucket: StorageBucket): string {
  return bucket === STORAGE_BUCKETS.static ? config.r2StaticBucket() : config.r2MediaBucket();
}

/** Write a file the server already holds, such as a generation output. */
export async function putObject({ bucket, key, body, contentType }: PutObjectInput): Promise<void> {
  try {
    await getClient().send(
      new PutObjectCommand({ Bucket: bucketName(bucket), Key: key, Body: body, ContentType: contentType }),
    );
  } catch (error) {
    throw storageError("put an object", error);
  }
}

/** The stored object's real size and type, or `null` when nothing is there. */
export async function headObject({ bucket, key }: ObjectLocation): Promise<ObjectHead | null> {
  try {
    const head = await getClient().send(new HeadObjectCommand({ Bucket: bucketName(bucket), Key: key }));

    return { contentLength: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
  } catch (error) {
    if (isNotFound(error)) return null;

    throw storageError("head an object", error);
  }
}

/** The object's bytes and stored type, or `null` when nothing is there. */
export async function getObject(
  { bucket, key }: ObjectLocation,
  maxBytes?: number,
): Promise<{ body: Uint8Array; contentType: string | null } | null> {
  try {
    const object = await getClient().send(
      new GetObjectCommand({
        Bucket: bucketName(bucket),
        Key: key,
        ...(maxBytes ? { Range: `bytes=0-${maxBytes}` } : {}),
      }),
    );

    return {
      body: object.Body ? await object.Body.transformToByteArray() : new Uint8Array(),
      contentType: object.ContentType ?? null,
    };
  } catch (error) {
    if (isNotFound(error)) return null;

    throw storageError("get an object", error);
  }
}

/** Deleting a missing key succeeds, so callers can retry freely. */
export async function deleteObject({ bucket, key }: ObjectLocation): Promise<void> {
  try {
    await getClient().send(new DeleteObjectCommand({ Bucket: bucketName(bucket), Key: key }));
  } catch (error) {
    throw storageError("delete an object", error);
  }
}

/**
 * A URL the client `PUT`s the file to. Its type and exact size are signed,
 * so R2 itself rejects a different file than the one the engine accepted.
 */
export async function presignPutObject({
  bucket,
  key,
  contentType,
  contentLength,
  expiresIn,
}: PresignPutObjectInput): Promise<string> {
  try {
    return await getSignedUrl(
      getClient(),
      new PutObjectCommand({
        Bucket: bucketName(bucket),
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
      }),
      { expiresIn, signableHeaders: SIGNED_UPLOAD_HEADERS },
    );
  } catch (error) {
    throw storageError("presign a put", error);
  }
}

/**
 * The permanent public URL of a static object, or `null` when the static
 * bucket has no public domain or the object is in a private bucket. A URL that
 * never changes lets image optimisers, CDNs and browsers cache it for good.
 */
export function publicObjectUrl({ bucket, key }: ObjectLocation): string | null {
  const base = bucket === STORAGE_BUCKETS.static ? config.r2StaticPublicUrl() : null;

  if (!base) return null;

  return `${base.replace(/\/+$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

/** A short-lived read URL. Signing is local, so batches cost no round trips. */
export async function presignGetObject({
  bucket,
  key,
  expiresIn,
  responseContentDisposition,
}: PresignGetObjectInput): Promise<string> {
  try {
    return await getSignedUrl(
      getClient(),
      new GetObjectCommand({
        Bucket: bucketName(bucket),
        Key: key,
        ...(responseContentDisposition ? { ResponseContentDisposition: responseContentDisposition } : {}),
      }),
      { expiresIn },
    );
  } catch (error) {
    throw storageError("presign a get", error);
  }
}
