"use client";
import { SheetHandle } from "@/ui/sheet-handle";

import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MediaPoster } from "@/components/media-poster";
import { useMobile } from "@/hooks/use-mobile";
import { Textarea } from "@/ui/textarea";
import { cn } from "cn";
import { STUDIO_COPY } from "./constants";
import { StudioFieldBadge } from "./studio-field-badge";
import { REFERENCE_MENTION_CLASS, StudioReferencePreview, useReferenceHover } from "./studio-reference-preview";
import { referenceEntries, slotLabel, splitPromptReferences, type StudioReference } from "./utils";
import type { StudioScopedProps } from "./types";

type Mention = {
  start: number;
  end: number;
  query: string;
};

type MenuRect = {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
};

const MENTION_PATTERN = /(?:^|\s)@([^\s@]*)$/;

function mentionAt(value: string, cursor: number): Mention | null {
  const match = MENTION_PATTERN.exec(value.slice(0, cursor));
  if (!match) return null;

  return { start: cursor - match[1].length - 1, end: cursor, query: match[1] };
}

function measureMenu(textarea: HTMLTextAreaElement | null): MenuRect | null {
  if (!textarea) return null;

  const rect = textarea.getBoundingClientRect();
  const gap = 6;
  const below = window.innerHeight - rect.bottom - 12;
  const above = rect.top - 12;
  const openUp = below < 240 && above > below;
  const width = Math.min(Math.max(rect.width, 280), window.innerWidth - rect.left - 12);

  return {
    top: openUp ? undefined : rect.bottom + gap,
    bottom: openUp ? window.innerHeight - rect.top + gap : undefined,
    left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
    width,
    maxHeight: Math.max(160, Math.min(320, openUp ? above : below)),
  };
}

export function StudioPromptField({
  studio,
}: StudioScopedProps<
  | "assets"
  | "inputs"
  | "mode"
  | "presets"
  | "prompt"
  | "promptRequired"
  | "promptError"
  | "setPrompt"
  | "task"
  | "taskFields"
  | "taskSlots"
  | "validation"
>) {
  const required = studio.promptRequired;
  const invalid = studio.validation.prompt && !!studio.promptError;
  return (
    <PromptEditor
      studio={studio}
      preserveReferences={studio.task === "character_swap"}
      required={required}
      invalid={invalid}
      version={studio.validation.version}
      hasReferences={studio.taskFields.inputs && studio.taskSlots.length > 0}
    />
  );
}

export function PromptEditor({
  studio,
  preserveReferences = false,
  required = false,
  invalid = false,
  version = 0,
  hasReferences,
  compactLabel,
  onSubmit,
}: StudioScopedProps<"assets" | "inputs" | "mode" | "presets" | "prompt" | "setPrompt" | "task"> & {
  preserveReferences?: boolean;
  required?: boolean;
  invalid?: boolean;
  version?: number;
  hasReferences: boolean;
  compactLabel?: string;
  onSubmit?: () => void;
}) {
  const mobile = useMobile();
  const overlayRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const closeOnTriggerClick = useRef(false);
  const suppressNextClick = useRef(false);
  const [mention, setMention] = useState<Mention | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuRect, setMenuRect] = useState<MenuRect | null>(null);
  const { hovered, setHovered } = useReferenceHover();
  const references = referenceEntries(studio.inputs, studio.assets, studio.presets);
  const referenceByLabel = new Map(references.map((reference) => [reference.label, reference]));
  const previousReferences = useRef(references);
  const { assets, inputs, presets, prompt: promptText, setPrompt } = studio;
  useLayoutEffect(() => {
    const input = textareaRef.current;
    if (compactLabel && input && input.value !== input.defaultValue) setPrompt(input.value);
  }, [compactLabel, setPrompt]);
  const needle = mention?.query.trim().toLowerCase() ?? "";
  const options = mention
    ? references.filter((reference) =>
        `${reference.label} ${reference.asset.title} ${reference.asset.prompt}`.toLowerCase().includes(needle),
      )
    : [];
  const placeholder =
    studio.task === "character_swap"
      ? "Describe what to replace or preserve…"
      : studio.task === "extend_video"
        ? "Describe what happens next…"
        : hasReferences
          ? `${STUDIO_COPY.controls.placeholders[studio.mode]}\n${STUDIO_COPY.controls.referenceOrder}`
          : STUDIO_COPY.controls.placeholders[studio.mode];
  const promptStyle = compactLabel
    ? "px-3 py-2 max-lg:py-1 text-xs! leading-relaxed"
    : "px-3 py-2.5 max-lg:pr-20 text-xs! leading-relaxed";
  const open = mention !== null && hasReferences;

  useEffect(() => {
    if (!mention) return;

    function update() {
      setMenuRect(measureMenu(textareaRef.current));
    }

    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);

    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [mention]);

  useEffect(() => {
    function reset() {
      suppressNextClick.current = false;
    }

    function handleClick(event: MouseEvent) {
      if (!suppressNextClick.current) return;
      suppressNextClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    }

    document.addEventListener("pointerdown", reset, true);
    document.addEventListener("click", handleClick, true);
    window.addEventListener("pointercancel", reset, true);

    return () => {
      document.removeEventListener("pointerdown", reset, true);
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("pointercancel", reset, true);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-reference-picker], [data-reference-trigger]")) return;

      // Dismiss only: the click that closes the picker should not activate anything underneath.
      suppressNextClick.current = true;
      event.preventDefault();
      event.stopPropagation();
      setMention(null);
      setMenuRect(null);
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [open]);

  useEffect(() => {
    const current = referenceEntries(inputs, assets, presets);
    const previous = previousReferences.current;
    const changed =
      previous.length !== current.length ||
      previous.some((reference, index) => {
        const next = current[index];
        return (
          !next ||
          next.label !== reference.label ||
          next.input.assetId !== reference.input.assetId ||
          next.input.role !== reference.input.role
        );
      });

    previousReferences.current = current;
    if (!changed || preserveReferences) return;

    let cleared = false;
    let changedPrompt = false;
    const prompt = promptText.replace(/(@(?:Image|Video|Audio) \d+)( ?)/g, (match, token: string, space: string) => {
      const before = previous.find((reference) => reference.label === token);
      if (!before) return match;

      const after = current.find(
        (reference) => reference.input.assetId === before.input.assetId && reference.input.role === before.input.role,
      );

      if (!after) {
        cleared = true;
        changedPrompt = true;
        return "";
      }

      if (after.label !== token) {
        changedPrompt = true;
        return `${after.label}${space}`;
      }

      return match;
    });

    setHovered(null);
    if (!changedPrompt) return;

    setPrompt(cleared ? prompt.replace(/[ \t]{2,}/g, " ").replace(/^[ \t]+|[ \t]+$/g, "") : prompt);
  }, [assets, inputs, presets, promptText, setHovered, setPrompt, preserveReferences]);

  function editPrompt(field: HTMLTextAreaElement) {
    const { value, selectionStart: cursor } = field;
    const removed = promptText.length - value.length;
    // Use the actual edit range so mobile keyboards and cut work like Backspace and Delete.
    if (removed > 0 && value === promptText.slice(0, cursor) + promptText.slice(cursor + removed)) {
      let from = cursor;
      let to = cursor + removed;
      for (const { part, start, reference } of splitPromptReferences(promptText, referenceByLabel)) {
        if (!reference || start >= to || start + part.length <= from) continue;
        from = Math.min(from, start);
        to = Math.max(to, start + part.length);
      }
      if (from !== cursor || to !== cursor + removed) {
        if (promptText[to] === " " && (from === 0 || promptText[from - 1] === " ")) to++;
        field.setRangeText("", from, to - removed, "start");
        setHovered(null);
      }
    }
    updatePrompt(field.value, field.selectionStart);
  }

  function updatePrompt(value: string, cursor: number) {
    const nextMention = mentionAt(value, cursor);

    studio.setPrompt(value);
    setMention(nextMention);
    setMenuRect(nextMention ? measureMenu(textareaRef.current) : null);
    setActiveIndex(0);
  }

  function openMentions() {
    const textarea = textareaRef.current;
    const cursor = textarea?.selectionStart ?? studio.prompt.length;
    const before = studio.prompt.slice(0, cursor);
    const space = before.length > 0 && !/\s$/.test(before) ? " " : "";
    const start = cursor + space.length;
    const next = `${before}${space}@${studio.prompt.slice(cursor)}`;

    // On touch devices the native keyboard would cover the reference picker.
    if (mobile) textarea?.blur();
    studio.setPrompt(next);
    setMention({ start, end: start + 1, query: "" });
    setMenuRect(measureMenu(textarea));
    setActiveIndex(0);

    if (mobile) return;

    requestAnimationFrame(() => {
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(start + 1, start + 1);
    });
  }

  function insertReference(reference: StudioReference) {
    if (!mention) return;

    const next = `${studio.prompt.slice(0, mention.start)}${reference.label} ${studio.prompt.slice(mention.end)}`;
    const cursor = mention.start + reference.label.length + 1;

    studio.setPrompt(next);
    setMention(null);
    setMenuRect(null);

    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (onSubmit && (event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      onSubmit();
      return;
    }
    if (!open) return;

    if (options.length === 0) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMention(null);
        setMenuRect(null);
      }
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + direction + options.length) % options.length);
      return;
    }

    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      const reference = options[activeIndex];
      if (reference) insertReference(reference);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setMention(null);
      setMenuRect(null);
    }
  }

  return (
    <div key={`prompt-${version}`} className={cn("relative", invalid && "field-shake")}>
      {!compactLabel && (
        <div className="lg:flex lg:items-center lg:justify-between lg:gap-2">
          <label htmlFor="studio-prompt" className="max-lg:sr-only field-label">
            {STUDIO_COPY.controls.prompt}
          </label>
          <StudioFieldBadge
            required={required}
            missing={invalid}
            className={cn(
              "max-lg:pointer-events-none max-lg:absolute max-lg:top-3 max-lg:right-2 max-lg:z-20",
              !invalid && "max-lg:bg-surface-raised",
            )}
          />
        </div>
      )}
      <div
        className={
          compactLabel
            ? "relative"
            : cn("relative lg:mt-2 overflow-hidden rounded-lg bg-surface-inset", hasReferences && "pb-8 max-lg:pb-11")
        }
      >
        <div className="relative">
          <div
            ref={overlayRef}
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 z-20 overflow-hidden whitespace-pre-wrap break-words text-foreground",
              promptStyle,
            )}
          >
            {splitPromptReferences(studio.prompt, referenceByLabel).map(({ part, start, reference }, index) => {
              if (!reference) return part;

              return (
                <span
                  key={index}
                  role="button"
                  tabIndex={-1}
                  className={REFERENCE_MENTION_CLASS}
                  onMouseEnter={(event) => setHovered({ reference, rect: event.currentTarget.getBoundingClientRect() })}
                  onMouseLeave={() => setHovered(null)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    const textarea = textareaRef.current;
                    if (!textarea) return;
                    const cursor = start + part.length;
                    textarea.focus();
                    textarea.setSelectionRange(cursor, cursor);
                    setMention(null);
                    setMenuRect(null);
                  }}
                >
                  {part}
                </span>
              );
            })}
            {studio.prompt.endsWith("\n") && "\u200b"}
          </div>
          <Textarea
            ref={textareaRef}
            onScroll={({ currentTarget }) => {
              if (overlayRef.current) overlayRef.current.scrollTop = currentTarget.scrollTop;
            }}
            id={compactLabel ? "home-prompt" : "studio-prompt"}
            aria-label={compactLabel}
            value={studio.prompt}
            onChange={(event) => editPrompt(event.currentTarget)}
            onSelect={(event) => {
              const cursor = event.currentTarget.selectionStart ?? 0;
              const nextMention = mentionAt(studio.prompt, cursor);
              setMention(nextMention);
              setMenuRect(nextMention ? measureMenu(event.currentTarget) : null);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-required={required}
            aria-invalid={invalid || undefined}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? "studio-prompt-references" : undefined}
            className={cn(
              "relative z-10 no-scrollbar overflow-y-auto overscroll-contain scroll-mt-32 scroll-mb-20 resize-none rounded-none border-0 bg-transparent text-transparent caret-brand focus:bg-transparent hover:bg-transparent placeholder:text-muted-foreground focus-visible:border-0 focus-visible:ring-0 aria-invalid:border-transparent aria-invalid:ring-0",
              compactLabel
                ? "h-16 @max-xs:h-[calc(3lh+0.5rem)] @lg:lg:h-19.5 field-sizing-fixed"
                : hasReferences
                  ? "max-lg:h-28 lg:min-h-[var(--prompt-min-height,clamp(6rem,calc(22dvh_-_2rem),14rem))]"
                  : "max-lg:h-28 lg:min-h-[clamp(8rem,22dvh,16rem)]",
              promptStyle,
            )}
          />
        </div>
        {hasReferences && !compactLabel ? (
          <button
            type="button"
            data-reference-trigger
            onPointerDown={() => {
              closeOnTriggerClick.current = open;
            }}
            onClick={() => {
              if (closeOnTriggerClick.current) {
                closeOnTriggerClick.current = false;
                setMention(null);
                setMenuRect(null);
                return;
              }
              openMentions();
            }}
            className="absolute bottom-2 left-3 z-20 inline-flex h-7 items-center rounded-full bg-foreground/10 px-2.5 text-label text-secondary-foreground transition-colors hover:bg-foreground/15 hover:text-foreground after:absolute after:-inset-y-2 after:inset-x-0"
          >
            {STUDIO_COPY.controls.referenceAssets}
          </button>
        ) : null}
      </div>
      {open && menuRect
        ? createPortal(
            <div
              data-reference-picker
              style={{
                position: "fixed",
                top: menuRect.top,
                bottom: menuRect.bottom,
                left: menuRect.left,
                width: menuRect.width,
                maxHeight: menuRect.maxHeight,
              }}
              className="bg-surface-raised shadow-floating z-50 flex flex-col overflow-hidden rounded-lg"
            >
              <SheetHandle
                onClick={() => {
                  setMention(null);
                  setMenuRect(null);
                }}
              />
              <div className="flex items-center justify-between px-2.5 py-2">
                <span className="text-label font-medium text-muted-foreground">Attached references</span>
                <span className="tabular-nums text-2xs text-muted-foreground">{options.length}</span>
              </div>
              {options.length > 0 ? (
                <div
                  id="studio-prompt-references"
                  role="listbox"
                  aria-label="Attached references"
                  className="min-h-0 flex-1 overflow-y-auto p-1"
                >
                  {options.map((reference, index) => (
                    <button
                      key={`${reference.input.assetId}-${reference.index}`}
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => insertReference(reference)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors",
                        index === activeIndex
                          ? "bg-surface-hover text-foreground"
                          : "text-muted-foreground hover:bg-surface-hover hover:text-foreground",
                      )}
                    >
                      <span className="relative size-8 shrink-0 overflow-hidden rounded-md bg-surface-raised">
                        <MediaPoster item={reference.asset} alt="" sizes="32px" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="shrink-0 tabular-nums text-2xs text-foreground/90">{reference.label}</span>
                          <span className="truncate text-2xs text-muted-foreground">
                            {studio.task ? slotLabel(studio.task, reference.input.role) : null}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate">{reference.asset.title}</span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p
                  id="studio-prompt-references"
                  className="px-3 py-4 text-center text-xs leading-relaxed text-muted-foreground"
                >
                  {references.length === 0
                    ? STUDIO_COPY.controls.noReferences
                    : STUDIO_COPY.controls.noMatchingReferences}
                </p>
              )}
            </div>,
            document.body,
          )
        : null}
      <StudioReferencePreview hovered={hovered} layerClassName="z-20" />
    </div>
  );
}
