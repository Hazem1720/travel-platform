// npm run eval:files (from backend/): the IMG row of the evaluation Seed
// List, written to evaluation/output/files (git-ignored). Uses the sharp
// image library the frontend already installs.
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'frontend', 'package.json'));
const sharp = require('sharp');
const out = join(root, 'evaluation', 'output', 'files');
mkdirSync(out, { recursive: true });

const card = (label, w = 1200, h = 800, hue = 190) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="hsl(${hue} 60% 55%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 55% 30%)"/>
  </linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <text x="50%" y="52%" font-family="Arial" font-size="${Math.round(h / 9)}" font-weight="700" fill="white" text-anchor="middle">${label}</text>
</svg>`);

const files = [];
const save = async (name, buffer) => {
  writeFileSync(join(out, name), buffer);
  files.push(`${name} (${(statSync(join(out, name)).size / 1024).toFixed(0)} KB)`);
};

await save('valid.jpg', await sharp(card('valid.jpg')).jpeg({ quality: 85 }).toBuffer());
await save('valid.png', await sharp(card('valid.png', 900, 600, 30)).png().toBuffer());
for (let i = 1; i <= 6; i++) {
  await save(`image-${i}.jpg`, await sharp(card(`Image ${i} of 6`, 1200, 800, i * 50)).jpeg({ quality: 82 }).toBuffer());
}
await save('airline-logo.png', await sharp(card('DN', 512, 512, 210)).png().toBuffer());
// Over the 5 MB upload limit: random noise does not compress.
const w = 2600, h = 2000;
await save('big.jpg', await sharp(randomBytes(w * h * 3), { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 100 }).toBuffer());
// A real PDF, to be refused as "not an image".
const pdf = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 44>>stream
BT /F1 18 Tf 40 70 Td (Not an image) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF
`;
await save('doc.pdf', Buffer.from(pdf));

const big = statSync(join(out, 'big.jpg')).size;
if (big <= 5 * 1024 * 1024) throw new Error(`big.jpg is only ${big} bytes`);
console.log(`Test files in ${out}:\n  ${files.join('\n  ')}`);
