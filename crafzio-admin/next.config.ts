import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async rewrites() {
    return [
      {
        source: "/((?!api|_next|favicon\\.ico|logos|mock|assets|fonts|icons|images).*)",
        destination: "/",
      },
    ];
  },
};

export default nextConfig;
