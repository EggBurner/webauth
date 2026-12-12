import "server-only";
import { lookup } from "node:dns/promises";
import { BlockList, isIPv4, isIPv6 } from "node:net";

// Server-side half of the SSRF guard, run before a credit is charged so the
// user gets a clear answer. The Go checks enforce the same rules again at
// connect time (pkg/ssrf), which is what actually stops DNS rebinding.

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["64:ff9b::", 96],
  ["2001:db8::", 32],
] as const) {
  blocked.addSubnet(net, prefix, "ipv6");
}

export function isPublicIp(ip: string): boolean {
  if (isIPv4(ip)) return !blocked.check(ip, "ipv4");
  if (!isIPv6(ip)) return false;
  // ::ffff:10.0.0.1 is really 10.0.0.1.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return isPublicIp(mapped[1]);
  return !blocked.check(ip, "ipv6");
}

const PRIVATE = "That address points to a private network, so we can't audit it.";

export type UrlCheck = { ok: true; url: URL } | { ok: false; error: string };

export async function checkPublicUrl(raw: string): Promise<UrlCheck> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "That doesn't look like a website address." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Only http and https addresses can be audited." };
  }
  if (url.username || url.password) {
    return { ok: false, error: "Remove the username and password from the address." };
  }
  // URL drops default ports, so "" means 80 or 443 for its scheme.
  if (url.port && url.port !== "80" && url.port !== "443") {
    return { ok: false, error: "Only sites on the standard ports (80 and 443) can be audited." };
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) return { ok: false, error: PRIVATE };
  if (isIPv4(host) || isIPv6(host)) return isPublicIp(host) ? { ok: true, url } : { ok: false, error: PRIVATE };

  let addresses: { address: string }[];
  try {
    addresses = await Promise.race([
      lookup(host, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
    ]);
  } catch {
    return { ok: false, error: "We couldn't find that website. Check the address and try again." };
  }
  if (addresses.length === 0 || !addresses.every((a) => isPublicIp(a.address))) {
    return { ok: false, error: addresses.length === 0 ? "We couldn't find that website." : PRIVATE };
  }
  return { ok: true, url };
}
