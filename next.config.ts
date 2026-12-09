import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@cloudscape-design/components", "@cloudscape-design/component-toolkit"],
  output: "standalone",
  outputFileTracingIncludes: {
    "/*": ["./src/db/migrations/**/*", "./src/app/data/apps.json"],
  },
};

export default nextConfig;
