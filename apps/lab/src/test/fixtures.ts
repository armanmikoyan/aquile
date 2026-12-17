import type { UsageTransaction } from "@/components/billing/types";
import type { MediaItem } from "@/components/media-card/types";
import type { Notification } from "@/components/nav/types";
import type { User } from "@/components/settings/types";
import type { ModelOption, Offering, QuoteResponse } from "@/components/studio/types";
import { toModelOption } from "@/components/studio/utils";

type Rules = Offering["price"]["rules"];

const VIDEO_ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
const IMAGE_ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4"];
const AUDIO_FORMATS = ["MP3", "WAV"];

const NO_RULES: Rules = { tiers: [], resolutionMultipliers: {}, audioMultiplier: 1, discountPercent: 0 };
const EXAMPLE_VIDEO_SECONDS = 6;

const VIDEO_TASKS = [
  "text_to_video",
  "video_to_video",
  "motion_control",
  "image_to_video",
  "first_last_frame",
  "reference_image",
] as const;
const IMAGE_TASKS = ["text_to_image", "image_to_image", "reference_image"] as const;
const AUDIO_VOICE_TASKS = ["text_to_speech", "voice_change"] as const;
const AUDIO_MUSIC_TASKS = ["text_to_music"] as const;

const VIDEO_SLOTS = [
  { role: "first_frame" as const, kind: "image" as const, min: 1, max: 1 },
  { role: "last_frame" as const, kind: "image" as const, min: 0, max: 1 },
  { role: "reference_image" as const, kind: "image" as const, min: 1, max: 9 },
  { role: "source_video" as const, kind: "video" as const, min: 1, max: 1 },
  { role: "reference_video" as const, kind: "video" as const, min: 1, max: 1 },
];
const IMAGE_SLOTS = [{ role: "reference_image" as const, kind: "image" as const, min: 1, max: 9 }];
const AUDIO_SLOTS = [{ role: "reference_audio" as const, kind: "audio" as const, min: 1, max: 3 }];

function price(
  unit: Offering["price"]["unit"],
  unitPriceMicros: number,
  rules: Partial<Rules> = {},
): Offering["price"] {
  const units = unit === "per_second" ? EXAMPLE_VIDEO_SECONDS : 1;

  return {
    unit,
    unitPriceMicros,
    rules: { ...NO_RULES, ...rules },
    example: { units, totalMicros: unitPriceMicros * units },
    currency: "USD",
  };
}

const AQUILE = { id: "aquile", name: "Aquile", logoUrl: null };
const BYTEDANCE = { id: "bytedance", name: "ByteDance", logoUrl: null };

export const testOfferings: Offering[] = [
  {
    model: {
      id: "5b0c4f0e-7d1a-4d0e-9c61-1f2a3b4c5d01",
      slug: "aquile-motion-2",
      name: "Aquile Motion 2",
      summary: "Native audio and longer takes for finished shots.",
      vendor: AQUILE,
      capabilities: {
        modes: ["video"],
        inputs: ["image", "video"],
        resolutions: ["720p", "1080p"],
        durationsSeconds: [4, 5, 6, 8, 12],
        aspectRatios: VIDEO_ASPECTS,
        audio: true,
        tasks: [...VIDEO_TASKS],
        inputSlots: VIDEO_SLOTS,
      },
    },
    price: price("per_second", 85_000, { resolutionMultipliers: { "1080p": 1.5 } }),
  },
  {
    model: {
      id: "5b0c4f0e-7d1a-4d0e-9c61-1f2a3b4c5d02",
      slug: "seedance",
      name: "Seedance",
      summary: "Natural motion and strong prompt adherence.",
      vendor: BYTEDANCE,
      capabilities: {
        modes: ["video"],
        inputs: ["image", "video"],
        resolutions: ["1080p"],
        durationsSeconds: [5, 6, 10],
        aspectRatios: ["16:9", "9:16", "1:1"],
        audio: false,
        tasks: [...VIDEO_TASKS],
        inputSlots: VIDEO_SLOTS,
      },
    },
    price: price("per_second", 90_000),
  },
  {
    model: {
      id: "5b0c4f0e-7d1a-4d0e-9c61-1f2a3b4c5d06",
      slug: "aquile-image-2",
      name: "Aquile Image 2",
      summary: "Everyday images at 1 megapixel.",
      vendor: AQUILE,
      capabilities: {
        modes: ["image"],
        inputs: ["image"],
        resolutions: ["1 MP"],
        durationsSeconds: [],
        aspectRatios: IMAGE_ASPECTS,
        audio: false,
        tasks: [...IMAGE_TASKS],
        inputSlots: IMAGE_SLOTS,
      },
    },
    price: price("per_image", 70_000, {
      tiers: [
        { minQuantity: 10, unitPriceMicros: 60_000 },
        { minQuantity: 50, unitPriceMicros: 50_000 },
      ],
    }),
  },
  {
    model: {
      id: "5b0c4f0e-7d1a-4d0e-9c61-1f2a3b4c5d07",
      slug: "aquile-image-pro",
      name: "Aquile Image Pro",
      summary: "Sharper 2 MP images for final frames.",
      vendor: null,
      capabilities: {
        modes: ["image"],
        inputs: ["image"],
        resolutions: ["2 MP"],
        durationsSeconds: [],
        aspectRatios: IMAGE_ASPECTS,
        audio: false,
        tasks: [...IMAGE_TASKS],
        inputSlots: IMAGE_SLOTS,
      },
    },
    price: price("per_image", 120_000),
  },
  {
    model: {
      id: "5b0c4f0e-7d1a-4d0e-9c61-1f2a3b4c5d03",
      slug: "aquile-voice",
      name: "Aquile Voice",
      summary: "Natural narration and character voices from a script.",
      vendor: AQUILE,
      capabilities: {
        modes: ["audio"],
        inputs: ["audio"],
        resolutions: AUDIO_FORMATS,
        durationsSeconds: [5, 10, 15, 30],
        aspectRatios: ["1:1"],
        audio: false,
        tasks: [...AUDIO_VOICE_TASKS],
        inputSlots: AUDIO_SLOTS,
      },
    },
    price: price("per_second", 18_000),
  },
  {
    model: {
      id: "5b0c4f0e-7d1a-4d0e-9c61-1f2a3b4c5d04",
      slug: "aquile-score",
      name: "Aquile Score",
      summary: "Original music and ambience scored to a scene.",
      vendor: AQUILE,
      capabilities: {
        modes: ["audio"],
        inputs: [],
        resolutions: AUDIO_FORMATS,
        durationsSeconds: [15, 30, 45, 60],
        aspectRatios: ["1:1"],
        audio: false,
        tasks: [...AUDIO_MUSIC_TASKS],
        inputSlots: [],
      },
    },
    price: price("per_second", 24_000),
  },
];

export const testModels: ModelOption[] = testOfferings.map(toModelOption);

export function testQuoteResponse(search: string): QuoteResponse | null {
  const params = new URLSearchParams(search);
  const offering = testOfferings.find((item) => item.model.id === params.get("modelId"));

  if (!offering) return null;

  const units = offering.price.unit === "per_second" ? Number(params.get("durationSeconds") ?? 0) : 1;

  return { quote: { totalMicros: offering.price.unitPriceMicros * units } };
}

const ASPECTS = ["16 / 9", "9 / 16", "21 / 9", "4 / 3", "3 / 4", "1 / 1"] as const;

export const testMediaItems: MediaItem[] = Array.from({ length: 14 }, (_, index) => {
  const isVideo = index % 2 === 0;
  const id = String(index + 1).padStart(2, "0");

  return {
    id,
    title: isVideo ? `Motion Clip ${id}` : `Image Frame ${id}`,
    prompt: `Directed scene ${id} in soft studio light`,
    kind: isVideo ? "video" : "image",
    category: isVideo ? "Fashion" : "Abstract",
    src: isVideo ? `https://r2.test/videos/${id}/preview.mp4` : `https://r2.test/images/${id}.png`,
    wallSrc: isVideo ? `https://r2.test/videos/${id}/preview-wall.mp4` : undefined,
    poster: isVideo ? `https://r2.test/videos/${id}/poster.jpg` : `https://r2.test/images/${id}.png`,
    aspect: ASPECTS[index % ASPECTS.length],
    model: isVideo ? "Aquile Motion 2" : "Aquile Image 2",
    cost: isVideo ? 0.51 : 0.07,
    duration: isVideo ? "0:15" : undefined,
    createdAt: "12 min ago",
  };
});

export const testWallColumns: MediaItem[][] = Array.from({ length: 5 }, (_, col) => [
  testMediaItems[(col * 2) % 6],
  testMediaItems[(col * 2 + 2) % 6],
  testMediaItems[(col * 2 + 4) % 6],
]);

export const testTransactions: UsageTransaction[] = [
  {
    id: "txn_1",
    kind: "video",
    title: "Generation charge",
    detail: "Video generation · 6s · 1080p",
    date: "Today, 14:32",
    amount: "−$0.51",
    status: "Completed",
  },
  {
    id: "txn_2",
    kind: "top-up",
    title: "Balance top-up",
    detail: "Account balance",
    date: "Oct 27, 09:12",
    amount: "+$25.00",
    status: "Paid",
  },
  {
    id: "txn_3",
    kind: "refund",
    title: "Failed generation refund",
    detail: "Generation · automatic refund",
    date: "Oct 26, 19:03",
    amount: "+$0.51",
    status: "Refunded",
  },
];

export const testNotifications: Notification[] = [
  {
    id: "ntf_1",
    generationId: "gen_1",
    type: "generation_succeeded",
    readAt: null,
    createdAt: "2026-11-13T14:32:00.000Z",
  },
  {
    id: "ntf_2",
    generationId: "gen_2",
    type: "generation_succeeded",
    readAt: "2026-11-13T14:20:00.000Z",
    createdAt: "2026-11-13T14:08:00.000Z",
  },
  {
    id: "ntf_3",
    generationId: "gen_3",
    type: "generation_failed",
    readAt: "2026-11-13T13:10:00.000Z",
    createdAt: "2026-11-13T13:03:00.000Z",
  },
];

export const testUser: User = {
  id: "usr_01",
  email: "arman@wildscape.ai",
  createdAt: "2026-08-14T09:00:00.000Z",
};
