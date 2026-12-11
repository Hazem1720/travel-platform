import { evaluationDate, useEvaluationEnv } from './eval-env';

// npm run eval:seed -- --date YYYY-MM-DD (evaluation/README.md)
async function run() {
  const D = evaluationDate();
  const db = useEvaluationEnv();
  console.log(`Seeding evaluation database "${db}" for D = ${D}`);
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../../app.module');
  const { seedEvaluation } = await import('./seed-evaluation');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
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
