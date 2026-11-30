import test from 'node:test'
import assert from 'node:assert/strict'
import { ExpenseRepositoryAdapter } from '../src/patterns/expenseRepositoryAdapter.js'

const sample = {
  amount: 4500,
  category: '식비',
  description: '점심',
  date: '2026-11-30',
}

function stub(overrides = {}) {
  return {
    getAll: async () => [],
    add: async () => 'new-id',
    update: async () => undefined,
    remove: async () => undefined,
    ...overrides,
  }
}

test('Adapter: 기존 getAll을 화면용 list로 변환하고 금액 타입을 정규화한다', async () => {
  let requestedUser = null
  const adapter = new ExpenseRepositoryAdapter(stub({
    getAll: async (uid) => {
      requestedUser = uid
      return [{ id: 'expense-1', ...sample, amount: '4500' }]
    },
  }))
  const records = await adapter.list('uid-A')
  assert.equal(requestedUser, 'uid-A')
  assert.deepEqual(records, [{ id: 'expense-1', ...sample }])
  assert.equal(typeof records[0].amount, 'number')
})

test('Adapter: UI create가 기존 Repository add로 연결되고 저장할 필드만 전달한다', async () => {
  let args = null
  const adapter = new ExpenseRepositoryAdapter(stub({
    add: async (...received) => { args = received; return 'new-id' },
  }))
  const created = await adapter.create('uid-A', { ...sample, extra: '저장하면 안 되는 값' })
  assert.deepEqual(args, ['uid-A', sample])
  assert.deepEqual(created, { id: 'new-id', ...sample })
})

test('Adapter: UI edit가 기존 Repository update로 연결된다', async () => {
  let args = null
  const adapter = new ExpenseRepositoryAdapter(stub({
    update: async (...received) => { args = received },
  }))
  const changed = await adapter.edit('uid-A', 'expense-1', { ...sample, amount: 6000 })
  assert.deepEqual(args, ['uid-A', 'expense-1', { ...sample, amount: 6000 }])
  assert.deepEqual(changed, { id: 'expense-1', ...sample, amount: 6000 })
})

test('Adapter: UI delete가 기존 Repository remove로 연결된다', async () => {
  let args = null
  const adapter = new ExpenseRepositoryAdapter(stub({
    remove: async (...received) => { args = received },
  }))
  await adapter.delete('uid-A', 'expense-1')
  assert.deepEqual(args, ['uid-A', 'expense-1'])
})

test('Adapter: Firestore Timestamp 형태의 날짜도 화면 문자열로 변환한다', async () => {
  const adapter = new ExpenseRepositoryAdapter(stub({
    getAll: async () => [{
      id: 'old-record', ...sample,
      date: { toDate: () => new Date(2026, 10, 30, 9, 0, 0) },
    }],
  }))
  const records = await adapter.list('uid-A')
  assert.equal(records[0].date, '2026-11-30')
})

test('Adapter: 유효하지 않은 날짜·금액을 거부하고 기존 Repository 오류를 그대로 전달한다', async () => {
  const adapter = new ExpenseRepositoryAdapter(stub())
  await assert.rejects(() => adapter.create('uid-A', { ...sample, amount: -1 }), /금액/)
  await assert.rejects(() => adapter.create('uid-A', { ...sample, date: '2026/11/30' }), /날짜/)
  const failingAdapter = new ExpenseRepositoryAdapter(stub({
    getAll: async () => { throw new Error('permission-denied') },
  }))
  await assert.rejects(() => failingAdapter.list('uid-B'), /permission-denied/)
})

test('Adapter: 기존 Repository 필수 기능이 없으면 생성할 수 없다', () => {
  assert.throws(() => new ExpenseRepositoryAdapter({}), /Repository/)
})
