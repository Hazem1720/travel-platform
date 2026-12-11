import { createHash, randomBytes } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { deflateSync } from 'zlib';

// Shared by the final-evaluation scripts (evaluation/README.md):
//
//   npm run eval:seed  -- --date 2026-12-20   seed every Seed List row
//   npm run eval:reset -- --date 2026-12-20   wipe the evaluation data, seed again
//   npm run eval:slot                         re-apply the expiring rows
//   npm run eval:start                        run the built server on it
//
// They only ever touch the separate evaluation database: EVAL_MONGODB_URI
// from backend/.env, or MONGODB_URI with its database renamed to
// "wayfare-eval". The database name must contain "eval" and differ from
// MONGODB_URI's, so the shared database can never be wiped by mistake.

export const EVAL_DB_DEFAULT = 'wayfare-eval';
export const PLATFORM_CURRENCY = 'EGP';

/** backend/.env values, without overriding what the shell already set. */
export function loadDotEnv(path = join(process.cwd(), '.env')): void {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!m || line.trim().startsWith('#')) continue;
    let value = m[2];
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

function databaseName(uri: string): string {
  const m = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri);
  return m ? decodeURIComponent(m[1]) : '';
}

function withDatabase(uri: string, name: string): string {
  const m = /^(mongodb(?:\+srv)?:\/\/[^/?]+)(\/[^?]*)?(\?.*)?$/.exec(uri);
  if (!m) throw new Error('MONGODB_URI is not a MongoDB connection string');
  return `${m[1]}/${name}${m[3] ?? ''}`;
}

/** The evaluation database's connection string and name (never printed). */
export function evalDatabase(): { uri: string; name: string } {
  const shared = process.env.MONGODB_URI ?? '';
  const uri =
    process.env.EVAL_MONGODB_URI ||
    (shared ? withDatabase(shared, EVAL_DB_DEFAULT) : '');
  if (!uri) {
    throw new Error('Set MONGODB_URI (or EVAL_MONGODB_URI) in backend/.env');
  }
  const name = databaseName(uri);
  if (!/eval/i.test(name)) {
    throw new Error(
      `Refusing to use database "${name}": the evaluation database name must contain "eval"`,
    );
  }
  if (
    shared &&
    databaseName(shared) === name &&
    shared.split('?')[0] === uri.split('?')[0]
  ) {
    throw new Error('EVAL_MONGODB_URI must not be the shared MONGODB_URI');
  }
  return { uri, name };
}

/**
 * Points this process at the evaluation database, in EGP. Email is off unless
 * `email` is true: the seed scripts must not email the evaluation accounts,
 * but the running server (eval:start) keeps the SMTP test inbox from
 * backend/.env so the email bonuses (GEN-01-B, ACC-02, ACC-07) can be shown.
 * Must run before AppModule is imported (ConfigModule reads process.env then).
 */
export function useEvaluationEnv({ email = false } = {}): string {
  loadDotEnv();
  const db = evalDatabase();
  process.env.MONGODB_URI = db.uri;
  process.env.PLATFORM_CURRENCY = PLATFORM_CURRENCY;
  if (!email) process.env.SMTP_HOST = '';
  return db.name;
}

// --- Dates ------------------------------------------------------------------

const DAY = 86_400_000;

/** D from --date YYYY-MM-DD (or --date=YYYY-MM-DD). */
export function evaluationDate(argv = process.argv): string {
  const i = argv.findIndex((a) => a === '--date' || a.startsWith('--date='));
  const value =
    i < 0 ? '' : argv[i].includes('=') ? argv[i].split('=')[1] : argv[i + 1];
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ||
    Number.isNaN(Date.parse(value))
  ) {
    throw new Error('Give the evaluation date: --date YYYY-MM-DD');
  }
  return value;
}

/** date + n days, as YYYY-MM-DD. */
export function plusDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY)
    .toISOString()
    .slice(0, 10);
}

// --- Output (git-ignored: evaluation/output) --------------------------------

export const OUTPUT_DIR = join(process.cwd(), '..', 'evaluation', 'output');

export function writeOutput(name: string, content: string | Buffer): string {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const path = join(OUTPUT_DIR, name);
  writeFileSync(path, content);
  return path;
}

/**
 * One password per account key, kept in evaluation/output/credentials.json so
 * a reset gives the same logins. Letters and digits only (PASSWORD_REGEX).
 */
export function passwordsFor(keys: string[]): Record<string, string> {
  const path = join(OUTPUT_DIR, 'credentials.json');
  const saved: Record<string, string> = existsSync(path)
    ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, string>)
    : {};
  for (const key of keys) {
    if (!saved[key]) {
      saved[key] = `Eval${randomBytes(6).toString('hex')}9`;
    }
  }
  writeOutput('credentials.json', JSON.stringify(saved, null, 2) + '\n');
  return saved;
}

// --- Images -----------------------------------------------------------------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/**
 * A small valid PNG: a sky-to-ground gradient whose colours come from the
 * label, so every seeded photo looks different. Enough for upload checks.
 */
export function makePng(label: string, width = 480, height = 320): Buffer {
  const h = createHash('md5').update(label).digest();
  const top = [h[0], h[1], h[2]];
  const bottom = [h[3] >> 1, h[4] >> 1, h[5] >> 1];
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1);
    const row = y * (width * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const band = Math.floor(((x + y) / 40) % 2) * 12;
      for (let c = 0; c < 3; c++) {
        raw[row + 1 + x * 3 + c] = Math.min(
          255,
          Math.round(top[c] * (1 - t) + bottom[c] * t) + band,
        );
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // truecolour
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** makePng as an upload, for the services' image methods. */
export function pngUpload(label: string) {
  const buffer = makePng(label);
  return {
    originalname: `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
    mimetype: 'image/png',
    size: buffer.length,
    buffer,
  };
}
