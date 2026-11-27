import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old grandriversoccer.com addresses that people may have bookmarked
  async redirects() {
    return [
      {
        source: "/competitive-womens-soccer",
        destination: "/divisions/womens/info/competitive-womens-soccer",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
