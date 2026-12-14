import { assertSiteConfiguration } from "./lib/seo/config.mjs";

export default function config(phase) {
  const dev = phase === "phase-development-server";
  assertSiteConfiguration(dev);
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "worker-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
  ].join("; ");
  return {
    poweredByHeader: false,
    async headers() {
      return [{
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(process.env.SITE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
            : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
        ],
      }];
    },
    async redirects() {
      return [
        { source: "/resize-image-in-kb", destination: "/compress-image", statusCode: 301 },
      ];
    },
  };
}
