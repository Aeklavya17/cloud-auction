import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @ts-ignore - Next 16 experimental/undocumented field
  allowedDevOrigins: ['192.168.11.8'],
};

export default nextConfig;
