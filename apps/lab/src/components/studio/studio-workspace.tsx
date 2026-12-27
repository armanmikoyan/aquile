"use client";

import { useAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { CaretUpDownIcon, CheckIcon } from "@phosphor-icons/react/ssr";
import { useMobile } from "@/hooks/use-mobile";
import { StudioFrame } from "./studio-frame";
import { Button } from "@/ui/button";
import { Link } from "@/components/link";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { modelsForMode } from "@/lib/catalog/options";
import { availableTaskTabs } from "./utils";
import { StudioTaskIcon } from "./studio-header";
import { GENERATION_MODES, STUDIO_LABELS } from "./constants";
import { useStudio } from "./hooks/use-studio";
import { previewTabAtom } from "./state";
import { StudioControls } from "./studio-controls";
import { StudioPreview } from "./studio-preview";
import type { StudioState, StudioWorkspaceProps } from "./types";

export function StudioWorkspace(props: StudioWorkspaceProps & { catalog: StudioWorkspaceProps["models"] }) {
  const studio = useStudio(props);
  const compact = useMobile();
  const [tab, setTab] = useAtom(previewTabAtom);
  const [expanded, setExpanded] = useState(props.openControls ?? false);
  const [switching, setSwitching] = useState(false);
  if (!compact && switching) setSwitching(false);
  const workspace = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (compact && workspace.current && workspace.current.getBoundingClientRect().top < 0) {
      workspace.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [compact, tab]);

  return (
    <StudioFrame
      ref={workspace}
      controls={
        (!compact || tab === "guide") && (
          <StudioControls studio={studio} compact={compact} expanded={expanded} onExpandedChange={setExpanded} />
        )
      }
      mode={studio.mode}
      switcher={
        <Popover open={switching} onOpenChange={setSwitching}>
          <PopoverTrigger asChild>
            <Button
              variant="secondary"
              size="lg"
              className="lg:hidden h-auto min-h-control w-full justify-start gap-2 px-3 py-1"
              aria-label={`Switch studio: ${STUDIO_LABELS[studio.mode]}, ${studio.taskLabel ?? ""}`}
            >
              {studio.task && <StudioTaskIcon task={studio.task} className="size-4 text-muted-foreground" />}
              <span className="text-muted-foreground">{STUDIO_LABELS[studio.mode]}</span>
              {studio.taskLabel && (
                <>
                  <span aria-hidden className="text-muted-foreground">
                    /
                  </span>
                  <span className="whitespace-normal text-left">{studio.taskLabel}</span>
                </>
              )}
              <CaretUpDownIcon className="ml-auto text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Switch studio" className="px-3">
            <StudioFeatures
              studio={studio}
              catalog={props.catalog}
              onSelect={() => {
                setSwitching(false);
                setTab("guide");
              }}
            />
          </PopoverContent>
        </Popover>
      }
    >
      <StudioPreview
        studio={studio}
        onCreate={() => {
          setExpanded(true);
          setTab("guide");
          requestAnimationFrame(() => document.getElementById("studio-prompt")?.focus({ preventScroll: true }));
        }}
      />
    </StudioFrame>
  );
}

function StudioFeatures({
  studio,
  catalog,
  onSelect,
}: {
  studio: StudioState;
  catalog: StudioWorkspaceProps["models"];
  onSelect: () => void;
}) {
  const [mode, setMode] = useState(studio.mode);
  const groups = GENERATION_MODES.map((candidate) => ({
    mode: candidate,
    tasks: availableTaskTabs(candidate, modelsForMode(catalog, candidate)),
  })).filter((group) => group.tasks.length);
  const tasks = groups.find((group) => group.mode === mode)?.tasks ?? [];
  return (
    <>
      <h2 className="mb-1.5 px-2.5 text-label font-medium text-muted-foreground">Studio</h2>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="lg"
            className="mb-2 w-full justify-between"
            aria-label={`Studio mode: ${STUDIO_LABELS[mode]}`}
          >
            {STUDIO_LABELS[mode]}
            <CaretUpDownIcon aria-hidden className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent aria-label="Studio mode">
          <DropdownMenuRadioGroup value={mode}>
            {groups.map((group) => (
              <DropdownMenuRadioItem key={group.mode} value={group.mode} onSelect={() => setMode(group.mode)}>
                {STUDIO_LABELS[group.mode]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <h2 className="mb-1.5 mt-2 px-2.5 text-label font-medium text-muted-foreground">Features</h2>
      <div className="grid gap-1 sm:grid-cols-2">
        {tasks.map(({ task, label }) => {
          const active = mode === studio.mode && task === studio.task;
          const select = () => {
            onSelect();
            if (mode === studio.mode && !active) studio.setTask(task);
          };
          const content = (
            <>
              <StudioTaskIcon task={task} className="size-4 text-muted-foreground" />
              {label}
              {active && <CheckIcon aria-hidden weight="bold" className="ml-auto size-4 text-brand" />}
            </>
          );
          return (
            <Button
              key={task}
              variant="ghost"
              size="lg"
              className="w-full justify-start gap-2 aria-[current=true]:bg-surface-hover aria-[current=true]:text-foreground"
              aria-current={active ? "true" : undefined}
              asChild={mode !== studio.mode}
              onClick={select}
            >
              {mode === studio.mode ? content : <Link href={`/create/${mode}?task=${task}`}>{content}</Link>}
            </Button>
          );
        })}
      </div>
    </>
  );
}
