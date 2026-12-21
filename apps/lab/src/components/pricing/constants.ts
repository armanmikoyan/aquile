import type { GenerationKind, ModelFilter, TopUpPack } from "./types";

export const DEFAULT_TOP_UP_PACKS: TopUpPack[] = [
  { id: "five", price: 5, note: "A few shots", accent: "#66fcfc" },
  { id: "fifty", price: 50, note: "Viral reels every day", accent: "#00fafa", popular: true },
  { id: "two-fifty", price: 250, note: "Ad campaign", accent: "#00e0e0" },
  { id: "thousand", price: 1000, note: "Full production", accent: "#00c8c8" },
  { id: "five-thousand", price: 5000, note: "Full movie", accent: "#22d3ee" },
  { id: "ten-thousand", price: 10000, note: "Billionaire era", accent: "#38bdf8" },
];

export const PRICING_POINTS = ["No monthly fee", "Balance never expires", "Commercial use"];

export const PRICING_COPY = {
  hero: {
    titleBefore: "Every ",
    titleAccent: "second",
    titleAfter: " at the model's price",
    description:
      "Video is billed by the second in US dollars. Choose a model, check its rate, and know what a 5, 6 or 12 second shot costs before you generate.",
    primaryAction: "Open video studio",
    secondaryAction: "See model rates",
  },
  topUps: {
    title: "Top-ups",
    description:
      "Add any amount from $5. One-time payment, no recurring charge. The full top-up goes to your balance; a processing fee and applicable tax are added at checkout.",
    secure: "Secure checkout",
    select: "Select",
    popular: "Most popular",
    currency: "$",
    balance: "Added to your balance",
    neverExpires: "Never expires",
    topUp: "Top up $",
    videos: "videos",
    images: "images",
    capacityNote: "Capacity uses each model's starting price and rounds down to whole units.",
    custom: {
      name: "Custom top-up",
      description: "Drag the bar, use a preset, or step the amount.",
      calculatorTitle: "Top-up calculator",
      calculatorDescription: "Approximately how many videos or images your balance covers.",
      estimateLabel: "You get",
      modeLabel: "Mode",
      modelLabel: "Model",
      min: 5,
      max: 10000,
      step: 1,
      minMax: "From $5 to $10,000",
      video: "Video",
      image: "Image",
      topUp: "Top up",
      opening: "Opening checkout…",
      unavailable: "Checkout is unavailable right now. Please try again later.",
      invalidLink: "This payment link is invalid. Start a new top-up from Pricing.",
      checkoutError: "Checkout could not open. Please try again.",
      paymentFailed: "Payment failed. Check your payment details and try again.",
      confirming: "Confirming your top-up…",
      pending: "Your top-up is still pending. Check your transaction history before paying again.",
      unconfirmed: "We couldn’t confirm this top-up. Check your transaction history before paying again.",
      refunded: "This top-up was refunded or charged back. It no longer adds to your balance.",
      confirmed: "Top-up confirmed.",
      modalTitle: "Top up",
      confirmTitle: "Confirm payment method",
      confirmDescription: "Your balance updates once the payment is confirmed.",
      summaryTopUp: "Top-up",
      summaryFee: "Payment processing fee",
      summaryTax: "Tax",
      summaryTotal: "Total",
      amountLabel: "Custom top-up amount",
      decreaseAmount: "Decrease amount",
      increaseAmount: "Increase amount",
    },
  },
  rates: {
    titleBefore: "Model ",
    titleAccent: "rates",
    description:
      "Dollar prices for every model in the studio. Video is priced per second and images per image; higher resolutions and audio cost more.",
    unavailable: "Model rates are unavailable right now. Try again in a moment.",
    from: "From",
    volume: "Volume",
    action: "Open video studio",
    filterLabel: "Model type",
    all: "All models",
    video: "Video models",
    image: "Image models",
    videoLabel: "Video",
    imageLabel: "Image",
    perSecond: "/ second",
    perImage: "/ image",
    clipBefore: "per ",
    clipAfter: "-second clip",
    each: "each",
    audio: "Native audio",
    silent: "Silent",
  },
  faq: {
    title: "Common questions",
    description: "Billing, balance and generation answers.",
  },
};

export const PRICING_FAQS = [
  {
    question: "How does billing work?",
    answer:
      "Pay as you go in US dollars. Add funds whenever you need them; the full top-up goes to your balance, while a processing fee and applicable tax are added at checkout. Every video is charged by the second at the rate shown before you start.",
  },
  {
    question: "Is there a subscription?",
    answer:
      "No. Wildscape is pay as you go. Top up when you need to and spend the balance across image and video models at your own pace.",
  },
  {
    question: "Does my balance expire?",
    answer: "No. Your balance stays in your account until you use it, and it never expires.",
  },
  {
    question: "What happens if a generation fails?",
    answer:
      "The amount is held when a job starts and only charged when it completes. Failed generations are refunded automatically.",
  },
  {
    question: "Can I use the work commercially?",
    answer: "Yes. Every output you generate comes with a commercial license.",
  },
];

export const MODEL_FILTERS: { value: ModelFilter; label: string }[] = [
  { value: "all", label: PRICING_COPY.rates.all },
  { value: "video", label: PRICING_COPY.rates.video },
  { value: "image", label: PRICING_COPY.rates.image },
];

export const TOP_UP_MODES: { value: GenerationKind; label: string }[] = [
  { value: "video", label: PRICING_COPY.topUps.custom.video },
  { value: "image", label: PRICING_COPY.topUps.custom.image },
];

export const TOP_UP_CONFIRM_RETRY_DELAYS_MS = [250, 500, 1000, 1500, 2000, 3000, 4000, 5000, 8000];

export const TICK_HEIGHT = 16;
export const TICK_WIDTH = 3;
export const TICK_RADIUS = 4;
export const PITCH = 11;
export const FILL_MS = 150;
/** Taller than the resting tick so the swell has room to grow both ways. */
export const BOX_HEIGHT = 24;
export const POP_MS = 260;
export const POP_SCALE = 1.45;

export const FILLED = [0, 250, 250] as const;
export const EMPTY = [255, 255, 255] as const;
export const EMPTY_ALPHA = 0.2;
