export type Protocol = "https://" | "http://" | "";

const IPV4_RE =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6_RE = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
const HOSTNAME_RE =
  /^(?=.{1,253}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

export function isIpv4(v: string): boolean {
  return IPV4_RE.test(v);
}

export function isIpv6(v: string): boolean {
  return IPV6_RE.test(v);
}

export function isIp(v: string): boolean {
  return isIpv4(v) || isIpv6(v);
}

export function isHostname(v: string): boolean {
  if (isIp(v)) return true;
  return HOSTNAME_RE.test(v);
}

function hostFromValue(value: string): string {
  return value.split("/")[0].split(":")[0];
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

export function validateTarget(protocol: Protocol, domain: string): ValidationResult {
  const d = domain.trim();
  if (!d) return { ok: false, error: "URL or host is required" };

  if (protocol === "") {
    const host = hostFromValue(d);
    if (!host) return { ok: false, error: "Enter a valid URL, domain or IP" };
    if (!isHostname(host)) return { ok: false, error: "Enter a valid domain or IP" };
    return { ok: true };
  }

  const host = hostFromValue(d);
  if (!host || !isHostname(host)) {
    return { ok: false, error: "Enter a valid URL" };
  }
  return { ok: true };
}

export function validateUrlString(url: string): ValidationResult {
  const value = url.trim();
  if (!value) return { ok: false, error: "URL or host is required" };

  if (/^https?:\/\//i.test(value)) {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return { ok: false, error: "Enter a valid URL" };
    }
    if (!parsed.hostname || !isHostname(parsed.hostname)) {
      return { ok: false, error: "Enter a valid URL" };
    }
    return { ok: true };
  }

  const host = hostFromValue(value);
  if (!host || !isHostname(host)) {
    return { ok: false, error: "Enter a valid domain or IP" };
  }
  return { ok: true };
}