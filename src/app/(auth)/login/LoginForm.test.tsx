// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { authClient } from "@/lib/auth-client";
import LoginForm from "./LoginForm";

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    signIn: { username: vi.fn() },
    getSession: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it("prevents a native GET or submit before hydration", () => {
  const page = document.createElement("div");
  page.innerHTML = renderToString(<LoginForm />);

  expect(page.querySelector("form")?.method).toBe("post");
  expect(page.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
});

it("shows a session error when sign-in succeeds without a usable session", async () => {
  vi.mocked(authClient.signIn.username).mockResolvedValueOnce({ data: null, error: null });
  vi.mocked(authClient.getSession).mockResolvedValueOnce({ data: null, error: null });

  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "test-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect((await screen.findByRole("alert")).textContent).toContain("Your session could not be verified");
  expect(authClient.getSession).toHaveBeenCalledOnce();
});
