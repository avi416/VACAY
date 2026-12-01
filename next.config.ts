import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // 85 for photographs (see Photo), 75 for everything else.
    qualities: [75, 85],
    remotePatterns: [
      // Placeholder photography until the client's own photos are uploaded from the admin.
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-**" },
      // Images uploaded from the admin.
      { protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "/v0/b/**" },
    ],
  },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Older addresses, as on the reference site: the legal documents live on one page, and the about and inspiration parts on their pages.
  async redirects() {
    return [
      { source: "/accessibility", destination: "/legal#accessibility-statement", permanent: true },
      { source: "/privacy", destination: "/legal#privacy-policy", permanent: true },
      { source: "/about", destination: "/#about", permanent: true },
      { source: "/destinations", destination: "/vacations#inspiration", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
