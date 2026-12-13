// @vitest-environment jsdom

import React from "react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { addApp, deleteApp } from "@actions/appModule";
import { DeleteAppConfirmation } from "./DeleteAppModal";
import AppHealthSettings from "./AppHealthSettings";
import AppEditor from "./AppEditor";
import type { App } from "@/static/MockData";

vi.mock("@actions/appModule", () => ({ addApp: vi.fn(), updateApp: vi.fn(), deleteApp: vi.fn() }));
vi.mock("./modals", () => ({ openModal: vi.fn() }));
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value() { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value() { this.removeAttribute("open"); } });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const app: App = { id: "portfolio", name: "Portfolio", url: "https://example.com", icon: { type: "favicon", url: "" }, position: 0 };

it("requires confirmation and Cancel does not delete", () => {
  const close = vi.fn();
  render(<DeleteAppConfirmation app={app} onDeleted={vi.fn()} onClose={close} />);
  expect(screen.getByRole("dialog", { name: "Delete app?" })).toBeDefined();
  expect(screen.getByText("Portfolio")).toBeDefined();
  expect(deleteApp).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(close).toHaveBeenCalledOnce();
  expect(deleteApp).not.toHaveBeenCalled();
});

it("deletes only the confirmed app and reports success", async () => {
  vi.mocked(deleteApp).mockResolvedValueOnce({ success: true });
  const deleted = vi.fn();
  const close = vi.fn();
  render(<DeleteAppConfirmation app={app} onDeleted={deleted} onClose={close} />);
  fireEvent.click(screen.getByRole("button", { name: "Delete app" }));
  await waitFor(() => expect(deleted).toHaveBeenCalledOnce());
  expect(vi.mocked(deleteApp).mock.calls[0][0].get("id")).toBe("portfolio");
  expect(close).toHaveBeenCalledOnce();
});

it("keeps confirmation open when deletion fails", async () => {
  vi.mocked(deleteApp).mockResolvedValueOnce({ success: false, error: "Could not delete app." });
  const close = vi.fn();
  render(<DeleteAppConfirmation app={app} onDeleted={vi.fn()} onClose={close} />);
  fireEvent.click(screen.getByRole("button", { name: "Delete app" }));
  await screen.findByRole("alert");
  expect(close).not.toHaveBeenCalled();
});

it("disables visible health fields and restores the unsaved config on re-enabling", () => {
  function Settings() {
    const [value, setValue] = React.useState<React.ComponentProps<typeof AppHealthSettings>["value"]>(app.healthCheck);
    return <AppHealthSettings value={value} onChange={setValue} appUrl={app.url} />;
  }
  render(<Settings />);
  const toggle = screen.getByRole("switch");
  const url = screen.getByLabelText("Check URL") as HTMLInputElement;
  expect(url.disabled).toBe(true);
  expect((screen.getByLabelText("Method") as HTMLSelectElement).disabled).toBe(true);
  fireEvent.click(toggle);
  expect(url.disabled).toBe(false);
  fireEvent.change(url, { target: { value: "https://example.com/status" } });
  fireEvent.click(toggle);
  expect(url.disabled).toBe(true);
  expect(url.value).toBe("https://example.com/status");
  fireEvent.click(toggle);
  expect(url.disabled).toBe(false);
  expect(url.value).toBe("https://example.com/status");
});

it("adds new apps with favicon as the default", async () => {
  vi.mocked(addApp).mockResolvedValueOnce({ success: true, app });
  const saved = vi.fn();
  render(<AppEditor onSaved={saved} onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Portfolio" } });
  fireEvent.change(screen.getByLabelText("Website URL"), { target: { value: "https://example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Add app" }));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(vi.mocked(addApp).mock.calls[0][0].get("iconType")).toBe("favicon");
  expect(vi.mocked(addApp).mock.calls[0][0].get("healthCheckEnabled")).toBe("false");
});

it("previews and saves a custom icon URL", async () => {
  vi.mocked(addApp).mockResolvedValueOnce({ success: true, app });
  const saved = vi.fn();
  render(<AppEditor onSaved={saved} onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Portfolio" } });
  fireEvent.change(screen.getByLabelText("Website URL"), { target: { value: app.url } });
  fireEvent.click(screen.getByRole("radio", { name: "Image URL" }));
  const imageUrl = "https://example.com/assets/logo.svg";
  fireEvent.change(screen.getByLabelText("Icon image URL"), { target: { value: imageUrl } });
  expect(screen.getByRole("dialog").querySelector(`img[src="${imageUrl}"]`)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add app" }));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(vi.mocked(addApp).mock.calls[0][0].get("iconUrl")).toBe(imageUrl);
});

it("renders non-scrollable tabs for UI and health check and switches between them", () => {
  render(<AppEditor onSaved={vi.fn()} onClose={vi.fn()} />);
  const uiTab = screen.getByRole("tab", { name: /UI & Details/i });
  const healthTab = screen.getByRole("tab", { name: /Health check/i });
  expect(uiTab).toBeDefined();
  expect(healthTab).toBeDefined();
  expect(uiTab.getAttribute("aria-selected")).toBe("true");
  expect(healthTab.getAttribute("aria-selected")).toBe("false");

  fireEvent.click(healthTab);
  expect(healthTab.getAttribute("aria-selected")).toBe("true");
  expect(uiTab.getAttribute("aria-selected")).toBe("false");
});

it("saves composed app with multiple health checks properly", async () => {
  vi.mocked(addApp).mockResolvedValueOnce({ success: true, app });
  const saved = vi.fn();
  render(<AppEditor onSaved={saved} onClose={vi.fn()} />);

  // Fill in required name and URL
  fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Fullstack App" } });
  fireEvent.change(screen.getByLabelText("Website URL"), { target: { value: "https://app.example.com" } });

  // Switch to Health check tab
  fireEvent.click(screen.getByRole("tab", { name: /Health check/i }));

  // Enable health checks
  const toggle = screen.getByRole("switch");
  fireEvent.click(toggle);

  // Add composed service check
  const addServiceButton = screen.getByRole("button", { name: /Add composed service check/i });
  fireEvent.click(addServiceButton);

  // Set the second service's URL
  const inputs = screen.getAllByPlaceholderText("https://app.example.com/health");
  expect(inputs).toHaveLength(2);
  fireEvent.change(inputs[1], { target: { value: "https://api.example.com/health" } });

  // Submit
  fireEvent.click(screen.getByRole("button", { name: "Add app" }));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());

  const formData = vi.mocked(addApp).mock.calls[0][0];
  expect(formData.get("healthCheckEnabled")).toBe("true");
  const parsedChecks = JSON.parse(formData.get("healthChecks") as string);
  expect(parsedChecks).toHaveLength(2);
  expect(parsedChecks[0].url).toBe("https://app.example.com");
  expect(parsedChecks[1].url).toBe("https://api.example.com/health");
});

