import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Only the public marketing bucket of our own Supabase project.
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/product-media/**", supabaseUrl)] : [],
  },
  experimental: {
    // Admin image uploads are capped at 4 MB in the action (hosting caps requests near 4.5 MB); default is 1 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
};

export default nextConfig;
