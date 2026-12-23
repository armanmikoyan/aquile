import {
  WaveformIcon as AudioLines,
  SquaresFourIcon as Blocks,
  CameraIcon as Camera,
  UserCircleIcon as CircleUserRound,
  FilmSlateIcon as Clapperboard,
  VinylRecordIcon as Disc3,
  FilmStripIcon as Film,
  ImageIcon,
  PencilSimpleIcon as PencilSimple,
  ArrowsOutIcon as ArrowsOut,
  SlidersHorizontalIcon as Sliders,
  CornersOutIcon as Maximize2,
  MicrophoneIcon as Mic,
  MusicNoteIcon as Music,
  ShapesIcon as Shapes,
  MagicWandIcon as WandSparkles,
  WavesIcon as Waves,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { MegaMenu } from "./types";

export const NAV_FEATURE_ICONS: Record<string, Icon> = {
  "audio-lines": AudioLines,
  blocks: Blocks,
  camera: Camera,
  "circle-user-round": CircleUserRound,
  clapperboard: Clapperboard,
  "disc-3": Disc3,
  film: Film,
  image: ImageIcon,
  "maximize-2": Maximize2,
  "arrows-out": ArrowsOut,
  mic: Mic,
  music: Music,
  pencil: PencilSimple,
  shapes: Shapes,
  sliders: Sliders,
  "wand-sparkles": WandSparkles,
  waves: Waves,
};

export const MEGA_MENUS: MegaMenu[] = [
  {
    key: "image",
    label: "Image",
    title: "Images with a point of view",
    description: "Art-direct a frame with references, precise ratios and production-ready detail.",
    href: "/create/image",
    cta: "Open image studio",
    features: [],
    models: [],
    previews: [],
  },
  {
    key: "video",
    label: "Video",
    title: "Shots that hold up in the edit",
    description: "Generate cinematic motion from an image or a prompt, then keep the good takes.",
    href: "/create/video",
    cta: "Open video studio",
    features: [],
    models: [],
    previews: [],
  },
  {
    key: "audio",
    label: "Audio",
    title: "Sound that carries the cut",
    description: "Generate voice, score and effects, then mix them into the scene.",
    href: "/create/audio",
    cta: "Open audio studio",
    features: [],
    models: [],
    previews: [],
  },
];

export const NOTIFICATIONS_COPY = {
  label: "Notifications",
  empty: "You're all caught up.",
};

export const NAV_COPY = {
  home: "Wildscape.ai home",
  brand: "Wildscape.ai",
  getStarted: "Get started",
  openNavigation: "Open navigation",
  tools: "Studio tools",
};

export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  generation_succeeded: "Generation ready",
  generation_failed: "Generation failed",
};

export const PANEL_MAX_WIDTH = 760;
export const PANEL_GUTTER = 8;
export const MENU_CLOSE_DELAY_MS = 110;
