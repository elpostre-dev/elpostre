import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdminSession } from "@/lib/auth";
import sharp from 'sharp';

export const runtime = 'nodejs';

const MAX_DIMENSION = 2000;
const RESIZABLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/tiff']);

/**
 * Extensions for files stored as-is. The extension matters: `next/image` (and `PublicImage`)
 * skip the optimizer for `.svg` URLs, which the optimizer would otherwise reject.
 */
const PASSTHROUGH_EXTENSIONS: Record<string, string> = {
    'image/svg+xml': '.svg',
    'image/gif': '.gif',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/avif': '.avif',
};

/**
 * Resize to at most 2000px and convert to WebP before storing, so Supabase never holds
 * multi-MB camera originals. Falls back to the original file if processing fails
 * or the type is not a raster photo (e.g. SVG, GIF).
 */
async function prepareImage(file: File): Promise<{ body: Buffer; contentType: string; extension: string }> {
    const original = Buffer.from(await file.arrayBuffer());
    if (!RESIZABLE_TYPES.has(file.type)) {
        return { body: original, contentType: file.type, extension: PASSTHROUGH_EXTENSIONS[file.type] ?? '' };
    }
    try {
        const body = await sharp(original)
            .rotate() // apply EXIF orientation from phone photos
            .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 85 })
            .toBuffer();
        return { body, contentType: 'image/webp', extension: '.webp' };
    } catch (err) {
        console.error('Image processing failed, uploading original:', err);
        return { body: original, contentType: file.type, extension: PASSTHROUGH_EXTENSIONS[file.type] ?? '' };
    }
}

// Initialize Supabase Client
const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY! // Use Service Role Key for uploads
);

export async function POST(req: NextRequest) {
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    try {
        const formData = await req.formData();
        const files = formData.getAll('files') as File[];

        if (!files.length) {
            return NextResponse.json({ error: 'No files provided' }, { status: 400 });
        }

        const imageUrls: string[] = [];

        for (const file of files) {
            const { body, contentType, extension } = await prepareImage(file);
            // Unique name per upload: a URL's content never changes, which makes long caching safe.
            const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-product${extension}`;

            const { error } = await supabase.storage
                .from('all/new') // Change to your Supabase bucket name
                .upload(filePath, body, {
                    contentType,
                    cacheControl: '31536000', // 1 year; safe because filenames are unique
                });

            if (error) {
                console.error('Supabase Upload Error:', error);
                continue;
            }

            const publicUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/all/new/${filePath}`;
            console.log('Public URL:', publicUrl);
            imageUrls.push(publicUrl);
        }

        return NextResponse.json({ imageUrls });
    } catch (error) {
        console.error('Upload error:', error);
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
    }
}
