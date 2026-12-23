// Creates a handful of test talents (prefix EVAL-2312-) with the seed helpers of the BE; `end` closes them all.
import { randomUUID } from 'node:crypto';
import { loadEnv } from '/app/dist/config/env.js';
import { createContainer } from '/app/dist/container.js';
import { createSupabaseMediaStorage } from '/app/dist/infra/storage/supabase.js';
import { seedSlot, SEED_TRANSACTION_LIMITS } from '/app/dist/modules/auth/test-accounts.js';
import { encodeTalentProfileDocument } from '/app/dist/core/talent-profile-document.js';
const env = loadEnv(process.env); if (env.APP_ENV !== 'development') throw new Error('dev only');
const c = await createContainer(env, { transactionLimits: SEED_TRANSACTION_LIMITS });
const media = createSupabaseMediaStorage({ url: env.SUPABASE_URL, secretKey: env.SUPABASE_SECRET_KEY });
const P = {
  A: { profile: '24歳。東京在住の男性タレント。バンドでドラムを担当。', direction: '等身大で親しみやすい発信。音楽と日常。', hobbies_skills: 'ドラム、ギター、ラーメン巡り、街歩き', future_goals: 'ライブ会場をファンで埋めたい', tone: '明るくてフランク' },
  B: { profile: '22歳。女優を目指す女性タレント。カフェ店員の経験あり。', direction: 'おだやかで上品。カフェと本の世界観。', hobbies_skills: 'カフェ巡り、読書、フィルムカメラ', future_goals: '映画に出演したい', tone: 'やわらかく落ち着いた話し方' },
};
const mgr = await c.control.transaction((tx) => tx.$queryRaw`SELECT id::text FROM public.managers WHERE is_active AND display_name LIKE 'テスト%mgr-a' ORDER BY created_at LIMIT 1`);
const managerId = mgr[0].id;
const [mode, pw, ...slots] = process.argv.slice(2);
const out = [];
if (mode === 'end') {
  const n = await c.control.transaction((tx) => tx.$executeRaw`UPDATE public.talents SET status='ended', updated_at=now(), version=version+1 WHERE display_name LIKE 'EVAL-2312-%' AND status<>'ended'`);
  console.log(JSON.stringify({ ended: n }));
} else for (const s of slots) {
  const [name, prof] = s.split(':'); const slot = 'eval2312-' + name;
  const r = await seedSlot(c, { slot, accountType: 'talent', status: 'in_use', mustChangePassword: false, acknowledged: true, hasTestPassword: true, displayName: 'EVAL-2312-' + name }, 'aitos-eval@example.com', pw, { anchorId: managerId, assigneeId: managerId, assigneeSlot: 'eval' });
  if (!r.ok) { console.error(name, r.code); continue; }
  const email = `aitos-eval+aitos-${slot}@example.com`;
  const id = (await c.control.transaction((tx) => tx.$queryRaw`SELECT id::text FROM public.talents WHERE display_name=${'EVAL-2312-' + name}`))[0].id;
  const path = `talents/${id}/profile/v1.json`;
  await media.overwrite(path, encodeTalentProfileDocument(P[prof]));
  await c.control.transaction(async (tx) => {
    await tx.talentProfile.createMany({ data: [{ talentId: id, storagePath: path, updatedByManagerId: managerId, firstSavedAt: new Date(), version: 1n }], skipDuplicates: true });
    await tx.followerGoal.createMany({ data: [{ talentId: id, platform: 'instagram', targetCount: 10000, deadlineOn: null, updatedByManagerId: managerId }], skipDuplicates: true });
    const run = await tx.$queryRaw`INSERT INTO app_private.ai_runs (kind,talent_id,prompt_version,state,input,finished_at) VALUES ('daily_themes',${id}::uuid,'eval-seed','succeeded','{}'::jsonb,now()) RETURNING id::text`;
    const batch = randomUUID();
    const T = ['旅のお供に新作スイーツを選ぶ', '旅写真で見つけた小さな発見', '身近な場所で旅気分の一枚'];
    for (let i = 0; i < 3; i++) await tx.$executeRaw`INSERT INTO public.theme_suggestions (talent_id,batch_id,position,title,reason,suggested_on,ai_run_id) VALUES (${id}::uuid,${batch}::uuid,${i + 1},${T[i]},'旅と日常を組み合わせやすいから。',(now() AT TIME ZONE 'Asia/Tokyo')::date,${run[0].id}::uuid) ON CONFLICT DO NOTHING`;
  });
  out.push({ name, id, email });
}
if (out.length) console.log(JSON.stringify(out));
await c.closeDatabase(); process.exit(0);
