// Only the AI queue consumers: no schedules, no reaper, no outbox/e-mail, no video loop, so other people's rows on dev are not touched.
import { loadEnv } from '/app/dist/config/env.js';
import { createWorkerContainer } from '/app/dist/container.js';
import { runnerProcessors } from '/app/dist/ai-core/runner.js';
const c = await createWorkerContainer(loadEnv(process.env));
c.ai.queues.consume(runnerProcessors(c.ai.deps), { chat: 10, task: 10 });
console.log('eval worker started');
process.on('SIGTERM', async () => { await c.ai.stop(15000); process.exit(0); });
