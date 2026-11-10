import type { NextConfig } from "next";

// Pack images uploaded in admin live in Supabase Storage.
const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://example.supabase.co');

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: supabase.hostname, pathname: '/storage/v1/object/public/pack-images/**' }],
  },
};

export default nextConfig;
