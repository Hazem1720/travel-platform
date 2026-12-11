// Writes the Swagger (OpenAPI) document to a file without a database:
// `preview: true` builds the module graph and route metadata only, so no
// provider runs and Mongo is never contacted. The frontend generates its
// typed API client from this file (frontend: npm run api:types).
//
// Usage: npm run openapi:export [-- <output path>]
import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

// The environment validation runs even in preview mode; these placeholders
// are never used to connect anywhere.
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:1/openapi-export';
process.env.JWT_SECRET ??= 'openapi-export-placeholder-secret-0123456789';
process.env.FRONTEND_URL ??= 'http://localhost:3001';
process.env.SEED_REFERENCE_ON_START = 'false';

async function main() {
  // Loaded here, after the placeholders above: ConfigModule reads the
  // environment as soon as the module file is imported.
  const { AppModule } = await import('../src/app.module');
  const { buildSwaggerDocument, configureApp } = await import(
    '../src/app.setup'
  );
  const out = resolve(process.argv[2] ?? '../docs/api/openapi.json');
  const app = await NestFactory.create(AppModule, {
    preview: true,
    logger: ['error'],
  });
  configureApp(app);
  const document = buildSwaggerDocument(app);
  writeFileSync(out, JSON.stringify(document, null, 2) + '\n');
  console.log(`Wrote ${Object.keys(document.paths).length} paths to ${out}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
