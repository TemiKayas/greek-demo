import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '250mb',
    },
    proxyClientMaxBodySize: '250mb',
  },
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'tesseract.js', 'node-fetch'],
};

export default nextConfig;
