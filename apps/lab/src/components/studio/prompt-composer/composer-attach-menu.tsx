"use client";

import { Link } from "@/components/link";
import {
  StackIcon as Layers3,
  PaperclipIcon as Paperclip,
  PlusIcon as Plus,
  UploadSimpleIcon as Upload,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/ui/tooltip";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerAttachMenu({ composer }: ComposerProps) {
  const { fileInputRef, attachmentAccept, attachmentKinds, attachFile, attaching, canAttach, pasteAttachment } =
    composer;

  if (!canAttach) return null;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={attachmentAccept}
        disabled={attaching}
        className="hidden"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void attachFile(file);
        }}
      />
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="size-11 md:size-9 text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                aria-label={COMPOSER_COPY.attach.ariaLabel}
                disabled={attaching}
              >
                <Paperclip weight="bold" className="size-5 lg:size-3.75" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>{COMPOSER_COPY.attach.addReference}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="start" className="w-56 p-1">
          <DropdownMenuLabel>{COMPOSER_COPY.attach.menuLabel}</DropdownMenuLabel>
          <DropdownMenuItem disabled={attaching} onSelect={() => fileInputRef.current?.click()}>
            <Upload weight="bold" className="text-muted-foreground" />
            {attaching ? COMPOSER_COPY.attach.uploading : COMPOSER_COPY.attach.upload}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={attaching} onSelect={() => void pasteAttachment()}>
            <Plus weight="bold" className="text-muted-foreground" />
            {COMPOSER_COPY.attach.paste}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/assets?pick=1&kinds=${attachmentKinds.join(",")}`}>
              <Layers3 weight="bold" className="text-muted-foreground" />
              {COMPOSER_COPY.attach.fromLibrary}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
