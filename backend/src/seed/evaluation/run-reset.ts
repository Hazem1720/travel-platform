import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { evaluationDate, useEvaluationEnv } from './eval-env';

// npm run eval:reset -- --date YYYY-MM-DD: deletes everything the
// evaluation changed (every collection except the official reference data
// and cached exchange rates), then seeds the Seed List again. Only ever runs
// on the evaluation database (eval-env.ts refuses any other).
const KEEP = new Set([
  'countries',
  'cities',
  'airports',
  'attractions',
  'currencies',
  'exchange_rates',
]);

async function run() {
  const D = evaluationDate();
  const db = useEvaluationEnv();
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../../app.module');
  const { seedEvaluation } = await import('./seed-evaluation');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const connection = app.get<Connection>(getConnectionToken());
    if (connection.db?.databaseName !== db) {
      throw new Error(
        `Connected to "${connection.db?.databaseName}", expected "${db}"`,
      );
    }
    const collections = await connection.db.listCollections().toArray();
    let cleared = 0;
    for (const c of collections) {
      if (KEEP.has(c.name) || c.name.startsWith('system.')) continue;
      await connection.db.collection(c.name).deleteMany({});
      cleared++;
    }
    console.log(
      `Cleared ${cleared} collections in "${db}"; seeding again for D = ${D}`,
    );
    const handout = await seedEvaluation(app, D);
    console.log(`Done. Handout with every login: ${handout}`);
  } finally {
    await app.close();
  }
}

run().catch((e) => {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exit(1);
});
