"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  CheckIcon as Check,
  ClockIcon as Clock,
  CropIcon as Crop,
  UploadSimpleIcon as UploadSimple,
  MagnifyingGlassIcon as Search,
  SparkleIcon as Sparkle,
  SpeakerHighIcon as SpeakerHigh,
  SquaresFourIcon as SquaresFour,
} from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { PricingIcon } from "@/components/sidebar/pricing-icon";
import type { ModelInputKind, ModelOption } from "@/components/studio/types";
import {
  featuredModels,
  filterModels,
  formatDurationRange,
  formatRate,
  groupModelsByVendor,
} from "@/components/studio/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { SearchInput } from "@/ui/search-input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/ui/tooltip";
import { MODEL_BADGE_TONES, MODEL_PICKER_COPY } from "./constants";
import { ModelLogo } from "./model-logo";
import { ModelMark } from "./model-mark";

type ModelPickerVariant = "list" | "detailed";

type ModelPickerProps = {
  models: readonly ModelOption[];
  value: string;
  onChange: (id: string) => void;
  children: ReactNode;
  footer?: ReactNode;
  variant?: ModelPickerVariant;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  className?: string;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
};

const FEATURED = "featured";
const ALL = "all";
const DETAILS_PANE = "hidden w-[22rem] shrink-0 flex-col overflow-hidden border-l border-border xl:flex";

export function ModelPicker({
  models,
  value,
  onChange,
  children,
  footer,
  variant = "list",
  side = "right",
  align = "start",
  className,
  isUnavailable,
  unavailableTooltip,
}: ModelPickerProps) {
  const [open, setOpen] = useState(false);
  const select = (id: string) => {
    const model = models.find((item) => item.id === id);

    if (model && isUnavailable?.(model)) return;

    onChange(id);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={8}
        collisionPadding={8}
        aria-label={MODEL_PICKER_COPY.dialogLabel}
        className={cn(
          "max-w-[var(--radix-popover-content-available-width)] overflow-hidden p-0",
          variant === "detailed" ? "w-[48rem]" : "w-[22rem]",
          className,
        )}
      >
        {variant === "detailed" ? (
          <DetailedPicker
            models={models}
            value={value}
            footer={footer}
            isUnavailable={isUnavailable}
            unavailableTooltip={unavailableTooltip}
            onSelect={select}
          />
        ) : (
          <ListPicker
            models={models}
            value={value}
            footer={footer}
            isUnavailable={isUnavailable}
            unavailableTooltip={unavailableTooltip}
            onSelect={select}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

function ListPicker({
  models,
  value,
  footer,
  isUnavailable,
  unavailableTooltip,
  onSelect,
}: {
  models: readonly ModelOption[];
  value: string;
  footer?: ReactNode;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
  onSelect: (id: string) => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const featured = useMemo(() => featuredModels(models), [models]);
  const featuredIds = useMemo(() => new Set(featured.map((model) => model.id)), [featured]);
  const rest = useMemo(() => models.filter((model) => !featuredIds.has(model.id)), [models, featuredIds]);
  const results = useMemo(() => (searching ? filterModels(models, query) : []), [models, query, searching]);

  useSearchFocus(searchRef);

  return (
    <div className="flex max-h-[30rem] flex-col text-xs">
      <div className="border-b border-border p-2">
        <SearchInput
          value={query}
          onValueChange={setQuery}
          placeholder={MODEL_PICKER_COPY.searchPlaceholder}
          ariaLabel={MODEL_PICKER_COPY.searchLabel}
          inputRef={searchRef}
          className="w-full"
          inputClassName="bg-surface hover:bg-surface-hover focus-visible:bg-surface-hover"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {searching ? (
          results.length === 0 ? (
            <EmptyResults />
          ) : (
            <>
              <SectionLabel>{MODEL_PICKER_COPY.results}</SectionLabel>
              <ModelList
                models={results}
                value={value}
                isUnavailable={isUnavailable}
                unavailableTooltip={unavailableTooltip}
                onSelect={onSelect}
              />
            </>
          )
        ) : (
          <>
            <SectionLabel>{MODEL_PICKER_COPY.featured}</SectionLabel>
            <ModelList
              models={featured}
              value={value}
              isUnavailable={isUnavailable}
              unavailableTooltip={unavailableTooltip}
              onSelect={onSelect}
            />
            {rest.length > 0 ? (
              <SectionLabel className="mt-2.5 border-t border-border pt-2.5">{MODEL_PICKER_COPY.all}</SectionLabel>
            ) : null}
            {rest.length > 0 ? (
              <ModelList
                models={rest}
                value={value}
                isUnavailable={isUnavailable}
                unavailableTooltip={unavailableTooltip}
                onSelect={onSelect}
              />
            ) : null}
          </>
        )}
      </div>

      {footer ? <div className="border-t border-border p-1.5">{footer}</div> : null}
    </div>
  );
}

function ModelList({
  models,
  value,
  isUnavailable,
  unavailableTooltip,
  onSelect,
}: {
  models: readonly ModelOption[];
  value: string;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-1">
      {models.map((model) => (
        <ModelRow
          key={model.id}
          model={model}
          selected={model.id === value}
          unavailable={isUnavailable?.(model)}
          unavailableTooltip={unavailableTooltip?.(model)}
          onSelect={onSelect}
          plainMark
        />
      ))}
    </div>
  );
}

function EmptyResults() {
  return (
    <div className="grid place-items-center px-4 py-10 text-center">
      <Search weight="bold" className="size-5 text-muted-foreground/60" />
      <p className="mt-2 font-medium text-foreground">{MODEL_PICKER_COPY.noResults}</p>
      <p className="mt-1 text-muted-foreground">{MODEL_PICKER_COPY.noResultsBody}</p>
    </div>
  );
}

function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "px-2 pb-1 pt-2 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}

function useSearchFocus(ref: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => ref.current?.focus());

    return () => window.cancelAnimationFrame(frame);
  }, [ref]);
}

function DetailedPicker({
  models,
  value,
  footer,
  isUnavailable,
  unavailableTooltip,
  onSelect,
}: {
  models: readonly ModelOption[];
  value: string;
  footer?: ReactNode;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
  onSelect: (id: string) => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const groups = useMemo(() => groupModelsByVendor(models, MODEL_PICKER_COPY.other), [models]);
  const [category, setCategory] = useState(() => {
    const selected = models.find((model) => model.id === value);
    const selectedGroup = selected
      ? groups.find((group) => group.models.some((model) => model.id === selected.id))
      : undefined;

    return selectedGroup?.key ?? FEATURED;
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [lastHoveredId, setLastHoveredId] = useState<string | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelLeave = () => {
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  };

  useSearchFocus(searchRef);

  const featured = useMemo(() => featuredModels(models), [models]);
  const searching = query.trim().length > 0;
  const results = useMemo(() => (searching ? filterModels(models, query) : []), [models, query, searching]);
  const group = groups.find((item) => item.key === category) ?? null;
  const showVendor = searching || category === FEATURED;
  const visible = searching
    ? results
    : category === FEATURED
      ? featured
      : category === ALL
        ? models
        : (group?.models ?? []);
  const selectedModel = models.find((model) => model.id === value) ?? null;
  const containsSelected = visible.some((model) => model.id === value);
  const hovered = hoveredId
    ? (visible.find((model) => model.id === hoveredId) ?? models.find((model) => model.id === hoveredId) ?? null)
    : null;
  const lastHovered = lastHoveredId ? (models.find((model) => model.id === lastHoveredId) ?? null) : null;
  const preview =
    hovered ?? (containsSelected ? selectedModel : (lastHovered ?? visible[0] ?? selectedModel ?? models[0] ?? null));

  const previewModel = (id: string) => {
    cancelLeave();
    setHoveredId(id);
    setLastHoveredId(id);
  };

  const clearPreview = (immediate = false) => {
    cancelLeave();
    if (immediate) {
      setHoveredId(null);
      return;
    }
    leaveTimer.current = setTimeout(() => {
      leaveTimer.current = null;
      setHoveredId(null);
    }, 120);
  };

  const chooseCategory = (key: string) => {
    cancelLeave();
    setCategory(key);
    setQuery("");
    setHoveredId(null);
  };

  useEffect(() => cancelLeave, []);

  const title = searching
    ? MODEL_PICKER_COPY.results
    : category === FEATURED
      ? MODEL_PICKER_COPY.featured
      : (group?.name ?? MODEL_PICKER_COPY.all);

  return (
    <div className="flex h-[36rem] max-h-[calc(100vh-6rem)] flex-col text-xs">
      <div className="border-b border-border p-3">
        <SearchInput
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            setHoveredId(null);
          }}
          placeholder={MODEL_PICKER_COPY.searchPlaceholder}
          ariaLabel={MODEL_PICKER_COPY.searchLabel}
          inputRef={searchRef}
          className="w-full"
          inputClassName="bg-surface hover:bg-surface-hover focus-visible:bg-surface-hover"
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <nav
          aria-label={MODEL_PICKER_COPY.groupsLabel}
          className="flex w-44 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-border p-3"
        >
          <CategoryButton
            active={!searching && category === FEATURED}
            icon={<Sparkle weight="fill" className="size-3.5 text-brand" />}
            label={MODEL_PICKER_COPY.featured}
            count={featured.length}
            onClick={() => chooseCategory(FEATURED)}
          />
          <CategoryButton
            active={!searching && category === ALL}
            icon={<SquaresFour weight="bold" className="size-3.5" />}
            label={MODEL_PICKER_COPY.all}
            count={models.length}
            onClick={() => chooseCategory(ALL)}
          />
          <p className="px-3 pb-1.5 pt-4 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
            {MODEL_PICKER_COPY.vendors}
          </p>
          {groups.map((item) => (
            <CategoryButton
              key={item.key}
              active={!searching && category === item.key}
              icon={<ModelLogo vendor={item.models[0]?.vendor ?? null} />}
              label={item.name}
              count={item.models.length}
              onClick={() => chooseCategory(item.key)}
            />
          ))}
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto p-3" onPointerLeave={() => clearPreview(true)}>
            {searching || category !== ALL ? (
              <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  {!searching && group ? (
                    <ModelLogo vendor={group.models[0]?.vendor ?? null} className="size-3.5" />
                  ) : null}
                  <p className="truncate text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
                    {title}
                  </p>
                </span>
                <span className="tabular-nums text-[0.625rem] text-muted-foreground/60">{visible.length}</span>
              </div>
            ) : null}
            {visible.length === 0 ? (
              <EmptyResults />
            ) : searching || category !== ALL ? (
              <div className="space-y-1.5">
                {visible.map((model) => (
                  <ModelRow
                    key={model.id}
                    model={model}
                    selected={model.id === value}
                    unavailable={isUnavailable?.(model)}
                    unavailableTooltip={unavailableTooltip?.(model)}
                    detailed={category === FEATURED || searching}
                    showVendor={showVendor}
                    minimal
                    onPreview={previewModel}
                    onPreviewEnd={() => clearPreview()}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            ) : (
              groups.map((item) => (
                <div key={item.key} className="mb-3 last:mb-0">
                  <p className="flex items-center gap-1.5 px-3 pb-1.5 pt-1 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
                    <ModelLogo vendor={item.models[0]?.vendor ?? null} className="size-3.5" />
                    {item.name}
                  </p>
                  <div className="space-y-1.5">
                    {item.models.map((model) => (
                      <ModelRow
                        key={model.id}
                        model={model}
                        selected={model.id === value}
                        unavailable={isUnavailable?.(model)}
                        unavailableTooltip={unavailableTooltip?.(model)}
                        showVendor={showVendor}
                        minimal
                        onPreview={previewModel}
                        onPreviewEnd={() => clearPreview()}
                        onSelect={onSelect}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {preview ? <ModelDetails model={preview} /> : null}
        </div>
      </div>

      {footer ? <div className="border-t border-border p-2.5">{footer}</div> : null}
    </div>
  );
}

function CategoryButton({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs outline-none transition-colors focus-visible:bg-surface-hover",
        active
          ? "bg-surface-hover font-semibold text-foreground"
          : "text-muted-foreground hover:bg-surface-hover hover:text-foreground",
      )}
    >
      <span className="grid size-4 shrink-0 place-items-center">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count === undefined ? null : (
        <span className="shrink-0 text-[0.6875rem] tabular-nums text-muted-foreground/60">{count}</span>
      )}
    </button>
  );
}

function ModelRow({
  model,
  selected,
  unavailable = false,
  unavailableTooltip,
  detailed = false,
  showVendor = true,
  minimal = false,
  plainMark = false,
  onPreview,
  onPreviewEnd,
  onSelect,
}: {
  model: ModelOption;
  selected: boolean;
  unavailable?: boolean;
  unavailableTooltip?: string;
  detailed?: boolean;
  showVendor?: boolean;
  minimal?: boolean;
  plainMark?: boolean;
  onPreview?: (id: string) => void;
  onPreviewEnd?: () => void;
  onSelect: (id: string) => void;
}) {
  const row = (
    <button
      type="button"
      disabled={unavailable}
      aria-pressed={selected}
      onClick={() => onSelect(model.id)}
      onPointerEnter={!unavailable && onPreview ? () => onPreview(model.id) : undefined}
      onPointerOut={
        !unavailable && onPreviewEnd
          ? (event) => {
              if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
              onPreviewEnd();
            }
          : undefined
      }
      onFocus={!unavailable && onPreview ? () => onPreview(model.id) : undefined}
      className={cn(
        "group/model flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left outline-none transition-colors",
        unavailable ? "cursor-not-allowed opacity-60" : "hover:bg-surface-hover focus-visible:bg-surface-hover",
        selected && !unavailable && "bg-surface-hover",
      )}
    >
      {minimal ? (
        <span className="contents xl:hidden">
          <ModelMark vendor={model.vendor} size={detailed ? "lg" : "md"} plain={plainMark} />
        </span>
      ) : (
        <ModelMark vendor={model.vendor} size={detailed ? "lg" : "md"} plain={plainMark} />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <span
            className={cn(
              "truncate text-xs",
              selected
                ? "font-semibold text-foreground"
                : cn("font-medium text-muted-foreground", !unavailable && "group-hover/model:text-foreground"),
            )}
          >
            {model.displayName}
          </span>
          {model.badge ? <ModelBadge label={model.badge} /> : null}
          {unavailable ? <ModelBadge label={MODEL_PICKER_COPY.unavailable} /> : null}
          {selected ? <Check weight="bold" className="size-3.5 shrink-0 text-brand" /> : null}
        </span>
        {showVendor ? (
          <span className={cn("truncate text-[0.6875rem] text-muted-foreground", minimal && "xl:hidden")}>
            {model.vendor?.name ?? MODEL_PICKER_COPY.other}
          </span>
        ) : null}
        {detailed ? (
          <span className="flex flex-col gap-0.5 xl:hidden">
            <span className="mt-0.5 leading-relaxed text-muted-foreground">{model.summary}</span>
            <span className="mt-1 flex flex-wrap gap-1">
              {model.capabilities.resolutions.slice(0, 3).map((resolution) => (
                <span
                  key={resolution}
                  className="rounded-sm border border-border px-1 py-px text-[0.625rem] text-muted-foreground"
                >
                  {resolution}
                </span>
              ))}
              {model.capabilities.modes.includes("video") && model.capabilities.durationsSeconds.length > 0 ? (
                <span className="rounded-sm border border-border px-1 py-px text-[0.625rem] text-muted-foreground">
                  {formatDurationRange(model.capabilities.durationsSeconds)}
                </span>
              ) : null}
              {model.capabilities.audio ? (
                <span className="rounded-sm border border-border px-1 py-px text-[0.625rem] text-muted-foreground">
                  {MODEL_PICKER_COPY.nativeAudio}
                </span>
              ) : null}
            </span>
          </span>
        ) : null}
      </span>
      <span className={cn("shrink-0 text-xs font-medium tabular-nums text-muted-foreground", minimal && "xl:hidden")}>
        {formatRate(model)}
      </span>
    </button>
  );

  if (!unavailable || !unavailableTooltip) return row;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="block cursor-not-allowed">{row}</span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {unavailableTooltip}
      </TooltipContent>
    </Tooltip>
  );
}

function ModelBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-[0.625rem] leading-none font-medium",
        MODEL_BADGE_TONES[label] ?? MODEL_BADGE_TONES.Soon,
      )}
    >
      {label}
    </span>
  );
}

function ModelDetails({ model }: { model: ModelOption }) {
  const caps = model.capabilities;
  const resolutions = caps.resolutions.filter((resolution) => resolution !== "Original");
  const aspectRatios = caps.aspectRatios.filter((ratio) => ratio !== "Original");

  return (
    <aside aria-label={MODEL_PICKER_COPY.detailsLabel} className={DETAILS_PANE}>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="flex min-w-0 items-center gap-3">
          <ModelMark vendor={model.vendor} size="lg" />
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground">{model.displayName}</span>
              {model.badge ? <ModelBadge label={model.badge} /> : null}
            </p>
            <p className="truncate text-[0.6875rem] uppercase tracking-[0.14em] text-muted-foreground/80">
              {model.vendor?.name ?? MODEL_PICKER_COPY.other}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          {model.priceVaries ? "From " : null}
          <span className="text-xs font-medium tabular-nums text-foreground">{formatRate(model)}</span>
        </p>

        <p className="mt-4 text-xs leading-relaxed break-words text-muted-foreground">{model.summary}</p>

        <p className="mt-5 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
          {MODEL_PICKER_COPY.capabilities}
        </p>
        <dl className="mt-3 space-y-3.5">
          {caps.durationsSeconds.length > 0 ? (
            <Spec
              icon={<Clock weight="bold" className="size-3.5" />}
              label={MODEL_PICKER_COPY.duration}
              value={formatDurationRange(caps.durationsSeconds)}
            />
          ) : null}
          <Spec
            icon={<SpeakerHigh weight="bold" className="size-3.5" />}
            label={MODEL_PICKER_COPY.audio}
            value={caps.audio ? MODEL_PICKER_COPY.nativeAudio : MODEL_PICKER_COPY.silent}
          />
          {resolutions.length > 0 ? (
            <Spec
              icon={<PricingIcon weight="bold" className="size-3.5 text-current" />}
              label={MODEL_PICKER_COPY.resolutions}
              value={resolutions.join(" ")}
            />
          ) : null}
          {aspectRatios.length > 0 ? (
            <Spec
              icon={<Crop weight="bold" className="size-3.5" />}
              label={MODEL_PICKER_COPY.aspectRatios}
              value={aspectRatios.join(" ")}
            />
          ) : null}
          <Spec
            icon={<UploadSimple weight="bold" className="size-3.5" />}
            label={MODEL_PICKER_COPY.inputs}
            value={caps.inputs.map((input) => inputLabel(input)).join(" ") || "—"}
          />
        </dl>
      </div>
    </aside>
  );
}

function Spec({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="flex items-center gap-1.5 text-[0.625rem] font-medium uppercase tracking-[0.14em] leading-none text-muted-foreground/70">
        {icon ? <span className="grid size-3.5 shrink-0 place-items-center">{icon}</span> : null}
        {label}
      </dt>
      <dd className="text-xs font-medium leading-snug text-foreground">{value}</dd>
    </div>
  );
}

function inputLabel(input: ModelInputKind) {
  return MODEL_PICKER_COPY.inputLabels[input];
}
