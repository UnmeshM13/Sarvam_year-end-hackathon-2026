import type { NextConfig } from "next";

const backendUrl = (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Server-side rewrite keeps BACKEND_URL private and keeps auth cookies same-origin
  rewrites: async () => [
    {
      source: "/api/:path*",
      destination: `${backendUrl}/api/:path*`,
    },
  ],

  // Disable PWA/Chrome App installation prompts that block camera permissions
  poweredByHeader: false,
};

export default nextConfig;
