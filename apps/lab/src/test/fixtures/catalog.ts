import type { ModelOption, Offering, QuoteResponse } from "@/lib/catalog/types";
import { toModelOption } from "@/lib/catalog/utils";

type Rules = Offering["price"]["rules"];

const VIDEO_ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
const IMAGE_ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4"];
const AUDIO_FORMATS = ["MP3", "WAV"];

const NO_RULES: Rules = { tiers: [], resolutionMultipliers: {}, audioMultiplier: 1, discountPercent: 0 };
const EXAMPLE_VIDEO_SECONDS = 6;

const VIDEO_TASKS = [
  "text_to_video",
  "video_to_video",
  "image_to_video",
  "first_last_frame",
  "reference_image",
] as const;
const IMAGE_TASKS = ["text_to_image", "image_to_image", "reference_image"] as const;
const AUDIO_SPEECH_TASKS = ["text_to_speech"] as const;
const AUDIO_MUSIC_TASKS = ["text_to_music"] as const;

const VIDEO_SLOTS = [
  { role: "first_frame" as const, kind: "image" as const, min: 1, max: 1 },
  { role: "last_frame" as const, kind: "image" as const, min: 0, max: 1 },
  { role: "reference_image" as const, kind: "image" as const, min: 1, max: 9 },
  { role: "source_video" as const, kind: "video" as const, min: 1, max: 1 },
];
const IMAGE_SLOTS = [{ role: "reference_image" as const, kind: "image" as const, min: 1, max: 9 }];
const AUDIO_SLOTS: never[] = [];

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
        inputs: [],
        resolutions: AUDIO_FORMATS,
        durationsSeconds: [5, 10, 15, 30],
        aspectRatios: ["1:1"],
        audio: false,
        tasks: [...AUDIO_SPEECH_TASKS],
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
