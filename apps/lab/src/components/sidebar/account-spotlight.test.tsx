import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountSpotlightLayer, fireBalanceReward, resetBalanceRewards } from "./account-spotlight";
import { balanceFraction } from "./balance-ring";
import { ACCOUNT_REWARD_LIFETIME_MS } from "./constants";

const motionState = vi.hoisted(() => ({ reduce: false }));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return { ...actual, useReducedMotion: () => motionState.reduce };
});

function addAccountTarget() {
  const target = document.createElement("span");
  target.dataset.accountAvatar = "";
  target.dataset.balance = "10";
  target.dataset.avatarUrl = "https://avatars.test/me.png";
  target.getBoundingClientRect = () =>
    ({
      left: 10,
      top: 700,
      width: 28,
      height: 28,
      right: 38,
      bottom: 728,
      x: 10,
      y: 700,
      toJSON: () => ({}),
    }) as DOMRect;
  document.body.appendChild(target);
  return target;
}

afterEach(() => {
  act(() => resetBalanceRewards());
  vi.useRealTimers();
  vi.restoreAllMocks();
  motionState.reduce = false;
  document.querySelectorAll("[data-account-avatar]").forEach((element) => element.remove());
});

describe("account top-up reward", () => {
  it("bursts larger particles near the account without a tooltip", () => {
    vi.useFakeTimers();
    render(<AccountSpotlightLayer />);
    addAccountTarget();

    act(() => fireBalanceReward());

    expect(document.querySelector("[data-balance-reward]")).not.toBeInTheDocument();
    const particles = Array.from(document.querySelectorAll<HTMLElement>("[data-reward-particle]"));
    expect(particles).toHaveLength(12);
    expect(particles[0]).toHaveClass("bg-success");
    expect(particles.every((particle) => parseFloat(particle.style.width) >= 5)).toBe(true);

    act(() => {
      vi.advanceTimersByTime(ACCOUNT_REWARD_LIFETIME_MS);
    });

    expect(document.querySelectorAll("[data-reward-particle]")).toHaveLength(0);
  });

  it("treats zero, negative and non-finite balances as empty and caps high balances", () => {
    expect(balanceFraction(0)).toBe(0);
    expect(balanceFraction(-5)).toBe(0);
    expect(balanceFraction(Number.NaN)).toBe(0);
    expect(balanceFraction(500)).toBe(0.5);
    expect(balanceFraction(10)).toBe(0.01);
    expect(balanceFraction(1_000_000)).toBe(1);
  });

  it("renders from the account center with reduced motion and skips hidden targets", () => {
    motionState.reduce = true;
    render(<AccountSpotlightLayer />);

    const hidden = document.createElement("span");
    hidden.dataset.accountAvatar = "";
    hidden.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    document.body.appendChild(hidden);

    const target = addAccountTarget();
    target.getBoundingClientRect = () =>
      ({
        left: 10,
        top: 10,
        width: 28,
        height: 28,
        right: 38,
        bottom: 38,
        x: 10,
        y: 10,
        toJSON: () => ({}),
      }) as DOMRect;

    act(() => fireBalanceReward());

    const particle = document.querySelector<HTMLElement>("[data-reward-particle]");
    expect(particle).toBeInTheDocument();
    expect(particle?.parentElement?.style.left).toBe("24px");
    expect(particle?.parentElement?.style.top).toBe("24px");
  });

  it("skips the burst when no account is visible and clears after reset", () => {
    render(<AccountSpotlightLayer />);

    act(() => fireBalanceReward());
    expect(document.querySelectorAll("[data-reward-particle]")).toHaveLength(0);

    addAccountTarget();
    act(() => fireBalanceReward());
    expect(document.querySelectorAll("[data-reward-particle]").length).toBeGreaterThan(0);

    act(() => resetBalanceRewards());
    expect(document.querySelectorAll("[data-reward-particle]")).toHaveLength(0);
  });
});
