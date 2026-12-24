import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  trailingSlash: true,
  // app/global-not-found.tsx: there is no single root layout to render a 404 page in
  experimental: { globalNotFound: true },
};

export default nextConfig;
