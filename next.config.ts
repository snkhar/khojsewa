import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: { unoptimized: true },
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
  async headers() {
    const shared = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=15552000; includeSubDomains" }] : []),
    ];
    const policy = (ancestors: string) => `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors ${ancestors}; form-action 'self'; img-src 'self' data: blob: https:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; worker-src 'self'; connect-src 'self' https:;`;
    return [
      {
        source: "/builder-preview",
        headers: [
          ...shared,
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy-Report-Only", value: policy("'self'") },
        ],
      },
      {
        source: "/((?!builder-preview$).*)",
        headers: [
          ...shared,
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy-Report-Only", value: policy("'none'") },
        ],
      },
    ];
  },
};

export default nextConfig;
