import { useEvaluationEnv } from './eval-env';

// npm run eval:start: the built server (npm run build first) on the
// evaluation database, in EGP, without editing backend/.env. Email stays on
// when backend/.env sets SMTP_HOST (the test inbox).
const db = useEvaluationEnv({ email: true });
console.log(
  `Starting the API on the evaluation database "${db}" (EGP, email ${process.env.SMTP_HOST ? 'on' : 'off'})`,
);
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('../../main');
