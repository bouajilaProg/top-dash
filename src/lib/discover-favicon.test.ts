import { expect, it } from "vitest";
import { discoverFaviconUrls, extractFaviconUrls } from "./discover-favicon";

it("resolves declared icons against the page's base URL and skips unsupported links", () => {
  const html = `<head>
    <base href="/assets/">
    <link rel="stylesheet" href="styles.css">
    <link rel="icon" href="javascript:alert(1)">
    <link rel="shortcut ICON" href="app.svg?v=1&amp;size=32">
    <link rel="icon" href="//cdn.example.com/app.png">
    <link rel="icon" href="//cdn.example.com/app.png">
  </head>`;
  expect(extractFaviconUrls(html, new URL("https://example.com/tools/app"))).toEqual([
    "https://example.com/assets/app.svg?v=1&size=32",
    "https://cdn.example.com/app.png",
  ]);
});

it("does not make server-side requests to private addresses or custom ports", async () => {
  for (const url of ["http://192.168.1.10", "http://127.0.0.1", "https://example.com:8443"]) {
    await expect(discoverFaviconUrls(new URL(url), AbortSignal.timeout(1000))).resolves.toEqual([]);
  }
});
