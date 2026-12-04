import dns from "node:dns";
import net from "node:net";
import { Agent } from "undici";

/**
 * Fetch for URLs that come from users (workflow nodes). It refuses to reach
 * the server's own network: localhost, private ranges, link-local (cloud
 * metadata at 169.254.169.254) and similar. The check runs on every
 * connection, after DNS, so redirects and DNS tricks are covered too.
 *
 * Set ALLOW_PRIVATE_NETWORK=true only on your own machine.
 */

const blocked = new net.BlockList();
for (const [range, bits] of [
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
  blocked.addSubnet(range, bits, "ipv4");
}
for (const [range, bits] of [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(range, bits, "ipv6");
}

const privateAllowed = () => process.env.ALLOW_PRIVATE_NETWORK === "true";

export const isBlockedAddress = (address: string) => {
  const family = net.isIP(address);
  if (family === 4) return blocked.check(address, "ipv4");
  if (family === 6) {
    // IPv4-mapped IPv6 (::ffff:10.0.0.1) is checked as IPv4
    const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mapped) return blocked.check(mapped[1], "ipv4");
    return blocked.check(address, "ipv6");
  }
  return true;
};

export class BlockedUrlError extends Error {
  constructor(target: string) {
    super(
      `Blocked request to ${target}: private and local network addresses are not allowed`,
    );
    this.name = "BlockedUrlError";
  }
}

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number,
) => void;

const guardedLookup = (
  hostname: string,
  options: dns.LookupOptions,
  callback: LookupCallback,
) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, []);
    const bad = addresses.find((a) => isBlockedAddress(a.address));
    if (bad) return callback(new BlockedUrlError(hostname), []);
    if (options.all) return callback(null, addresses);
    const first = addresses[0];
    callback(null, first.address, first.family);
  });
};

const agent = new Agent({ connect: { lookup: guardedLookup } });

/** Throws if the URL is not http(s) or names a blocked IP directly. */
export const assertPublicUrl = (input: string | URL) => {
  const url = new URL(input);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(
      `Only http and https URLs are allowed (got ${url.protocol})`,
    );
  }
  if (privateAllowed()) return url;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) {
    throw new BlockedUrlError(host);
  }
  // IP literals skip DNS, so the connect-time lookup never sees them
  if (net.isIP(host) && isBlockedAddress(host)) {
    throw new BlockedUrlError(host);
  }
  return url;
};

const MAX_REDIRECTS = 5;

/** Surface the real reason (e.g. a blocked address) instead of "fetch failed". */
const fetchWithReason = async (...args: Parameters<typeof fetch>) => {
  try {
    return await fetch(...args);
  } catch (error) {
    const cause = (error as { cause?: unknown }).cause;
    if (cause instanceof BlockedUrlError) throw cause;
    throw error;
  }
};

export const safeFetch: typeof fetch = async (input, init) => {
  if (privateAllowed()) return fetch(input, init);

  let url =
    input instanceof Request ? input.url : new URL(input as string | URL).href;
  const followRedirects = (init?.redirect ?? "follow") === "follow";
  let currentInit: RequestInit = { ...init };

  for (let hop = 0; ; hop++) {
    assertPublicUrl(url);
    const response = await fetchWithReason(
      hop === 0 && input instanceof Request ? input : url,
      {
        ...currentInit,
        redirect: "manual",
        // undici-specific option, honoured by Node's built-in fetch
        dispatcher: agent,
      } as RequestInit,
    );

    const location = response.headers.get("location");
    if (
      !followRedirects ||
      !location ||
      response.status < 300 ||
      response.status > 399
    ) {
      return response;
    }
    if (hop >= MAX_REDIRECTS) throw new Error("Too many redirects");

    await response.body?.cancel();
    url = new URL(location, url).href;
    // 303, and 301/302 after POST, switch to GET without a body (as browsers do)
    if (
      response.status === 303 ||
      ((response.status === 301 || response.status === 302) &&
        currentInit.method &&
        currentInit.method.toUpperCase() !== "GET")
    ) {
      currentInit = { ...currentInit, method: "GET", body: undefined };
    }
  }
};
