import { lookup } from "node:dns";
import { get as getHttp } from "node:http";
import { get as getHttps } from "node:https";
import { BlockList, isIP } from "node:net";
import { parse } from "parse5";
import { parseHttpUrl } from "./app-icons";

const privateAddresses = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) {
  privateAddresses.addSubnet(address, prefix);
}

const maxHtmlBytes = 128 * 1024;

export function extractFaviconUrls(html: string, pageUrl: URL): string[] {
  const document = parse(html);
  const root = document.childNodes.find((node) => node.nodeName === "html");
  const head = root && "childNodes" in root && root.childNodes.find((node) => node.nodeName === "head");
  if (!head || !("childNodes" in head)) return [];

  const entries = head.childNodes.flatMap((node) => (
    "attrs" in node ? [{ tag: node.tagName, attributes: new Map(node.attrs.map(({ name, value }) => [name, value])) }] : []
  ));
  const baseHref = entries.find(({ tag, attributes }) => tag === "base" && attributes.has("href"))?.attributes.get("href");
  const base = (baseHref && parseHttpUrl(baseHref, pageUrl)) || pageUrl;
  const icons = new Set<string>();
  for (const { tag, attributes } of entries) {
    const rel = attributes.get("rel")?.toLowerCase().split(/\s+/);
    const href = attributes.get("href");
    if (tag !== "link" || !href || !rel?.includes("icon")) continue;
    const iconUrl = parseHttpUrl(href, base);
    if (iconUrl) icons.add(iconUrl.href);
    if (icons.size === 5) break;
  }
  return [...icons];
}

function readPage(url: URL, signal: AbortSignal): Promise<{ html?: string; redirect?: string }> {
  const get = url.protocol === "https:" ? getHttps : getHttp;
  return new Promise((resolve, reject) => {
    // Pin the checked IPv4 address while preserving the original Host header and TLS hostname.
    const request = get(url, {
      agent: false,
      family: 4,
      lookup: (hostname, _options, callback) => {
        lookup(hostname, { family: 4 }, (error, address) => {
          if (error) return callback(error, "", 4);
          if (privateAddresses.check(address, "ipv4")) {
            return callback(new Error("Favicon discovery requires a public address"), "", 4);
          }
          callback(null, address, 4);
        });
      },
      headers: { Accept: "text/html", "Accept-Encoding": "identity" },
      signal,
    }, async (response) => {
      try {
        const status = response.statusCode ?? 0;
        if ([301, 302, 303, 307, 308].includes(status)) {
          resolve({ redirect: response.headers.location });
          response.destroy();
          return;
        }
        if (status !== 200 || !/^text\/html\b/i.test(response.headers["content-type"] ?? "")) {
          resolve({});
          response.destroy();
          return;
        }
        const chunks: Buffer[] = [];
        let bytes = 0;
        for await (const chunk of response) {
          const slice = (chunk as Buffer).subarray(0, maxHtmlBytes - bytes);
          chunks.push(slice);
          bytes += slice.length;
          if (bytes === maxHtmlBytes) break;
        }
        resolve({ html: Buffer.concat(chunks, bytes).toString("utf8") });
      } catch (error) {
        reject(error);
      }
    });
    request.on("error", reject);
  });
}

export async function discoverFaviconUrls(target: URL, signal: AbortSignal): Promise<string[]> {
  let current: URL | null = target;
  try {
    for (let hop = 0; current && hop < 4; hop++) {
      if (current.port || !current.hostname.includes(".") || signal.aborted) return [];
      if (isIP(current.hostname) === 4 && privateAddresses.check(current.hostname, "ipv4")) return [];
      const page = await readPage(current, signal);
      if (page.html) return extractFaviconUrls(page.html, current);
      current = page.redirect ? parseHttpUrl(page.redirect, current) : null;
    }
  } catch {
    // The browser keeps showing the placeholder if website metadata is unavailable.
  }
  return [];
}
