// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import AuthLayout from "@/components/AuthLayout";
import SignInPage from "@/pages/sign-in";
import SignUpPage from "@/pages/sign-up";

vi.mock("@/pages/Home", () => ({ default: () => <div>Home route</div> }));
vi.mock("@/pages/NotFound", () => ({ default: () => <div>Not-found route</div> }));
vi.mock("@clerk/react", () => ({
  SignIn: () => <div>Clerk sign-in</div>,
  SignUp: () => <div>Clerk sign-up</div>,
}));
vi.mock("sonner", () => ({
  Toaster: () => null,
}));

afterEach(cleanup);

describe("F14 - Routing", () => {
  it("renders the main route", () => {
    render(<MemoryRouter initialEntries={["/"]}><App /></MemoryRouter>);
    expect(screen.getByText("Home route")).toBeDefined();
  });

  it("renders the sign-in route", () => {
    render(<MemoryRouter initialEntries={["/sign-in"]}><App /></MemoryRouter>);
    expect(screen.getByText("Clerk sign-in")).toBeDefined();
  });

  it("renders the sign-up route", () => {
    render(<MemoryRouter initialEntries={["/sign-up"]}><App /></MemoryRouter>);
    expect(screen.getByText("Clerk sign-up")).toBeDefined();
  });

  it("renders the unknown-route fallback", () => {
    render(<MemoryRouter initialEntries={["/unknown"]}><App /></MemoryRouter>);
    expect(screen.getByText("Not-found route")).toBeDefined();
  });
});

describe("F14 - Auth layout and Clerk pages", () => {
  it("renders AuthLayout with children", () => {
    render(<AuthLayout><div>Auth child</div></AuthLayout>);
    expect(screen.getByText("Auth child")).toBeDefined();
  });

  it("renders SignIn through the auth layout boundary", () => {
    render(<SignInPage />);
    expect(screen.getByText("Clerk sign-in")).toBeDefined();
  });

  it("renders SignUp through the auth layout boundary", () => {
    render(<SignUpPage />);
    expect(screen.getByText("Clerk sign-up")).toBeDefined();
  });
});
