import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

// Import direction (agent_spec/ai-core/AI_CORE_ARCHITECTURE.md §8, AIC-T38). Fails `npm test` (and CI) on a wrong-way import.
// ponytail: regex over `from '…'`, `import '…'` and `import('…')`, not ESLint: no new dependency; the composition roots (container, server,
// worker), tests and modules/*/routes.ts (the module's own HTTP entry, TECH_STACK pattern) are exempt. Not checked: "write side of another module" and "no direct DB query in http/mcp" — review.
const SRC = dirname(new URL(import.meta.url).pathname)
const ENTRY = ['http/', 'mcp/']
const RULES: Array<{ layer: string[]; forbidden: string[] }> = [
  { layer: ['core/', 'infra/', 'config/'], forbidden: ['control/', 'modules/', 'ai/', ...ENTRY] },
  { layer: ['control/'], forbidden: ['modules/', 'ai/', ...ENTRY] },
  { layer: ['modules/'], forbidden: ['ai/agents', 'ai/tools/', 'ai/runtime/', 'ai/session/', ...ENTRY] },
  { layer: ['ai/'], forbidden: ENTRY },
]
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? (e.name === 'generated' ? [] : files(join(dir, e.name))) : e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [join(dir, e.name)] : [])

function violations(): string[] {
  const out: string[] = []
  for (const f of files(SRC)) {
    const from = relative(SRC, f)
    if (/^modules\/[^/]+\/routes\.ts$/.test(from)) continue
    const forbidden = RULES.filter(r => r.layer.some(l => from.startsWith(l))).flatMap(r => r.forbidden)
    if (!forbidden.length) continue
    for (const [, spec] of readFileSync(f, 'utf8').matchAll(/(?:\bfrom\s+|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const to = relative(SRC, resolve(dirname(f), spec))
      if (forbidden.some(p => to.startsWith(p))) out.push(`${from} → ${to}`)
    }
  }
  return out
}

test('import direction follows AI_CORE_ARCHITECTURE §8', () => { assert.deepEqual(violations(), []) })
