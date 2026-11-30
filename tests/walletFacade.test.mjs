import test from 'node:test'
import assert from 'node:assert/strict'
import { WalletFacade } from '../src/patterns/walletFacade.js'
import { ExpenseRepositoryAdapter } from '../src/patterns/expenseRepositoryAdapter.js'
import { createExpenseRecord } from '../src/patterns/expenseFactory.js'

const meal = {
  amount: 4500,
  category: '식비',
  description: '점심',
  date: '2026-11-30',
}

function setup({ expenseOverrides = {}, budgetOverrides = {} } = {}) {
  const calls = []
  const repository = {
    async getAll(userId) {
      calls.push(['expense.getAll', userId])
      return [{ id: 'old-1', ...meal, amount: '4500' }]
    },
    async add(userId, values) {
      calls.push(['expense.add', userId, values])
      return 'new-1'
    },
    async update(userId, id, values) {
      calls.push(['expense.update', userId, id, values])
    },
    async remove(userId, id) {
      calls.push(['expense.remove', userId, id])
    },
    ...expenseOverrides,
  }
  const budgets = {
    async getAll(userId) {
      calls.push(['budget.getAll', userId])
      return { '2026-11': 300000 }
    },
    async save(userId, month, value) {
      calls.push(['budget.save', userId, month, value])
    },
    ...budgetOverrides,
  }
  const facade = new WalletFacade({
    expenseAdapter: new ExpenseRepositoryAdapter(repository),
    budgetRepository: budgets,
    createExpenseRecord,
  })
  return { facade, calls }
}

test('Facade: 두 저장소를 한 번의 loadWallet 호출로 합쳐서 반환한다', async () => {
  const { facade, calls } = setup()
  const wallet = await facade.loadWallet('my-uid')
  assert.deepEqual(wallet, {
    expenses: [{ id: 'old-1', ...meal }],
    budgets: { '2026-11': 300000 },
  })
  assert.deepEqual(calls, [['expense.getAll', 'my-uid'], ['budget.getAll', 'my-uid']])
})

test('Facade: 지출과 예산 조회를 병렬로 시작한다', async () => {
  const started = []
  let finishExpense
  let finishBudget
  const expenseWait = new Promise((resolve) => { finishExpense = resolve })
  const budgetWait = new Promise((resolve) => { finishBudget = resolve })
  const { facade } = setup({
    expenseOverrides: { getAll: () => { started.push('expense'); return expenseWait } },
    budgetOverrides: { getAll: () => { started.push('budget'); return budgetWait } },
  })
  const pending = facade.loadWallet('uid-A')
  assert.deepEqual(started, ['expense', 'budget'])
  finishExpense([])
  finishBudget({})
  assert.deepEqual(await pending, { expenses: [], budgets: {} })
})

test('Facade: 지출 추가 시 Factory Method와 Adapter를 순서대로 사용한다', async () => {
  const { facade, calls } = setup()
  const added = await facade.saveExpense('uid-A', meal)
  assert.deepEqual(added, { id: 'new-1', ...meal })
  assert.deepEqual(calls, [['expense.add', 'uid-A', meal]])
})

test('Facade: 카페 입력은 카페 지출 객체로 변환해 저장한다', async () => {
  const { facade, calls } = setup()
  const cafe = { ...meal, category: '카페', description: '아이스라떼' }
  assert.deepEqual(await facade.saveExpense('uid-A', cafe), { id: 'new-1', ...cafe })
  assert.deepEqual(calls[0], ['expense.add', 'uid-A', cafe])
})

test('Facade: 수정 ID가 있으면 Adapter edit로 전달한다', async () => {
  const { facade, calls } = setup()
  const edited = { ...meal, amount: 8000 }
  assert.deepEqual(await facade.saveExpense('uid-A', edited, 'old-1'), { id: 'old-1', ...edited })
  assert.deepEqual(calls, [['expense.update', 'uid-A', 'old-1', edited]])
})

test('Facade: 지출 삭제는 Adapter를 통해 기존 Repository로 전달된다', async () => {
  const { facade, calls } = setup()
  await facade.removeExpense('uid-A', 'old-1')
  assert.deepEqual(calls, [['expense.remove', 'uid-A', 'old-1']])
})

test('Facade: 월별 예산 저장을 예산 Repository로 전달한다', async () => {
  const { facade, calls } = setup()
  await facade.saveBudget('uid-A', '2026-11', 350000)
  assert.deepEqual(calls, [['budget.save', 'uid-A', '2026-11', 350000]])
})

test('Facade: 지원하지 않는 카테고리는 Repository 저장 전에 거부한다', async () => {
  const { facade, calls } = setup()
  await assert.rejects(() => facade.saveExpense('uid-A', { ...meal, category: '모르는 분류' }), /카테고리/)
  assert.deepEqual(calls, [])
})

test('Facade: Firestore 저장소에서 발생한 실패를 숨기지 않고 전달한다', async () => {
  const { facade } = setup({
    expenseOverrides: { add: async () => { throw new Error('permission-denied') } },
  })
  await assert.rejects(() => facade.saveExpense('uid-A', meal), /permission-denied/)
})

test('Facade: 필수 서브시스템이 없으면 생성이 거부된다', () => {
  assert.throws(() => new WalletFacade(), /Adapter/)
  assert.throws(() => new WalletFacade({
    expenseAdapter: { list() {}, create() {}, edit() {}, delete() {} },
    budgetRepository: {},
    createExpenseRecord,
  }), /Repository/)
  assert.throws(() => new WalletFacade({
    expenseAdapter: { list() {}, create() {}, edit() {}, delete() {} },
    budgetRepository: { getAll() {}, save() {} },
  }), /Factory Method/)
})
