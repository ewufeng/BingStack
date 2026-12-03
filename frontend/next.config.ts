import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    const backendOrigin = process.env.COURSE_STACK_AUTH_ORIGIN ?? "http://127.0.0.1:8080";
    const authRewrites = ["signup", "login", "session"].map(action => ({
      source: `/api/auth/${action}`,
      destination: new URL(`/auth/${action}`, backendOrigin).href,
    }));
    return [
      ...authRewrites,
      { source: "/api/courses", destination: new URL("/courses", backendOrigin).href },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
