import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import AppHealthSettings from "./AppHealthSettings";

it("shows only an operable off switch when health checks are disabled", () => {
  const html = renderToStaticMarkup(<AppHealthSettings value={undefined} onChange={() => {}} appUrl="https://example.com" />);
  expect(html).toContain('role="switch"');
  expect(html).toContain('aria-checked="false"');
  expect(html).toContain("Off");
  expect(html).not.toContain('disabled=""');
  expect(html).not.toContain('type="url"');
  expect(html).not.toContain("<select");
  expect(html).not.toContain('type="number"');
});

it("shows the individual app's settings when enabled", () => {
  const html = renderToStaticMarkup(<AppHealthSettings value={{ url: "https://example.com/health", method: "POST", intervalSeconds: 90 }}
    onChange={() => {}} appUrl="https://example.com" />);
  expect(html).toContain('aria-checked="true"');
  expect(html).toContain('value="https://example.com/health"');
  expect(html).toContain('<option value="POST" selected="">');
  expect(html).toContain('value="90"');
});
