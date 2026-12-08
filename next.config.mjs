/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                hostname: 'yewtgcfblvdxhrqhzsea.supabase.co',
            },
        ],
        // Uploaded images get a unique filename, so a URL's content never changes.
        // Cache resized variants on Vercel for 31 days so Supabase is hit roughly
        // once per variant per month instead of once per visitor.
        minimumCacheTTL: 2678400,
        // WebP only (no AVIF) to keep the number of Vercel transformations low.
        formats: ['image/webp'],
        // Trimmed width buckets: fewer unique variants = fewer transformations.
        deviceSizes: [640, 828, 1080, 1200, 1920],
        imageSizes: [64, 128, 256, 384],
    },
};

export default nextConfig;
