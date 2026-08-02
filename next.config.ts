import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/*": ["./src/db/migrations/**/*", "./src/app/data/apps.json"],
  },
};

export default nextConfig;
