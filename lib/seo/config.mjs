export function parseSiteOrigin(value) {
  try {
    const url = new URL(value ?? "");
    if (url.protocol === "https:" && !url.username && !url.password &&
        url.pathname === "/" && !url.search && !url.hash && !url.port &&
        url.hostname.includes(".") && !url.hostname.endsWith(".") &&
        !/^\d+(\.\d+)+$/.test(url.hostname) && !/\.(local|localhost|test|invalid)$/.test(url.hostname)) {
      return url.origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function assertSiteConfiguration(dev = false) {
  const mode = process.env.SITE_ENV;
  if (!dev && !["preview", "production"].includes(mode)) {
    throw new Error("Set SITE_ENV to preview for a local build or production for the confirmed public domain.");
  }
  if (process.env.SITE_URL && !parseSiteOrigin(process.env.SITE_URL)) {
    throw new Error("SITE_URL must be a public HTTPS origin without a path, credentials, or a port.");
  }
  if (mode === "production" && !parseSiteOrigin(process.env.SITE_URL)) {
    throw new Error("A valid SITE_URL is required for production.");
  }
}
