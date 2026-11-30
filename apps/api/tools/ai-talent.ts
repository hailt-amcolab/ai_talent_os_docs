// Agent fixtures (/api/v1/me/agent/*, /api/v1/admin/agent/*). Development data only: the real path is sign-up → manager approval (EP01).
// Refuses NODE_ENV=production.
// No Talent needs a specific Manager ([KS] K77/K93: every Manager sees every Talent). The DB still needs WHO APPROVED the
// application (chk_talents_origin / chk_talent_applications_decision, BR-02), so an existing active Manager is used as approver
// (or --manager <loginUserId>; a demo approver login is created only when the DB has no Manager at all).
// Map one existing login (user ID = the "receiver code" on /pwa/home) to an in-use Talent; e-mail is read from Supabase Auth:
//   npm run ai:talent -- --talent <loginUserId> [--name 名前] [--birth 2000-01-01]
// Map EVERY login that has no role yet (e.g. the one you test with):
//   npm run ai:talent -- --all-logins
// Make an existing login an active Manager (for M-17 / admin agent tests; the admin routes also need a TOTP/aal2 session):
//   npm run ai:talent -- --make-manager <loginUserId>
// Or create N NEW confirmed Talent logins (needs SUPABASE_URL + SUPABASE_SECRET_KEY), passwords printed once:
//   npm run ai:talent -- --seed 3
import { parseArgs } from 'node:util'
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { createDatabase, type Database } from '../src/infra/database/client.ts'

const { values: a } = parseArgs({ options: { talent: { type: 'string' }, manager: { type: 'string' }, email: { type: 'string' }, name: { type: 'string', default: 'デモタレント' }, birth: { type: 'string', default: '2000-01-01' }, seed: { type: 'string' }, 'all-logins': { type: 'boolean' }, 'make-manager': { type: 'string' } } })
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to create Talent fixtures in production')

const supabaseAdmin = () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) throw new Error('Need SUPABASE_URL and SUPABASE_SECRET_KEY')
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
}

// The approver of the application (provenance only, not an assignment): given login, else any active Manager, else a new one.
async function approver(db: Database, managerLogin?: string): Promise<string> {
  if (managerLogin) {
    await db.$executeRaw`INSERT INTO app_private.auth_principals(auth_user_id,principal_kind) VALUES(${managerLogin}::uuid,'manager') ON CONFLICT (auth_user_id) DO NOTHING`
    await db.$executeRaw`INSERT INTO public.managers(auth_user_id) VALUES(${managerLogin}::uuid) ON CONFLICT (auth_user_id) DO NOTHING`
    return (await db.$queryRaw<Array<{ id: string }>>`SELECT id::text FROM public.managers WHERE auth_user_id=${managerLogin}::uuid`)[0].id
  }
  const [m] = await db.$queryRaw<Array<{ id: string }>>`SELECT id::text FROM public.managers WHERE is_active ORDER BY created_at LIMIT 1`
  if (m) return m.id
  const { data, error } = await supabaseAdmin().auth.admin.createUser({ email: `aicoach-approver-${randomBytes(3).toString('hex')}@example.com`, password: randomBytes(18).toString('base64url'), email_confirm: true })
  if (error || !data.user) throw new Error(`Could not create the approver login: ${error?.code ?? 'unknown'}`)
  return approver(db, data.user.id)
}

async function link(db: Database, t: { talent: string; manager?: string; email?: string; name?: string; birth: string }) {
  const existing = await db.$queryRaw<Array<{ id: string }>>`SELECT id::text FROM public.talents WHERE auth_user_id=${t.talent}::uuid`
  if (existing[0]) return existing[0].id
  const email = t.email ?? (await supabaseAdmin().auth.admin.getUserById(t.talent)).data.user?.email
  if (!email) throw new Error(`No e-mail for login ${t.talent}`)
  const name = t.name ?? email.split('@')[0].slice(0, 40)
  const managerId = await approver(db, t.manager)
  return db.$transaction(async tx => {
    const m = { id: managerId }
    await tx.$executeRaw`INSERT INTO app_private.auth_principals(auth_user_id,principal_kind) VALUES(${t.talent}::uuid,'talent')`
    const [app] = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO public.talent_applications(display_name,email,birth_date,status,decided_by_manager_id,decided_at)
      VALUES(${name},${email},${t.birth}::date,'approved',${m.id}::uuid,now()) RETURNING id::text`
    const [row] = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO public.talents(auth_user_id,account_type,display_name,birth_date,status,application_id,application_status)
      VALUES(${t.talent}::uuid,'talent',${name},${t.birth}::date,'in_use',${app.id}::uuid,'approved') RETURNING id::text`
    return row.id
  })
}

const db = createDatabase(process.env.DATABASE_URL!)
try {
  if (a.seed) {
    const n = Number(a.seed)
    if (!Number.isInteger(n) || n < 1 || n > 300) throw new Error('--seed must be 1..300')
    const admin = supabaseAdmin()
    const tag = randomBytes(3).toString('hex')
    const login = async (role: string) => {
      const email = `aicoach-${tag}-${role}@example.com`, password = randomBytes(9).toString('base64url') + 'a1'
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
      if (error || !data.user) throw new Error(`Could not create ${role} login: ${error?.code ?? 'unknown'}`)
      return { role, email, password, userId: data.user.id }
    }
    const rows: Array<Record<string, string>> = []
    const people = [['モモ', '2000-04-01'], ['ハナ', '2010-08-15'], ['ユイ', '1998-12-24']] // 2010 = under 18, to show the minor label
    for (let i = 0; i < n; i++) {
      const [base, birth] = people[i % people.length], name = n > 3 ? `${base}${String(i + 1).padStart(3, '0')}` : base
      const t = await login(`talent${String(i + 1).padStart(3, '0')}`)
      rows.push({ ...t, name, birth, talentId: await link(db, { talent: t.userId, email: t.email, name, birth }) })
    }
    console.table(rows)
  } else if (a['all-logins']) {
    // Supabase Auth (admin API) lists the logins; the ones with a role (manager/talent) are left alone.
    const admin = supabaseAdmin(), users: Array<{ id: string; email?: string }> = []
    for (let page = 1; ; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
      if (error) throw new Error(`listUsers failed: ${error.code ?? 'unknown'}`)
      users.push(...data.users); if (data.users.length < 200) break
    }
    const taken = new Set((await db.$queryRaw<Array<{ id: string }>>`SELECT auth_user_id::text AS id FROM app_private.auth_principals`).map(r => r.id))
    const rows: Array<Record<string, string>> = []
    for (const u of users.filter(u => !taken.has(u.id) && u.email)) rows.push({ login: u.email!, userId: u.id, talentId: await link(db, { talent: u.id, email: u.email, birth: a.birth! }) })
    console.table(rows.length ? rows : [{ result: 'every login already has a role' }])
  } else if (a['make-manager']) {
    console.log(JSON.stringify({ managerId: await approver(db, a['make-manager']) }))
  } else {
    if (!a.talent) throw new Error('Need --talent <loginUserId>, --all-logins, --seed N, or --make-manager')
    console.log(JSON.stringify({ talentId: await link(db, { talent: a.talent, manager: a.manager, email: a.email, name: a.name === 'デモタレント' ? undefined : a.name, birth: a.birth! }) }))
  }
} finally {
  await db.$disconnect()
}
