import { useEvaluationEnv } from './eval-env';

// npm run eval:start: the built server (npm run build first) on the
// evaluation database, in EGP, without editing backend/.env.
const db = useEvaluationEnv();
console.log(`Starting the API on the evaluation database "${db}" (EGP)`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('../../main');
