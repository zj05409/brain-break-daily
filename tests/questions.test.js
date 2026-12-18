import test from 'node:test'
import assert from 'node:assert/strict'
import { today, daily, illustration, bank, DAY } from '../docs/questions.js'
import { allowed, write, survey } from '../docs/metrics.js'

test('北京时间跨日换题，四类各 14 题', () => {
  const midnight = Date.parse('2026-12-18T16:00:00Z')
  assert.equal(today(midnight), today(midnight - 1) + 1)
  assert.equal(today(midnight - 1), today(midnight - DAY))
  assert.deepEqual(
    bank.map((list) => list.length),
    [14, 14, 14, 14],
  )
  const seen = new Set()
  for (let i = 0; i < 14; i++) {
    const day = today(midnight - 1) + i
    for (const [index, q] of daily(day).entries()) {
      assert.ok(q.title && q.prompt && q.explanation)
      assert.equal(q.choices.length, 3)
      assert.equal(new Set(q.choices).size, 3)
      assert.equal(q.choices[q.correct], bank[index][i][2])
      if (index === 3) assert.match(illustration(q.diagram), /aria-label=/)
      seen.add(q.prompt)
    }
    assert.deepEqual(
      daily(day).map((q) => q.title),
      daily(day + 14).map((q) => q.title),
    )
  }
  assert.equal(seen.size, 56)
})
test('反馈字段白名单拒绝题目答案和任意文本', async () => {
  assert.ok(survey.every(([k, , options]) => options.every((_, i) => allowed.has(k + i))))
  for (const k of ['score', 'answer', 'id', 'free text', 'family_score', 'price99'])
    await assert.rejects(write([k]), /指标无效/)
})
