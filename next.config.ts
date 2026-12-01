import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // 85 for photographs (see Photo) and logos (see Logo), 75 for everything else.
    qualities: [75, 85],
    // Fewer widths than the default, and none above 2048 (the photographs are smaller than that anyway):
    // fewer versions to make, and fewer reads of the original from Firebase Storage.
    deviceSizes: [640, 828, 1080, 1280, 1600, 2048],
    imageSizes: [128, 256, 384, 512],
    // An optimized image is kept for 31 days. Images uploaded from the admin get a new address when replaced,
    // so a long cache never shows an old picture; their own one-year header applies to them anyway.
    minimumCacheTTL: 2678400,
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
