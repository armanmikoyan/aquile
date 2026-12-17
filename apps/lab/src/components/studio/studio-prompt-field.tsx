"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CopyIcon as Copy } from "@phosphor-icons/react/ssr";
import { MediaPoster } from "@/components/media-poster";
import { Button } from "@/ui/button";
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

export function StudioPromptField({ studio }: StudioScopedProps) {
  const invalid = studio.validation.prompt && !studio.prompt.trim() && studio.inputs.length === 0;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mention, setMention] = useState<Mention | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuRect, setMenuRect] = useState<MenuRect | null>(null);
  const { hovered, setHovered } = useReferenceHover();
  const references = referenceEntries(studio.inputs, studio.assets, studio.presets);
  const referenceByLabel = new Map(references.map((reference) => [reference.label, reference]));
  const previousReferences = useRef(references);
  const { assets, inputs, presets, prompt: promptText, setPrompt } = studio;
  const hasReferences = studio.taskFields.inputs && studio.taskSlots.length > 0;
  const needle = mention?.query.trim().toLowerCase() ?? "";
  const options = mention
    ? references.filter((reference) =>
        `${reference.label} ${reference.asset.title} ${reference.asset.prompt}`.toLowerCase().includes(needle),
      )
    : [];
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
    if (!changed) return;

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
  }, [assets, inputs, presets, promptText, setHovered, setPrompt]);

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

    studio.setPrompt(next);
    setMention({ start, end: start + 1, query: "" });
    setMenuRect(measureMenu(textarea));
    setActiveIndex(0);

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

  function copyPrompt() {
    if (!promptText) return;

    void navigator.clipboard?.writeText(promptText);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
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
    <div key={`prompt-${studio.validation.version}`} className={cn(invalid && "field-shake")}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="studio-prompt"
          className="text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground"
        >
          {STUDIO_COPY.controls.prompt}
        </label>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={STUDIO_COPY.controls.copyPrompt}
            disabled={!promptText}
            onClick={copyPrompt}
            className="text-muted-foreground hover:text-foreground"
          >
            <Copy weight="bold" className="size-3.5" />
          </Button>
          <StudioFieldBadge required={studio.inputs.length === 0} missing={invalid} />
        </div>
      </div>
      <div className="mt-2 overflow-hidden rounded-lg bg-surface-inset">
        <div className="relative">
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 z-20 overflow-hidden whitespace-pre-wrap break-words px-3 pt-2.5 text-xs leading-relaxed text-foreground",
              hasReferences ? "pb-10" : "pb-2.5",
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
          </div>
          <Textarea
            ref={textareaRef}
            id="studio-prompt"
            value={studio.prompt}
            onChange={(event) => updatePrompt(event.target.value, event.target.selectionStart ?? 0)}
            onSelect={(event) => {
              const cursor = event.currentTarget.selectionStart ?? 0;
              const nextMention = mentionAt(studio.prompt, cursor);
              setMention(nextMention);
              setMenuRect(nextMention ? measureMenu(event.currentTarget) : null);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setMention(null);
              setMenuRect(null);
            }}
            placeholder={
              hasReferences
                ? `${STUDIO_COPY.controls.placeholders[studio.mode]}\n${STUDIO_COPY.controls.referenceOrder}`
                : STUDIO_COPY.controls.placeholders[studio.mode]
            }
            aria-invalid={invalid || undefined}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? "studio-prompt-references" : undefined}
            className={cn(
              "relative z-10 min-h-36 resize-none rounded-none border-0 bg-transparent px-3 pt-2.5 leading-relaxed text-transparent caret-foreground placeholder:text-muted-foreground/80 focus-visible:border-0 focus-visible:ring-0 aria-invalid:border-transparent aria-invalid:ring-0",
              hasReferences ? "pb-10" : "pb-2.5",
            )}
          />
          {hasReferences ? (
            <button
              type="button"
              onClick={openMentions}
              className="absolute bottom-2 left-3 z-20 inline-flex h-7 items-center rounded-full bg-foreground/10 px-2.5 font-mono text-[0.6875rem] text-muted-foreground transition-colors hover:bg-foreground/15 hover:text-foreground"
            >
              {STUDIO_COPY.controls.referenceAssets}
            </button>
          ) : null}
        </div>
      </div>
      {open && menuRect
        ? createPortal(
            <div
              style={{
                position: "fixed",
                top: menuRect.top,
                bottom: menuRect.bottom,
                left: menuRect.left,
                width: menuRect.width,
                maxHeight: menuRect.maxHeight,
              }}
              className="bg-surface-inset shadow-2xl z-50 flex flex-col overflow-hidden rounded-lg"
            >
              <div className="flex items-center justify-between px-2.5 py-2">
                <span className="text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Attached references
                </span>
                <span className="font-mono text-[0.625rem] text-muted-foreground">{options.length}</span>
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
                          <span className="shrink-0 font-mono text-[0.625rem] text-foreground/90">
                            {reference.label}
                          </span>
                          <span className="truncate text-[0.625rem] text-muted-foreground">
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
