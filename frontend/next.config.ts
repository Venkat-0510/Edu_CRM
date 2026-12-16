import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    // Retained temporarily due to pre-existing react/no-unescaped-entities errors in
    // untouched/protected legacy modules; changed dashboard modules are linted cleanly.
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
  },
  serverExternalPackages: ["ws", "socket.io-client"],
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        ws: false,
        bufferutil: false,
        "utf-8-validate": false,
      };
    }
    return config;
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
