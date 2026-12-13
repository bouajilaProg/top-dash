// @vitest-environment jsdom

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import AppIconView from "./AppIconView";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("tries icons declared by the website when the conventional favicon fails", async () => {
  const fetchIcons = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ["https://example.com/missing.png", "https://example.com/assets/logo.svg"],
  });
  vi.stubGlobal("fetch", fetchIcons);
  const { container } = render(<AppIconView icon={{ type: "favicon", url: "" }} appUrl="https://example.com/tools" />);
  const icon = () => container.querySelector<HTMLImageElement>('img[referrerpolicy="no-referrer"]');

  expect(icon()?.src).toBe("https://example.com/favicon.ico");
  fireEvent.error(icon()!);
  await waitFor(() => expect(icon()?.src).toBe("https://example.com/missing.png"));
  expect(fetchIcons).toHaveBeenCalledWith("/api/favicon", expect.objectContaining({
    body: JSON.stringify("https://example.com/tools"),
  }));
  fireEvent.error(icon()!);
  expect(icon()?.src).toBe("https://example.com/assets/logo.svg");
  fireEvent.load(icon()!);
  expect(icon()?.classList.contains("opacity-0")).toBe(false);
});
