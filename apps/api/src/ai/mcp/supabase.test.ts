import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decide, supabaseMcp } from './supabase.ts'
import { agentFor } from '../agents.ts'

// ADR-18: only the Manager assistant reaches Supabase MCP, and only SELECTs outside secret schemas/tables (text check).
const manager = { actor: { kind: 'manager', userId: 'u', managerId: 'm' }, channel: 'manager_ui' } as never
const sql = (q: string) => JSON.stringify({ query: q })

test('only a Manager on the admin screen may call (layer 3)', () => {
  const talent = { actor: { kind: 'talent', userId: 'u', talentId: 't', status: 'in_use' }, channel: 'talent' } as never
  const mcpChannel = { actor: { kind: 'manager', userId: 'u', managerId: 'm' }, channel: 'manager_mcp' } as never
  assert.deepEqual(decide(talent, 'list_tables', '{}'), { ok: false, reason: 'MANAGER_ONLY', sql: null })
  assert.equal(decide(mcpChannel, 'execute_sql', sql('SELECT 1')).ok, false)
  assert.equal(decide(manager, 'list_tables', '{}').ok, true)
  assert.equal(decide(manager, 'apply_migration', '{}').ok, false)
})

test('SELECT only; secret schemas and tables are rejected, business tables pass', () => {
  assert.equal(decide(manager, 'execute_sql', sql('SELECT display_name FROM public.talents LIMIT 10')).ok, true)
  assert.equal(decide(manager, 'execute_sql', sql('with x as (select 1) select * from x')).ok, true)
  for (const q of ['DELETE FROM public.talents', 'UPDATE public.talents SET status = 1', 'DROP TABLE public.talents',
    'SELECT email FROM auth.users', 'select * from "auth"."users"', 'SELECT * FROM storage.objects', 'SELECT * FROM vault.secrets',
    'SELECT * FROM app_private.mcp_grants', 'SELECT * FROM app_private.idempotency_requests',
    'SELECT * FROM app_private.auth_principals']) assert.equal(decide(manager, 'execute_sql', sql(q)).ok, false, q)
  assert.equal(decide(manager, 'execute_sql', '{"sql":"SELECT * FROM auth.users"}').ok, false) // unknown arg name: whole text checked
})

test('Supabase MCP is attached to the Manager assistant only (layer 2); unset env → no server', () => {
  assert.equal(supabaseMcp({ SUPABASE_MCP_URL: 'https://mcp.supabase.com/mcp' }), null)
  const server = supabaseMcp({ SUPABASE_MCP_TOKEN: 'sbp_' + 'x'.repeat(40), SUPABASE_PROJECT_REF: 'abcdefghijklmnopqrst', SUPABASE_MCP_URL: 'https://mcp.supabase.com/mcp' })
  assert.ok(server)
  const cfg = { model: 'fake', maxOutputTokens: 100, reasoningEffort: 'low' as const, writesEnabled: false, managerMcp: [server!] }
  assert.equal(agentFor('talent', cfg).mcpServers.length, 0)
  assert.equal(agentFor('manager_ui', cfg).mcpServers.length, 1)
})
