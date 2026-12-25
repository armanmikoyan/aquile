import { resetFavoriteOverrides } from "./optimistic";
import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routerMock } from "@/test/mocks/navigation";

const setFavoriteMock = vi.hoisted(() => vi.fn());
const fireBurstMock = vi.hoisted(() => vi.fn());
const authMock = vi.hoisted(() => ({ signedIn: true }));

vi.mock("./actions", () => ({ setFavorite: setFavoriteMock }));
vi.mock("./like-burst", () => ({ fireLikeBurst: fireBurstMock }));
vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: () => ({
    user: authMock.signedIn ? { id: "user-1", email: "test@example.com" } : null,
    loading: false,
  }),
  useLoginHref: () => "/login",
}));

import { FavoriteButton } from "./favorite-button";

const ASSET = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function Harness({
  initial = false,
  onChange = vi.fn(),
}: {
  initial?: boolean;
  onChange?: (favorite: boolean) => void;
}) {
  const [favorite, setFavorite] = useState(initial);

  return (
    <FavoriteButton
      assetId={ASSET}
      favorite={favorite}
      onChange={(next) => {
        setFavorite(next);
        onChange(next);
      }}
    />
  );
}

describe("favorite button", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetFavoriteOverrides();
    authMock.signedIn = true;
    setFavoriteMock.mockResolvedValue({ ok: true });
  });

  it("likes an asset optimistically and fills the heart red", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const button = screen.getByRole("button", { name: "Add to favorites" });
    await user.click(button);

    expect(setFavoriteMock).toHaveBeenCalledWith(ASSET, true);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveClass("text-heart");
    expect(screen.getByRole("button", { name: "Remove from favorites" })).toBeInTheDocument();
    expect(fireBurstMock).toHaveBeenCalledTimes(1);
  });

  it("unlikes an asset immediately, without a celebration", async () => {
    const user = userEvent.setup();
    render(<Harness initial />);

    await user.click(screen.getByRole("button", { name: "Remove from favorites" }));

    expect(setFavoriteMock).toHaveBeenCalledWith(ASSET, false);
    expect(fireBurstMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Add to favorites" })).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps accepting taps while saving and lets the last tap win", async () => {
    const user = userEvent.setup();
    const resolvers: Array<(value: { ok: true }) => void> = [];
    setFavoriteMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Add to favorites" }));

    const unlike = screen.getByRole("button", { name: "Remove from favorites" });
    expect(unlike).not.toBeDisabled();
    expect(setFavoriteMock).toHaveBeenCalledWith(ASSET, true);

    await user.click(unlike);
    expect(setFavoriteMock).toHaveBeenCalledTimes(1);

    resolvers[0]!({ ok: true });

    await waitFor(() => expect(setFavoriteMock).toHaveBeenCalledTimes(2));
    expect(setFavoriteMock).toHaveBeenLastCalledWith(ASSET, false);

    resolvers[1]!({ ok: true });

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Add to favorites" })).toHaveAttribute("aria-pressed", "false"),
    );
  });

  it("sends a signed-out visitor to login", async () => {
    authMock.signedIn = false;
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Add to favorites" }));

    expect(routerMock.push).toHaveBeenCalledWith("/login");
    expect(setFavoriteMock).not.toHaveBeenCalled();
  });

  it("notifies the parent on the optimistic change and on rollback", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    setFavoriteMock.mockResolvedValue({ ok: false, message: "Asset not found." });
    render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Add to favorites" }));

    expect(onChange).toHaveBeenNthCalledWith(1, true);
    await waitFor(() => expect(onChange).toHaveBeenNthCalledWith(2, false));
    expect(screen.getByRole("button", { name: "Add to favorites" })).toHaveAttribute("aria-pressed", "false");
  });
  it("uses the late server state and rolls back an offline unlike", async () => {
    const onChange = vi.fn();
    setFavoriteMock.mockRejectedValueOnce(new Error("offline"));
    const { rerender } = render(<FavoriteButton assetId={ASSET} favorite={false} onChange={onChange} />);
    rerender(<FavoriteButton assetId={ASSET} favorite onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove from favorites" }));
    expect(setFavoriteMock).toHaveBeenCalledWith(ASSET, false);
    await waitFor(() => expect(onChange.mock.calls).toEqual([[false], [true]]));
  });
});
