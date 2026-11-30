import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseSse } from './agent.ts'

test('SSE: tách sự kiện, giữ phần chưa trọn cho lần đọc sau', () => {
  const got: Array<[string, string]> = []
  const emit = (e: string, d: string) => { got.push([e, d]) }
  let tail = parseSse('event: delta\ndata: {"text":"Hel"}\n\nevent: delta\ndata: {"te', emit)
  assert.deepEqual(got, [['delta', '{"text":"Hel"}']])
  tail = parseSse(tail + 'xt":"lo"}\n\nevent: end\r\ndata: {}\r\n\r\n', emit)
  assert.equal(tail, '')
  assert.deepEqual(got.slice(1), [['delta', '{"text":"lo"}'], ['end', '{}']])
})
