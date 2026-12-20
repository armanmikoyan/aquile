"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";
import { CloudArrowUpIcon as UploadCloud } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { uploadAssetFile } from "./upload";
import { ASSETS_COPY } from "./constants";
import type { AssetsDropZoneProps } from "./types";

const ACCEPT =
  "image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/flac";

function carriesFiles(event: DragEvent<HTMLDivElement>): boolean {
  return Array.from(event.dataTransfer.types).includes("Files");
}

export function AssetsDropZone({ onUploaded }: AssetsDropZoneProps) {
  const router = useRouter();
  const loginHref = useLoginHref();
  const { user, loading: sessionLoading } = useSessionUser();
  const [uploading, setUploading] = useState(false);
  const uploadingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadFiles(files: File[]) {
    if (files.length === 0 || uploadingRef.current || sessionLoading) return;

    if (!user) {
      router.push(loginHref);
      return;
    }

    setError(null);
    uploadingRef.current = true;
    setUploading(true);

    let uploaded = false;
    let failure: string | null = null;

    try {
      for (const file of files) {
        try {
          const result = await uploadAssetFile(file);

          if (result.ok) {
            uploaded = true;
            onUploaded?.(result.item);
          } else {
            failure = result.message || ASSETS_COPY.uploadFailed;
          }
        } catch {
          failure = ASSETS_COPY.uploadFailed;
        }
      }
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }

    if (failure) setError(failure);
    if (uploaded) router.refresh();
  }

  return (
    <>
      <div
        onDragEnter={(event) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
          setDragging(false);
          void uploadFiles(Array.from(event.dataTransfer.files));
        }}
        className={cn(
          "mt-5 rounded-xl border border-dashed border-border bg-surface transition-colors hover:border-foreground/20 hover:bg-surface-hover",
          dragging && "border-ring bg-surface-hover",
          uploading && "cursor-wait opacity-70",
        )}
      >
        <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-inset text-muted-foreground">
            <UploadCloud weight="bold" className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-medium">
              {uploading ? ASSETS_COPY.uploading : ASSETS_COPY.dropTitle}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{ASSETS_COPY.dropHint}</span>
          </span>
          <input
            type="file"
            multiple
            accept={ACCEPT}
            disabled={uploading}
            className="hidden"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              void uploadFiles(files);
            }}
          />
        </label>
      </div>
      {error ? (
        <p role="alert" className="mt-2 px-1 text-xs leading-relaxed text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}
