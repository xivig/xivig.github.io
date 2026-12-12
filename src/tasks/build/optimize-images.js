import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../..');

async function runBatched(items, limit, worker) {
    for (let i = 0; i < items.length; i += limit) {
        await Promise.all(items.slice(i, i + limit).map(worker));
    }
}

/**
 * Synchronizes image assets and generates WebP variants via Sharp (no Gulp required).
 */
export async function optimizeImagesTo(destDir = path.join(rootDir, 'dist/assets'), srcDir = path.join(rootDir, 'src/assets/images')) {
    if (!fs.existsSync(srcDir)) return { count: 0 };

    await fsp.mkdir(destDir, { recursive: true });
    await fsp.cp(srcDir, destDir, { recursive: true, force: true });

    let converted = 0;
    try {
        const sharp = (await import('sharp')).default;
        async function walk(dir) {
            const files = [];
            const items = await fsp.readdir(dir, { withFileTypes: true });
            for (const item of items) {
                const full = path.join(dir, item.name);
                if (item.isDirectory()) files.push(...await walk(full));
                else if (/\.(jpe?g|png)$/i.test(item.name)) files.push(full);
            }
            return files;
        }

        const images = await walk(srcDir);
        await runBatched(images, 12, async (img) => {
            const rel = path.relative(srcDir, img);
            const targetWebp = path.join(destDir, rel).replace(/\.(jpe?g|png)$/i, '.webp');
            const targetAvif = path.join(destDir, rel).replace(/\.(jpe?g|png)$/i, '.avif');
            try {
                await fsp.mkdir(path.dirname(targetWebp), { recursive: true });
                await Promise.all([
                    sharp(img).webp({ quality: 80 }).toFile(targetWebp),
                    sharp(img).avif({ quality: 58 }).toFile(targetAvif),
                ]);
                converted += 1;
            } catch {
                // Skip non-convertible raster format
            }
        });
        sharp.cache(false);
        sharp.concurrency(1);
    } catch {
        console.warn('   (Sharp WebP optimization skipped)');
    }
    return { count: converted };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    console.log('🖼️  Running modern Sharp WebP image optimizer...');
    optimizeImagesTo()
        .then(({ count }) => {
            console.log(`✅ Synchronized images and generated ${count} WebP assets in docs/assets/.`);
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Image optimization failed:', err);
            process.exit(1);
        });
}
