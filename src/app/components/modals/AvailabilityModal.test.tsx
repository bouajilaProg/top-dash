// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import NiceModal from "@ebay/nice-modal-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { summarizeAvailability, type AvailabilityHours } from "@/lib/availability";
import type { App } from "@/static/MockData";
import AvailabilityModal from "./AvailabilityModal";

const now = 1700000000000;
const app: App = {
  id: "app",
  name: "App",
  icon: { type: "favicon", url: "" },
  url: "https://example.com",
  position: 0,
};
const monitoring = { ...app, healthCheck: { url: app.url, method: "GET" as const, intervalSeconds: 60 } };

function openModal(currentApp: App, { compact = false, hasSamples = false, olderOnly = false } = {}) {
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({
    matches: compact, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }));
  const fetchHistory = vi.fn((url: string) => {
    const hours = Number(new URL(url, app.url).searchParams.get("hours")) as AvailabilityHours;
    const samples = hasSamples ? [
      { ok: true, status: 200, checkedAt: now - 1000 },
      { ok: false, status: 503, checkedAt: now - 2000 },
    ] : [];
    const history = summarizeAvailability(samples, hours, now);
    return Promise.resolve(Response.json({ ...history, hasHistory: history.hasHistory || olderOnly }));
  });
  vi.stubGlobal("fetch", fetchHistory);
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <NiceModal.Provider>
        <AvailabilityModal id="test-availability" app={currentApp} defaultVisible />
      </NiceModal.Provider>
    </QueryClientProvider>
  );
  return fetchHistory;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([
  [app, "Monitoring is off. Enable health checks in Edit App to start collecting data."],
  [monitoring, "Data will appear after the server records the first check."],
] as const)("shows the relevant empty state without rendering a timeline", async (currentApp, explanation) => {
  openModal(currentApp);
  await screen.findByRole("heading", { name: "No health check history" });
  expect(screen.getByText(explanation)).toBeDefined();
  expect(screen.queryByRole("figure")).toBeNull();
  expect(screen.getByText("–")).toBeDefined();
  for (const value of screen.getAllByText("0")) expect(value.classList.contains("text-error")).toBe(false);
});

it("reports an empty range separately from first-time monitoring", async () => {
  openModal(monitoring, { olderOnly: true });
  await screen.findByRole("heading", { name: "No checks in this time range" });
  expect(screen.queryByRole("figure")).toBeNull();
});

it("shows retained history when monitoring is off and supports range changes and refresh", async () => {
  const fetchHistory = openModal(app, { hasSamples: true });
  const timeline = await screen.findByRole("figure", { name: "Availability timeline" });
  expect(screen.getByText(/Monitoring is off/)).toBeDefined();
  expect(screen.getByText("50.0%")).toBeDefined();
  expect(screen.getByText("1").classList.contains("text-error")).toBe(true);
  expect(within(timeline).getAllByRole("button")).toHaveLength(60);
  fireEvent.click(screen.getByRole("button", { name: "1 hour" }));
  await waitFor(() => expect(fetchHistory).toHaveBeenLastCalledWith("/api/apps/app/health/history?hours=1", expect.anything()));
  fireEvent.click(await screen.findByRole("button", { name: "7 days" }));
  await waitFor(() => expect(fetchHistory).toHaveBeenLastCalledWith("/api/apps/app/health/history?hours=168", expect.anything()));
  await waitFor(() => expect((screen.getByRole("button", { name: "Refresh history" }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Refresh history" }));
  await waitFor(() => expect(fetchHistory).toHaveBeenCalledTimes(4));
  fireEvent.click(screen.getByRole("button", { name: "Close availability · app" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("preserves gaps and mixed results in the compact timeline and exposes them by keyboard and tap", async () => {
  openModal(monitoring, { compact: true, hasSamples: true });
  const timeline = await screen.findByRole("figure", { name: "Availability timeline" });
  const segments = within(timeline).getAllByRole("button");
  expect(segments).toHaveLength(12);
  expect(segments.filter((segment) => segment.tabIndex === 0)).toEqual([segments[0]]);
  act(() => segments[0].focus());
  fireEvent.keyDown(segments[0], { key: "ArrowRight" });
  expect(document.activeElement).toBe(segments[1]);
  fireEvent.keyDown(segments[1], { key: "End" });
  const mixed = segments[11];
  expect(document.activeElement).toBe(mixed);
  expect(mixed.getAttribute("aria-label")).toMatch(/50.0% availability. 1 successful checks, 1 failed checks. Includes periods with no data/);
  expect(parseFloat((mixed.children[0] as HTMLElement).style.height)).toBeCloseTo(10);
  expect(parseFloat((mixed.children[1] as HTMLElement).style.height)).toBeCloseTo(10);
  expect((mixed.children[2] as HTMLElement).style.height).toBe("80%");
  expect(screen.getByText("1 successful · 1 failed")).toBeDefined();
  fireEvent.keyDown(mixed, { key: "Escape" });
  expect(screen.queryByText("1 successful · 1 failed")).toBeNull();
  fireEvent.click(mixed);
  expect(screen.getByText("1 successful · 1 failed")).toBeDefined();
});
