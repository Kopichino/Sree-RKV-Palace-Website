import type { NextConfig } from "next";

// The public origin is also the expected origin for admin requests. Pin it at
// build time because Netlify's URL variable is provided to the build process.
const hosted = process.env.NETLIFY === "true";
const siteUrl = process.env.SITE_URL || process.env.URL;
if (hosted && (!siteUrl || !siteUrl.startsWith("https://") ||
    !process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY)) {
  throw new Error("Configure the HTTPS site URL and Supabase connection before deploying.");
}
const nextConfig: NextConfig = {
  ...(hosted && siteUrl ? { env: { SITE_URL: new URL(siteUrl).origin } } : {}),
  devIndicators: false,
  poweredByHeader: false,
  images: {
    remotePatterns: process.env.SUPABASE_URL
      ? [
          new URL(
            "/storage/v1/object/public/venue/**",
            process.env.SUPABASE_URL,
          ),
        ]
      : [],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
    ];
  },
};
export default nextConfig;
