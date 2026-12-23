import { loadEnv } from '/app/dist/config/env.js'; import { createContainer } from '/app/dist/container.js';
const c = await createContainer(loadEnv(process.env));
const r = await c.control.transaction(async (tx) => {
  const posts = await tx.$executeRaw`UPDATE public.posts SET status='draft', scheduled_at=NULL, adopted_at=NULL WHERE status='scheduled' AND talent_id IN (SELECT id FROM public.talents WHERE display_name LIKE 'EVAL-2312-%')`;
  const talents = await tx.$executeRaw`UPDATE public.talents SET status='ended' WHERE display_name LIKE 'EVAL-2312-%' AND status<>'ended'`;
  return { posts, talents };
});
console.log(JSON.stringify(r)); process.exit(0);
