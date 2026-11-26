import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Only the public marketing bucket of our own Supabase project.
    remotePatterns: supabaseUrl ? [new URL("/storage/v1/object/public/product-media/**", supabaseUrl)] : [],
  },
  experimental: {
    // Admin image uploads are capped at 5 MB in the action; the framework default is 1 MB.
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
