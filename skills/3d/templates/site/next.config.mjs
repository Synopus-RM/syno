/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Large 3D files are served as immutable static assets; long cache, revalidated by file name.
  async headers() {
    return [
      {
        source: "/3d/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Narration: voice.config.ts adds ?v=<fingerprint> to every file, so a remade line gets a new URL.
        source: "/voice/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
