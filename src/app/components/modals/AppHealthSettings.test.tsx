import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import AppHealthSettings from "./AppHealthSettings";

it("keeps health fields visible but disabled while the switch stays operable", () => {
  const html = renderToStaticMarkup(<AppHealthSettings value={undefined} onChange={() => {}} appUrl="https://example.com" />);
  expect(html).toContain('role="switch"');
  expect(html).toContain('aria-checked="false"');
  expect(html).toContain("Off");
  const toggle = html.match(/<input[^>]*role="switch"[^>]*>/)?.[0];
  expect(toggle).not.toContain('disabled=""');
  expect(html).toContain('<fieldset disabled=""');
  expect(html).toContain('type="url" disabled=""');
  expect(html).toContain('<select disabled=""');
  expect(html).toContain('disabled="" type="number"');
});

it("shows the individual app's settings when enabled", () => {
  const html = renderToStaticMarkup(<AppHealthSettings value={{ url: "https://example.com/health", method: "POST", intervalSeconds: 90 }}
    onChange={() => {}} appUrl="https://example.com" />);
  expect(html).toContain('aria-checked="true"');
  expect(html).toContain('value="https://example.com/health"');
  expect(html).toContain('<option value="POST" selected="">');
  expect(html).toContain('value="90"');
  expect(html).not.toContain('disabled=""');
});

it("renders multiple endpoints and composed app badge when multiple checks are configured", () => {
  const checks = [
    { name: "Frontend", url: "https://app.example.com", method: "GET" as const, intervalSeconds: 60 },
    { name: "API Gateway", url: "https://api.example.com/healthz", method: "GET" as const, intervalSeconds: 30 },
  ];
  const html = renderToStaticMarkup(<AppHealthSettings value={checks} onChange={() => {}} appUrl="https://app.example.com" />);
  expect(html).toContain("Composed app (2 checks)");
  expect(html).toContain('value="Frontend"');
  expect(html).toContain('value="https://app.example.com"');
  expect(html).toContain('value="API Gateway"');
  expect(html).toContain('value="https://api.example.com/healthz"');
  expect(html).toContain("Add composed service check");
});

