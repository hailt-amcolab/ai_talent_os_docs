import { MCPServerStreamableHttp, defineToolInputGuardrail, ToolGuardrailFunctionOutputFactory as G, type MCPServer } from '@openai/agents'
import type { AppRunContext } from '../tools/define.ts'

// The Manager assistant connects STRAIGHT to Supabase's official MCP server, read-only (agent_spec/ai-core ADR-18; client request
// relayed by the team 30/11/2026, not yet in the Q&A sheet). Opened from the worker (never hostedMcpTool) so every call passes here.
// Supabase's own limits: read_only (its read-only Postgres user), project_ref (one project), features=database. It CANNOT restrict
// schemas/tables/columns and does not know which Manager asks; the guard below is a TEXT check, not a security boundary (R-20).
export const SUPABASE_TOOLS = ['list_tables', 'execute_sql'] as const
const BLOCKED = /(^|[^a-z0-9_])"?(auth|storage|vault|supabase_functions|extensions)"?\s*\.|app_private"?\s*\.\s*"?(auth_|idempotency_requests|mcp_grants)/i

// Pure decision (unit-tested): who may call, and which SQL may go to Supabase.
export function decide(ctx: Pick<AppRunContext, 'actor' | 'channel'>, tool: string, args: string): { ok: true; sql: string | null } | { ok: false; reason: string; sql: string | null } {
  if (ctx.actor.kind !== 'manager' || ctx.channel !== 'manager_ui') return { ok: false, reason: 'MANAGER_ONLY', sql: null } // layer 3
  if (!(SUPABASE_TOOLS as readonly string[]).includes(tool)) return { ok: false, reason: 'TOOL_NOT_ALLOWED', sql: null }
  if (tool !== 'execute_sql') return { ok: true, sql: null }
  let parsed: unknown = null
  try { parsed = JSON.parse(args || '{}') } catch { /* checked as raw text below */ }
  // ponytail: parameter name per Supabase MCP ("query"); unknown shape → check the whole argument text, which only blocks more.
  const sql = typeof (parsed as { query?: unknown })?.query === 'string' ? (parsed as { query: string }).query : args
  if (!/^\s*(select|with)\b/i.test(sql)) return { ok: false, reason: 'SELECT_ONLY', sql }
  if (BLOCKED.test(sql)) return { ok: false, reason: 'SCHEMA_BLOCKED', sql }
  return { ok: true, sql }
}

const guard = defineToolInputGuardrail<AppRunContext>({
  name: 'supabase_scope',
  run: async ({ context, toolCall }) => {
    const ctx = context.context, d = decide(ctx, toolCall.name, toolCall.arguments)
    if (ctx.actor.kind === 'manager') await ctx.services.db.$executeRaw`INSERT INTO app_private.db_read_logs(manager_id,run_id,tool,sql_text,blocked)
      VALUES(${ctx.actor.managerId}::uuid,${ctx.runId}::uuid,${(SUPABASE_TOOLS as readonly string[]).includes(toolCall.name) ? toolCall.name : 'execute_sql'},${d.sql?.slice(0, 4000) ?? null},${!d.ok})`
    if (d.ok) return G.allow()
    return G.rejectContent(d.reason === 'MANAGER_ONLY' ? 'この操作はマネージャーだけが使えます。'
      : d.reason === 'SELECT_ONLY' ? 'SELECT 文だけ実行できます。' : 'このスキーマ・テーブルは参照できません。業務テーブルだけを SELECT してください。')
  },
})

export type SupabaseMcpEnv = { SUPABASE_MCP_TOKEN?: string; SUPABASE_PROJECT_REF?: string; SUPABASE_MCP_URL: string }
// null when not configured: the assistant simply has no Supabase tools (chat keeps working).
export function supabaseMcp(env: SupabaseMcpEnv): MCPServer | null {
  if (!env.SUPABASE_MCP_TOKEN || !env.SUPABASE_PROJECT_REF) return null
  const url = new URL(env.SUPABASE_MCP_URL)
  url.searchParams.set('project_ref', env.SUPABASE_PROJECT_REF); url.searchParams.set('read_only', 'true'); url.searchParams.set('features', 'database')
  return new MCPServerStreamableHttp({
    name: 'supabase', url: url.toString(), cacheToolsList: true,
    requestInit: { headers: { Authorization: `Bearer ${env.SUPABASE_MCP_TOKEN}` } },
    toolFilter: { allowedToolNames: [...SUPABASE_TOOLS] },
    toolInputGuardrails: [guard],
  })
}
