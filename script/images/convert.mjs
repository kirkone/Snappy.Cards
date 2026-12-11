// Converts the original images once into the files the app serves.
//
//   images/originals/<nnnn>.jpeg               input, kept outside git
//   src/Cards/public/images/snappy/<nnnn>/     output, committed
//     avatar.jpeg       square, for the avatar and the vCard photo
//     <width>.avif      backgrounds, only widths the original can fill
//   src/Cards/src/assets/snappy-images.json    list of images and widths
//
// Usage: npm ci && npm run convert   (in script/images)
// Existing output is kept; delete a folder to convert that image again.

import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { availableParallelism, EOL } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Spaces and other characters in the path stay as they are, on every system
const root = fileURLToPath(new URL("../../", import.meta.url));
const originals = join(root, "images/originals");
const output = join(root, "src/Cards/public/images/snappy");
const manifest = join(root, "src/Cards/src/assets/snappy-images.json");

const AVATAR_SIZE = 360;
const BACKGROUND_WIDTHS = [1024, 2048];

const exists = (path) => stat(path).then(
    () => true,
    () => false,
);

const convert = async (file) => {
    const id = file.replace(/\.jpe?g$/i, "");
    const source = join(originals, file);
    const target = join(output, id);
    const { width = 0 } = await sharp(source).metadata();
    // The smallest width is always made; larger ones only if the original is big enough
    const widths = BACKGROUND_WIDTHS.filter((w, i) => i === 0 || w <= width);

    await mkdir(target, { recursive: true });

    const avatar = join(target, "avatar.jpeg");
    if (!(await exists(avatar))) {
        await sharp(source)
            .rotate()
            .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover" })
            .jpeg({ quality: 80, mozjpeg: true })
            .toFile(avatar);
    }

    for (const w of widths) {
        const background = join(target, `${w}.avif`);
        if (!(await exists(background))) {
            await sharp(source)
                .rotate()
                .resize({ width: w, withoutEnlargement: true })
                .avif({ quality: 50, effort: 6 })
                .toFile(background);
        }
    }

    console.log(`${id}: avatar, ${widths.join(", ")}`);

    return { id, widths };
};

const files = (await readdir(originals)).filter((f) => /^\d{4}\.jpe?g$/i.test(f)).sort();
const queue = [...files];
const results = [];

await Promise.all(
    Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => {
        for (let file = queue.shift(); file; file = queue.shift()) {
            results.push(await convert(file));
        }
    }),
);

results.sort((a, b) => a.id.localeCompare(b.id));
// One image per line, in the format Biome expects
const lines = results.map((r) => `    { "id": "${r.id}", "widths": [${r.widths.join(", ")}] }`);
await writeFile(manifest, `[${EOL}${lines.join(`,${EOL}`)}${EOL}]${EOL}`);
console.log(`${results.length} images, list written to ${manifest}`);
