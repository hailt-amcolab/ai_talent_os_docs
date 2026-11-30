import { apiFetch, apiStream } from './client.ts'
import type { components } from './schema'
export type AgentRun = components['schemas']['AgentRun']
export type AgentMessage = components['schemas']['AgentMessage']
export type Proposal = components['schemas']['Proposal']
export type AgentRole = 'talent' | 'manager'
// The route decides the role (Talent /me, Manager /admin with an MFA session), never a body field (agent_spec/ai-core/API_DESIGN.md §2).
const base = (role: AgentRole) => role === 'talent' ? '/api/v1/me/agent' : '/api/v1/admin/agent'
const id = encodeURIComponent
export type RunEvent = { event: 'delta'; text: string } | { event: 'state' | 'end'; run: AgentRun }

// Split an SSE byte stream into events (only the `event:`/`data:` fields the BE sends). Returns the unparsed tail.
export function parseSse(buffer: string, emit: (event: string, data: string) => void): string {
  const blocks = buffer.split(/\r?\n\r?\n/)
  const tail = blocks.pop() ?? ''
  for (const b of blocks) {
    let event = 'message'; const data: string[] = []
    for (const line of b.split(/\r?\n/)) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
    }
    if (data.length) emit(event, data.join('\n'))
  }
  return tail
}

// Live view of one run (ADR-15): deltas are only a preview, `state`/`end` carry the run read from the DB.
// Resolves true when `end` arrived, false when the stream closed early; throws on a network/HTTP error → caller falls back to polling.
async function stream(token: string, role: AgentRole, run: string, onEvent: (e: RunEvent) => void, signal: AbortSignal): Promise<boolean> {
  const res = await apiStream(`${base(role)}/runs/${id(run)}/stream`, { token, signal, headers: { Accept: 'text/event-stream' } })
  if (!res.body) return false
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = '', ended = false
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return ended
    buffer = parseSse(buffer + value, (event, data) => {
      if (event === 'delta') onEvent({ event, text: (JSON.parse(data) as { text: string }).text })
      else if (event === 'state' || event === 'end') { ended ||= event === 'end'; onEvent({ event, run: JSON.parse(data) as AgentRun }) }
    })
  }
}

export const agentApi = {
  stream,
  conversation: (token: string, role: AgentRole, requestKey: string) => apiFetch<components['schemas']['AgentConversation']>(`${base(role)}/conversations`, { token, method: 'POST', body: { requestKey } }),
  send: (token: string, role: AgentRole, conv: string, requestKey: string, body: string) => apiFetch<AgentRun>(`${base(role)}/conversations/${id(conv)}/messages`, { token, method: 'POST', body: { requestKey, body } }),
  messages: (token: string, role: AgentRole, conv: string) => apiFetch<{ items: AgentMessage[]; pending: AgentMessage[] }>(`${base(role)}/conversations/${id(conv)}/messages?limit=100`, { token }),
  runs: (token: string, role: AgentRole, conv: string) => apiFetch<{ items: AgentRun[] }>(`${base(role)}/conversations/${id(conv)}/runs`, { token }),
  cancel: (token: string, role: AgentRole, run: string, requestKey: string) => apiFetch<AgentRun>(`${base(role)}/runs/${id(run)}/cancel`, { token, method: 'POST', body: { requestKey } }),
  // Proposals are confirmed at the Business Control Plane: the confirm IS the save, with its receipt (no AI run is woken).
  proposal: (token: string, p: string) => apiFetch<Proposal>(`/api/v1/admin/proposals/${id(p)}`, { token }),
  confirm: (token: string, p: string, proposalHash: string, requestKey: string) => apiFetch(`/api/v1/admin/proposals/${id(p)}/confirm`, { token, method: 'POST', body: { requestKey, proposalHash } }),
  reject: (token: string, p: string, requestKey: string) => apiFetch(`/api/v1/admin/proposals/${id(p)}/reject`, { token, method: 'POST', body: { requestKey } }),
}
