import { vi } from "vitest";
import type React from "react";
type WithChildrenProps = {
  children?: React.ReactNode;
};
vi.mock("motion/react", async (importOriginal) => {
  const { animate, useMotionValue } = await importOriginal<typeof import("motion/react")>();
  const ReactModule = await import("react");

  // One component per tag: a fresh identity on every `motion.x` access would
  // remount the element on each render, dropping focus and local state.
  const passthroughs = new Map<string, React.ComponentType<Record<string, unknown>>>();

  const passthrough = (tag: string) => {
    const existing = passthroughs.get(tag);

    if (existing) return existing;

    const component = ReactModule.forwardRef(function MotionMock(
      props: Record<string, unknown>,
      ref: React.Ref<HTMLElement>,
    ) {
      const {
        initial: _initial,
        animate: _animate,
        exit: _exit,
        transition: _transition,
        variants: _variants,
        layout: _layout,
        layoutId: _layoutId,
        whileHover: _whileHover,
        whileTap: _whileTap,
        whileInView: _whileInView,
        viewport: _viewport,
        drag: _drag,
        ...rest
      } = props;

      return ReactModule.createElement(tag, { ...rest, ref });
    });

    passthroughs.set(tag, component);

    return component;
  };

  const motion = new Proxy(
    {},
    {
      get: (_target, tag: string) => passthrough(tag),
    },
  );

  const AnimatePresence = ({ children }: WithChildrenProps) =>
    ReactModule.createElement(ReactModule.Fragment, null, children);

  return {
    animate,
    useMotionValue,
    motion,
    AnimatePresence,
    LayoutGroup: ({ children }: WithChildrenProps) => ReactModule.createElement(ReactModule.Fragment, null, children),
    useReducedMotion: () => false,
    useAnimationControls: () => ({ start: () => Promise.resolve() }),
  };
});
