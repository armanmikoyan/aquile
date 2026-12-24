import type { MediaKind } from "@/lib/media/types";
import type { TopUpPack } from "@/lib/site/types";
import type { ModelOption } from "@/lib/catalog/types";

export type { TopUpPack };

export type PaddleEnvironment = "sandbox" | "production";

export type GenerationKind = MediaKind;

export type ModelFilter = Extract<GenerationKind, "video" | "image" | "audio">;

export type RateSort = "featured" | "price-asc" | "price-desc" | "vendor";

export type PricingModelSet = {
  videoModels: ModelOption[];
  imageModels: ModelOption[];
  audioModels: ModelOption[];
};

export type PricingTopUpModelSet = Pick<PricingModelSet, "videoModels" | "imageModels">;

export type PricingModelsProps = {
  models?: ModelOption[];
  paddleClientToken?: string;
  paddleEnvironment?: PaddleEnvironment;
};

export type AmountControlProps = {
  amount: number;
  onAmountChange: (amount: number) => void;
};

export type PricingCustomTopUpProps = PricingTopUpModelSet &
  AmountControlProps & {
    paddleClientToken?: string;
    paddleEnvironment?: PaddleEnvironment;
  };

export type PricingTopUpAmountProps = AmountControlProps;

export type PricingTopUpEstimateProps = PricingTopUpModelSet & {
  amount: number;
  paddleClientToken?: string;
  paddleEnvironment?: PaddleEnvironment;
};

export type TopUpCheckoutResult =
  | { ok: true; transactionId: string; checkoutUrl: string; feeCents: number }
  | { ok: false; status: number; message: string };

export type TopUpConfirmResult = { ok: true; balance: number } | { ok: false; status: number; message: string };

export type ModelRow = {
  kind: GenerationKind;
  model: ModelOption;
};

export type SliderProps = {
  value: number;
  min: number;
  max: number;
  onValueChange: (value: number) => void;
  className?: string;
};

export type SegmentedSliderProps = SliderProps & {
  step: number;
  label: string;
  ticks?: number;
};

export type TickLayout = {
  width: number;
  ratio: number;
  snap: number;
};

export type PricingTopUpPacksProps = {
  packs: TopUpPack[];
  amount: number;
  onSelect: (amount: number) => void;
};

export type PricingTopUpPackProps = {
  pack: TopUpPack;
  selected: boolean;
  onSelect: () => void;
};

export type ModelRateRow = ModelRow & {
  resolution: string | null;
  rawResolution: string | null;
  unitPrice: number;
};

export type PricingModelRowProps = {
  row: ModelRateRow;
  isLast?: boolean;
};
