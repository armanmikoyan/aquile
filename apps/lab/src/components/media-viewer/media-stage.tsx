"use client";

import Image from "next/image";
import { useState } from "react";
import { MediaAudio } from "./media-audio";
import { MediaVideo } from "./media-video";
import type { MediaStageProps } from "./types";

function ImageStage({ item }: MediaStageProps) {
  const [src, setSrc] = useState(item.src);

  return (
    <Image
      src={src}
      alt={item.title}
      fill
      priority
      sizes="(min-width: 1024px) 70vw, 100vw"
      unoptimized
      onError={() => {
        if (item.fallbackSrc && src !== item.fallbackSrc) setSrc(item.fallbackSrc);
      }}
      className="z-10 object-contain max-lg:object-cover lg:p-8"
    />
  );
}

export function MediaStage({ item }: MediaStageProps) {
  return (
    <div className="relative flex size-full min-h-0 min-w-0 items-center justify-center overflow-hidden">
      {item.kind === "video" ? <MediaVideo item={item} /> : null}
      {item.kind === "image" ? <ImageStage item={item} /> : null}
      {item.kind === "audio" ? <MediaAudio item={item} /> : null}
    </div>
  );
}
