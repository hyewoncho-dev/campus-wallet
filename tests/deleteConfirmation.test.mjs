import test from 'node:test'
import assert from 'node:assert/strict'
import { getDeleteCandidate } from '../src/utils/deleteConfirmation.js'

const entries = [
  { id: 'a1', description: '점심 식사', amount: 7000, category: '식비' },
  { id: 'b2', description: '카페', amount: 4500, category: '카페' },
]

test('삭제 확인: 선택한 지출만 반환한다', () => {
  const item = getDeleteCandidate(entries, 'b2')
  assert.deepEqual(item, { id: 'b2', description: '카페', amount: 4500 })
})

test('삭제 확인: 존재하지 않는 지출은 확인 대상으로 만들지 않는다', () => {
  assert.equal(getDeleteCandidate(entries, 'missing'), null)
})

test('삭제 확인: 잘못된 ID나 목록을 거부한다', () => {
  assert.equal(getDeleteCandidate(entries, ''), null)
  assert.equal(getDeleteCandidate(entries, null), null)
  assert.equal(getDeleteCandidate(null, 'a1'), null)
})

test('삭제 확인: 원본 기록은 수정하지 않는다', () => {
  const before = JSON.stringify(entries)
  const item = getDeleteCandidate(entries, 'a1')
  assert.equal(Object.isFrozen(item), true)
  assert.equal(JSON.stringify(entries), before)
})

test('삭제 확인: 잘못된 금액을 화면에 그대로 보여주지 않는다', () => {
  const item = getDeleteCandidate([{ id: 'x', description: '', amount: Infinity }], 'x')
  assert.equal(item.amount, 0)
  assert.equal(item.description, '이 지출')
})
