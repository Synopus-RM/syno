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
    ];
  },
};

export default nextConfig;
