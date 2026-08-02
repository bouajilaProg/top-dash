import { z } from "zod";

export type Protocol = "https://" | "http://" | "";

const IPV4_RE =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6_RE = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
const HOSTNAME_RE =
  /^(?=.{1,253}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

const ipv4Schema = z.string().regex(IPV4_RE, "Invalid IPv4 address");
const ipv6Schema = z.string().regex(IPV6_RE, "Invalid IPv6 address");
const ipSchema = z.union([ipv4Schema, ipv6Schema]);
const hostnameSchema = z.string().regex(HOSTNAME_RE, "Invalid hostname");
const hostSchema = z.union([hostnameSchema, ipSchema]);

function hostFromValue(value: string): string {
  return value.split("/")[0].split(":")[0];
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

function toResult(parse: z.SafeParseReturnType<string, string>): ValidationResult {
  if (parse.success) return { ok: true };
  return { ok: false, error: parse.error.errors[0]?.message };
}

export function isIpv4(v: string): boolean {
  return ipv4Schema.safeParse(v).success;
}

export function isIpv6(v: string): boolean {
  return ipv6Schema.safeParse(v).success;
}

export function isIp(v: string): boolean {
  return ipSchema.safeParse(v).success;
}

export function isHostname(v: string): boolean {
  if (isIp(v)) return true;
  return hostnameSchema.safeParse(v).success;
}

export function validateTarget(protocol: Protocol, domain: string): ValidationResult {
  const d = domain.trim();
  if (!d) return { ok: false, error: "URL or host is required" };

  const host = hostFromValue(d);
  if (!host) return { ok: false, error: "Enter a valid URL, domain or IP" };

  if (protocol === "") {
    const result = toResult(hostSchema.safeParse(host));
    if (!result.ok) return { ok: false, error: "Enter a valid domain or IP" };
    return { ok: true };
  }

  const result = toResult(hostSchema.safeParse(host));
  if (!result.ok) return { ok: false, error: "Enter a valid URL" };
  return { ok: true };
}

export function validateUrlString(url: string): ValidationResult {
  const value = url.trim();
  if (!value) return { ok: false, error: "URL or host is required" };

  if (/^https?:\/\//i.test(value)) {
    const urlSchema = z.string().refine((v) => {
      let parsed: URL;
      try {
        parsed = new URL(v);
      } catch {
        return false;
      }
      return !!parsed.hostname && isHostname(parsed.hostname);
    }, "Enter a valid URL");

    return toResult(urlSchema.safeParse(value));
  }

  const host = hostFromValue(value);
  if (!host) return { ok: false, error: "Enter a valid domain or IP" };

  const result = toResult(hostSchema.safeParse(host));
  if (!result.ok) return { ok: false, error: "Enter a valid domain or IP" };
  return { ok: true };
}
