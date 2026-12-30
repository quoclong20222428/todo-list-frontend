// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/Header";
import TaskEmptyState from "@/components/TaskEmptyState";

const clerkState = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));

vi.mock("@clerk/react", () => ({
  useUser: () => ({ user: clerkState.user }),
  UserButton: () => <button>User menu</button>,
}));

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe("F13 - Header name fallbacks", () => {
  it("shows the first name when available", () => {
    clerkState.user = { firstName: "Ada", fullName: "Ada Lovelace", username: "ada" };
    render(<Header />);
    expect(screen.getByText("What’s up, Ada!")).toBeDefined();
  });

  it("falls back to full name, then username", () => {
    clerkState.user = { firstName: "", fullName: "Ada Lovelace", username: "ada" };
    const { rerender } = render(<Header />);
    expect(screen.getByText("What’s up, Ada Lovelace!")).toBeDefined();

    clerkState.user = { firstName: "", fullName: "", username: "ada" };
    rerender(<Header />);
    expect(screen.getByText("What’s up, ada!")).toBeDefined();
  });

  it("shows Welcome when no user is available", () => {
    clerkState.user = null;
    render(<Header />);
    expect(screen.getByText("Welcome")).toBeDefined();
  });
});

describe("F13 - Empty-state filters", () => {
  it.each([
    ["all", "No tasks available!", "Create a new task to get started!"],
    ["pending", "No pending tasks!", "Please change to 'All'"],
    ["inprogress", "No tasks in progress!", "Please change to 'All'"],
    ["completed", "No completed tasks!", "Please change to 'All'"],
  ])("renders the %s empty state", (filter, heading, body) => {
    render(<TaskEmptyState filter={filter} />);
    expect(screen.getByText(heading)).toBeDefined();
    expect(screen.getByText(new RegExp(body))).toBeDefined();
  });
});
