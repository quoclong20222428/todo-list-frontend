// @vitest-environment jsdom

// jsdom does not provide ResizeObserver or scrollIntoView, both used by the date filter.
// @ts-ignore ResizeObserver is provided by the browser, not jsdom.
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (typeof window !== "undefined" && !window.HTMLElement.prototype.scrollIntoView) {
  window.HTMLElement.prototype.scrollIntoView = function () {};
}

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/pages/Home";
import { api } from "@/api/api";

const clerkState = vi.hoisted(() => ({
  isLoaded: true,
  isSignedIn: true,
  getToken: vi.fn().mockResolvedValue("test-token"),
}));

vi.mock("@clerk/react", () => ({
  useAuth: () => ({ getToken: clerkState.getToken }),
  useUser: () => ({ user: { firstName: "Test" } }),
  UserButton: () => null,
}));

vi.mock("@clerk/react-router", () => ({
  useAuth: () => ({
    getToken: clerkState.getToken,
    isLoaded: clerkState.isLoaded,
    isSignedIn: clerkState.isSignedIn,
  }),
  Show: ({ when, children }: { when: string; children: React.ReactNode }) =>
    (when === "signed-in" && clerkState.isLoaded && clerkState.isSignedIn) ||
    (when === "signed-out" && clerkState.isLoaded && !clerkState.isSignedIn)
      ? <>{children}</>
      : null,
  RedirectToSignIn: () => <div>Sign-in required</div>,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/components/AddTask", () => ({
  default: ({ handleNewTaskAdded }: { handleNewTaskAdded: () => void }) => (
    <button onClick={handleNewTaskAdded}>Add task</button>
  ),
}));

const task = (index: number, status = "pending") => ({
  _id: String(index),
  title: `Task ${index}`,
  description: `Description ${index}`,
  status,
  createdAt: new Date(`2024-01-${String(index).padStart(2, "0")}`).toISOString(),
  completedAt: null,
});

const responseFor = (tasks: ReturnType<typeof task>[]) => ({
  data: {
    tasks,
    pendingCount: tasks.filter((item) => item.status === "pending").length,
    inProgressCount: tasks.filter((item) => item.status === "inprogress").length,
    completedCount: tasks.filter((item) => item.status === "completed").length,
  },
});

const hasPointerEventsNone = (element: HTMLElement) =>
  element.className.split(/\s+/).includes("pointer-events-none");

describe("F11 - Home pagination and interactions", () => {
  beforeEach(() => {
    clerkState.isLoaded = true;
    clerkState.isSignedIn = true;
    clerkState.getToken.mockClear();
    vi.spyOn(api, "post").mockResolvedValue({ data: {} } as any);
    vi.spyOn(api, "put").mockResolvedValue({ data: {} } as any);
    vi.spyOn(api, "delete").mockResolvedValue({ data: {} } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("slices more than four tasks and moves to the next page", async () => {
    const user = userEvent.setup();
    vi.spyOn(api, "get").mockResolvedValue(responseFor(
      Array.from({ length: 6 }, (_, index) => task(index + 1))
    ) as any);

    render(<Home />);
    await screen.findByText("Task 1");

    expect(screen.queryByText("Task 5")).toBeNull();
    await user.click(screen.getByLabelText("Go to next page"));
    await screen.findByText("Task 5");
    expect(screen.queryByText("Task 1")).toBeNull();

    await user.click(screen.getByLabelText("Go to previous page"));
    await screen.findByText("Task 1");
  });

  it("supports direct page selection and page boundaries", async () => {
    const user = userEvent.setup();
    vi.spyOn(api, "get").mockResolvedValue(responseFor(
      Array.from({ length: 9 }, (_, index) => task(index + 1))
    ) as any);

    const { container } = render(<Home />);
    await screen.findByText("Task 1");
    expect(hasPointerEventsNone(screen.getByLabelText("Go to previous page"))).toBe(true);
    expect(hasPointerEventsNone(screen.getByLabelText("Go to next page"))).toBe(false);
    await user.click(screen.getByLabelText("Go to previous page"));
    expect(screen.getByText("Task 1")).toBeDefined();

    const pageThree = Array.from(container.querySelectorAll("[data-slot='pagination-link']"))
      .find((element) => element.textContent?.trim() === "3");
    await user.click(pageThree as HTMLElement);
    await screen.findByText("Task 9");

    expect(screen.queryByText("Task 1")).toBeNull();
    expect(hasPointerEventsNone(screen.getByLabelText("Go to next page"))).toBe(true);
    await user.click(screen.getByLabelText("Go to next page"));
    expect(screen.getByText("Task 9")).toBeDefined();
    expect(screen.getByLabelText("pagination").querySelector("[aria-current='page']")?.textContent).toBe("3");
  });

  it("resets to page one after a status filter change", async () => {
    const user = userEvent.setup();
    const tasks = [
      ...Array.from({ length: 4 }, (_, index) => task(index + 1, "pending")),
      ...Array.from({ length: 5 }, (_, index) => task(index + 10, "completed")),
    ];
    vi.spyOn(api, "get").mockResolvedValue(responseFor(tasks) as any);

    render(<Home />);
    await screen.findByText("Task 1");
    await user.click(screen.getByLabelText("Go to next page"));
    await screen.findByText("Task 13");

    await user.click(screen.getByRole("button", { name: /completed/i }));
    await screen.findByText("Task 10");

    expect(screen.getByText("Task 11")).toBeDefined();
    expect(screen.getByText("Task 12")).toBeDefined();
    expect(screen.getByText("Task 13")).toBeDefined();
    expect(screen.queryByText("Task 14")).toBeNull();
    expect(hasPointerEventsNone(screen.getByLabelText("Go to previous page"))).toBe(true);
    expect(hasPointerEventsNone(screen.getByLabelText("Go to next page"))).toBe(false);
    expect(screen.getByLabelText("pagination").querySelector("[aria-current='page']")?.textContent).toBe("1");

    const links = screen.getByLabelText("pagination").querySelectorAll("[data-slot='pagination-link']");
    expect(Array.from(links).map((link) => link.textContent?.trim())).toEqual([
      "Previous", "1", "2", "Next",
    ]);
  });

  it("date filter refetches data and resets pagination to the first available page", async () => {
    const user = userEvent.setup();
    const getSpy = vi.spyOn(api, "get")
      .mockResolvedValueOnce(responseFor(
        Array.from({ length: 9 }, (_, index) => task(index + 1))
      ) as any)
      .mockResolvedValueOnce(responseFor(
        Array.from({ length: 5 }, (_, index) => task(index + 20, "completed"))
      ) as any);

    render(<Home />);
    await screen.findByText("Task 1");
    await user.click(screen.getByLabelText("Go to next page"));
    await screen.findByText("Task 5");

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByText("This Week"));

    await screen.findByText("Task 20");
    expect(screen.getByText("Task 23")).toBeDefined();
    expect(screen.queryByText("Task 24")).toBeNull();
    expect(screen.getByLabelText("pagination").querySelector("[aria-current='page']")?.textContent).toBe("1");
    expect(getSpy).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("filter=this_week"),
      expect.anything()
    );
    expect(screen.getByLabelText("pagination").querySelectorAll("[data-slot='pagination-link']")).toHaveLength(4);
  });

  it("handleTaskChanged refetches tasks", async () => {
    const getSpy = vi.spyOn(api, "get")
      .mockResolvedValueOnce(responseFor([task(1)]) as any)
      .mockResolvedValueOnce(responseFor([task(2)]) as any);

    render(<Home />);
    await screen.findByText("Task 1");

    await userEvent.setup().click(screen.getByRole("button", { name: /add/i }));
    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Task 2")).toBeDefined();
  });

  it("automatically clamps the current page when refetching reduces the total number of pages", async () => {
    const user = userEvent.setup();
    const getSpy = vi.spyOn(api, "get")
      .mockResolvedValueOnce(responseFor(
        Array.from({ length: 12 }, (_, index) => task(index + 1))
      ) as any)
      .mockResolvedValueOnce(responseFor(
        Array.from({ length: 6 }, (_, index) => task(index + 1))
      ) as any);

    render(<Home />);
    await screen.findByText("Task 1");

    const pagination = screen.getByLabelText("pagination");
    const pageThree = Array.from(pagination.querySelectorAll("[data-slot='pagination-link']"))
      .find((link) => link.textContent?.trim() === "3");
    await user.click(pageThree as HTMLElement);

    await screen.findByText("Task 9");
    expect(screen.getByText("Task 12")).toBeDefined();
    expect(pagination.querySelector("[aria-current='page']")?.textContent).toBe("3");

    await user.click(screen.getByRole("button", { name: /add/i }));

    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(2));
    await screen.findByText("Task 5");

    await waitFor(() => {
      expect(pagination.querySelector("[aria-current='page']")?.textContent).toBe("2");
      expect(hasPointerEventsNone(screen.getByLabelText("Go to previous page"))).toBe(false);
      expect(hasPointerEventsNone(screen.getByLabelText("Go to next page"))).toBe(true);
    });

    expect(screen.getByText("Task 6")).toBeDefined();
    expect(screen.queryByText("Task 9")).toBeNull();
    expect(screen.queryByText("Task 12")).toBeNull();
    expect(Array.from(pagination.querySelectorAll("[data-slot='pagination-link']"))
      .map((link) => link.textContent?.trim())).toEqual([
        "Previous", "1", "2", "Next",
      ]);
  });

  it("does not request tasks while signed out and displays the redirect", () => {
    clerkState.isSignedIn = false;
    vi.spyOn(api, "get").mockResolvedValue(responseFor([]) as any);

    render(<Home />);

    expect(screen.getByText("Sign-in required")).toBeDefined();
    expect(api.get).not.toHaveBeenCalled();
    expect(clerkState.getToken).not.toHaveBeenCalled();
  });

  it("waits for auth loading to finish before fetching and fetches after signing in", async () => {
    const getSpy = vi.spyOn(api, "get").mockResolvedValue(responseFor([task(1)]) as any);
    clerkState.isLoaded = false;
    clerkState.isSignedIn = false;

    const { rerender } = render(<Home />);
    expect(getSpy).not.toHaveBeenCalled();
    expect(clerkState.getToken).not.toHaveBeenCalled();

    clerkState.isLoaded = true;
    rerender(<Home />);
    expect(getSpy).not.toHaveBeenCalled();
    expect(screen.getByText("Sign-in required")).toBeDefined();

    clerkState.isSignedIn = true;
    rerender(<Home />);
    expect(await screen.findByText("Task 1")).toBeDefined();
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(clerkState.getToken).toHaveBeenCalledTimes(1);
  });

  it("shows an empty state and renders a no-result view", async () => {
    vi.spyOn(api, "get").mockResolvedValue(responseFor([]) as any);

    render(<Home />);

    expect(await screen.findByText("No tasks available!")).toBeDefined();
  });
});
