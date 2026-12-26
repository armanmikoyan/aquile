"use client";
import { logoFilter } from "./logo-filters";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Skeleton } from "@/ui/skeleton";
import { cn } from "cn";

type Props = { vendor?: string; src: string; size: number; className: string; fallback: ReactNode };

export function ModelImage(props: Props) {
  return <Logo key={props.src} {...props} />;
}

function Logo({ vendor, src, size, className, fallback }: Props) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  if (status === "failed") return fallback;

  return (
    <span aria-hidden className={cn("relative inline-grid place-items-center", className)}>
      {status === "loading" && <Skeleton className="absolute inset-0 rounded-sm" />}
      <Image
        src={src}
        unoptimized={src.startsWith("https://assets.runware.ai/")}
        alt=""
        width={size}
        style={{ filter: logoFilter(vendor) }}
        height={size}
        className={cn("size-full object-contain", status === "loading" && "opacity-0")}
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("failed")}
      />
    </span>
  );
}
