import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produce ultra-lightweight `.next/standalone` bundle for zero-load VPS deployments
  output: "standalone",
  compress: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
    ],
  },
  // Ensure MongoDB and other Node.js modules are never bundled into client code
  serverExternalPackages: ["mongodb"],
  async rewrites() {
    return [
      {
        source: "/favicon.ico",
        destination: "/api/favicon?size=48",
      },
    ];
  },
};

export default nextConfig;
