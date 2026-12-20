import type { STORAGE_BUCKETS } from "./constants";

export type StorageBucket = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export interface ObjectLocation {
  bucket: StorageBucket;
  key: string;
}

export interface PutObjectInput extends ObjectLocation {
  body: Buffer;
  contentType: string;
}

export interface PresignPutObjectInput extends ObjectLocation {
  contentType: string;
  /** The upload must be exactly this many bytes, or R2 rejects the signature. */
  contentLength: number;
  expiresIn: number;
}

export interface PresignGetObjectInput extends ObjectLocation {
  expiresIn: number;
  /** Set to force a browser download with a suggested filename. */
  responseContentDisposition?: string;
}

/** What `HeadObject` reports about a stored object. */
export interface ObjectHead {
  contentLength: number;
  contentType: string | null;
}
