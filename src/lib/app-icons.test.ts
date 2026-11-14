import { describe, expect, it } from "vitest";
import { getFaviconUrl } from "./app-icons";

describe("favicon URL", () => {
  it.each([
    ["https://example.com/nested/app?foo=bar#section", "https://example.com/favicon.ico"],
    ["http://192.168.1.10:8080/app", "http://192.168.1.10:8080/favicon.ico"],
    ["example.com/tools", "https://example.com/favicon.ico"],
    ["example.com:8443", "https://example.com:8443/favicon.ico"],
  ])("uses the origin for %s", (url, expected) => {
    expect(getFaviconUrl(url)).toBe(expected);
  });

  it.each(["", "not a URL", "https://user:password@example.com", "ftp://example.com", "javascript:alert(1)"])("ignores unusable targets: %s", (url) => {
    expect(getFaviconUrl(url)).toBeNull();
  });
});
