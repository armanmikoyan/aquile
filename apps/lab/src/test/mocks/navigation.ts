import { vi } from "vitest";
const navigation = vi.hoisted(() => ({
  routerMock: {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  },
  state: {
    pathname: "/",
    searchParams: new URLSearchParams(),
    params: {} as Record<string, string>,
  },
}));

export const routerMock = navigation.routerMock;
export const navigationState = navigation.state;
export function setPathname(pathname: string) {
  navigationState.pathname = pathname;
}

export function setSearchParams(search: string) {
  navigationState.searchParams = new URLSearchParams(search);
}

export function setParams(params: Record<string, string>) {
  navigationState.params = params;
}

export function resetNavigation() {
  navigationState.pathname = "/";
  navigationState.searchParams = new URLSearchParams();
  navigationState.params = {};
  routerMock.push.mockReset();
  routerMock.replace.mockReset();
  routerMock.prefetch.mockReset();
}
vi.mock("next/navigation", () => ({
  useRouter: () => navigation.routerMock,
  usePathname: () => navigation.state.pathname,
  useSearchParams: () => navigation.state.searchParams,
  useParams: () => navigation.state.params,
  useSelectedLayoutSegment: () => null,
  useSelectedLayoutSegments: () => [],
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: vi.fn(),
}));
