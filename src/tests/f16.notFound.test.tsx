// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import NotFound from "@/pages/NotFound";

afterEach(cleanup);

describe("F16 - NotFound page", () => {
  it("renders the message, accessible 404 image, and home navigation link", async () => {
    const user = userEvent.setup();
    render(<NotFound />);

    expect(screen.getByText("Page not found!")).toBeDefined();
    const image = screen.getByRole("img", { name: "not found" });
    expect(image.getAttribute("src")).toBe("404_NotFound.png");

    const homeLink = screen.getByRole("link", { name: "Return to Home" });
    expect(homeLink.getAttribute("href")).toBe("/");

    homeLink.addEventListener("click", (event) => event.preventDefault(), { once: true });
    await user.click(homeLink);
    expect(homeLink.getAttribute("href")).toBe("/");
  });
});
