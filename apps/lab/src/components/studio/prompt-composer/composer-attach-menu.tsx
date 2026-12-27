"use client";
import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/ui/popover";
import { useStudioShell } from "@/components/shell/state";
import { useStudioMedia } from "../hooks/use-studio-media";
import { AssetPickerBody } from "../inputs/asset-picker-content";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerAttachMenu({ composer }: ComposerProps) {
  const [open, setOpen] = useState(false);
  const { studio } = useStudioShell();
  const media = useStudioMedia(composer.user?.id, undefined, null, undefined, null);
  const kinds = composer.attachmentKinds;
  const kind = kinds[0];
  if (!kind) return null;
  const close = () => setOpen(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 text-muted-foreground"
          aria-label={COMPOSER_COPY.attach.ariaLabel}
          disabled={composer.sessionLoading}
        >
          <PlusIcon weight="bold" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        data-studio-picker
        aria-label={COMPOSER_COPY.attach.addReference}
        side="top"
        align="start"
        collisionPadding={12}
        className="flex h-[min(35rem,calc(100dvh-2rem))] w-[min(35rem,calc(100vw-2rem))] flex-col overflow-hidden"
      >
        <AssetPickerBody
          studio={{ ...media, presets: studio?.presets ?? [], signIn: composer.signIn }}
          max={composer.max}
          selectedIds={new Set(composer.attachments.map((a) => a.id))}
          onRemove={composer.removeAttachment}
          autoSelectUpload
          kinds={kinds}
          label={COMPOSER_COPY.attach.addReference}
          wrongType={COMPOSER_COPY.attach.wrongType}
          onPick={(asset, name) => {
            composer.addAttachment(asset, name);
            if (composer.limitFor(asset.kind) === 1) close();
          }}
          onClose={close}
        />
      </PopoverContent>
    </Popover>
  );
}
