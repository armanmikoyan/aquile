"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SparkleIcon as Sparkle, SquaresFourIcon as SquaresFour } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import type { ModelOption } from "@/lib/catalog/types";
import { featuredModels, filterModels, groupModelsByVendor } from "@/lib/catalog/options";
import { SearchInput } from "@/ui/search-input";
import { MODEL_PICKER_COPY } from "./constants";
import { ModelLogo } from "./model-logo";
import { EmptyResults, useSearchFocus } from "./model-picker-shared";
import { ModelRow } from "./model-row";
import { ModelDetails } from "./model-details";

const FEATURED = "featured";
const ALL = "all";

export function DetailedPicker({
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
