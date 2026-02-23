/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // chokidar is ESM-only and uses native Node.js fs — keep it external
    serverComponentsExternalPackages: ["chokidar"],
  },
};

export default nextConfig;
