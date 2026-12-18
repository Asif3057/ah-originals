import type { NextConfig } from "next";

// Product photos uploaded in the admin panel are served from Supabase Storage.
const supabaseHost = (() => {
  try {
    return process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/product-images/**" }]
      : [],
  },
  async redirects() {
    return [{ source: "/pages/track-order", destination: "/track-order", permanent: true }];
  },
  experimental: {
    // Admin photo uploads go through server actions, one photo (max 8 MB) at a time
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;

// Cloudflare Workers (OpenNext): lets `next dev` use the Worker's local bindings.
// Has no effect on `next build` or the Netlify deploy.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
