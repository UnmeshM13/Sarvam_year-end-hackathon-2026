import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Backend API URL rewrites - used for legacy routes that may use next.config rewrites
  // Note: Most API calls now use direct fetch calls with NEXT_PUBLIC_API_URL
  // This rewrite is kept for backward compatibility
  rewrites: async () => [
    // Production: route all /api/* to the deployed backend
    {
      source: "/api/:path*",
      destination: process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL}/api/:path*` : "http://localhost:4000/api/:path*",
    },
  ],

  // Disable PWA/Chrome App installation prompts that block camera permissions
  poweredByHeader: false,
};

export default nextConfig;
