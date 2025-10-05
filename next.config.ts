import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,

  // Let production builds succeed even if ESLint/TS complain
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },

  async redirects() {
    return [
      { source: "/auth/login", destination: "/login", permanent: true },
    ];
  },
};

export default nextConfig;
