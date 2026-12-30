// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Footer from "@/components/Footer";

afterEach(cleanup);

describe("F12 - Footer encouragement branches", () => {
  it("renders the empty state", () => {
    render(<Footer pendingTasksCount={0} inProgressTasksCount={0} completedTasksCount={0} />);
    expect(screen.getByText(/no tasks right now/i)).toBeDefined();
  });

  it("uses singular pending text", () => {
    render(<Footer pendingTasksCount={1} inProgressTasksCount={0} completedTasksCount={0} />);
    expect(screen.getByText(/1 pending task waiting/i)).toBeDefined();
  });

  it("uses plural pending text", () => {
    render(<Footer pendingTasksCount={2} inProgressTasksCount={0} completedTasksCount={0} />);
    expect(screen.getByText(/2 pending tasks waiting/i)).toBeDefined();
  });

  it("renders in-progress only", () => {
    render(<Footer pendingTasksCount={0} inProgressTasksCount={3} completedTasksCount={0} />);
    expect(screen.getByText(/working on 3 tasks/i)).toBeDefined();
  });

  it("renders completed singular and completed plural", () => {
    const { rerender } = render(
      <Footer pendingTasksCount={0} inProgressTasksCount={0} completedTasksCount={1} />
    );
    expect(screen.getByText(/completed a task/i)).toBeDefined();

    rerender(<Footer pendingTasksCount={0} inProgressTasksCount={0} completedTasksCount={2} />);
    expect(screen.getByText(/completed 2 tasks/i)).toBeDefined();
  });

  it("combines completed with pending and in-progress details", () => {
    render(<Footer pendingTasksCount={1} inProgressTasksCount={2} completedTasksCount={3} />);
    expect(screen.getByText(/completed 3 tasks/i)).toBeDefined();
    expect(screen.getByText(/1 pending task and 2 in-progress tasks/i)).toBeDefined();
  });

  it("combines pending and in-progress when none are completed", () => {
    render(<Footer pendingTasksCount={1} inProgressTasksCount={1} completedTasksCount={0} />);
    expect(screen.getByText(/1 pending task and 1 in-progress task/i)).toBeDefined();
  });
});
