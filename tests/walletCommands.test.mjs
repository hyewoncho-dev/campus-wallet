import test from 'node:test'
import assert from 'node:assert/strict'
import {
  WalletCommand,
  AddExpenseCommand,
  EditExpenseCommand,
  DeleteExpenseCommand,
  SaveBudgetCommand,
  WalletCommandInvoker,
} from '../src/patterns/walletCommands.js'
import { WalletFacade } from '../src/patterns/walletFacade.js'

const sample = () => ({
  amount: 4500,
  category: '식비',
  description: '학식',
  date: '2026-11-30',
})

function fakeReceiver(calls) {
  return {
    async saveExpense(...args) {
      calls.push(['saveExpense', ...args])
      return { id: args[2] || 'new-id', ...args[1] }
    },
    async removeExpense(...args) {
      calls.push(['removeExpense', ...args])
    },
    async saveBudget(...args) {
      calls.push(['saveBudget', ...args])
    },
  }
}

test('Command: 4가지 구체 명령은 모두 추상 Command를 구현한다', () => {
  const commands = [
    new AddExpenseCommand({ userId: 'u1', input: sample() }),
    new EditExpenseCommand({ userId: 'u1', expenseId: 'e1', input: sample() }),
    new DeleteExpenseCommand({ userId: 'u1', expenseId: 'e1' }),
    new SaveBudgetCommand({ userId: 'u1', monthKey: '2026-11', amount: 300000 }),
  ]
  for (const cmd of commands) assert.ok(cmd instanceof WalletCommand)
  assert.equal(new Set(commands.map(c => c.constructor)).size, 4)
})

test('Command: 지출 추가 명령은 Invoker를 거쳐 Facade에 저장을 요청한다', async () => {
  const calls = []
  const invoker = new WalletCommandInvoker(fakeReceiver(calls))
  const input = sample()
  const result = await invoker.execute(new AddExpenseCommand({ userId: 'u1', input }))
  assert.equal(result.id, 'new-id')
  assert.deepEqual(calls, [['saveExpense', 'u1', input]])
})

test('Command: 수정 명령은 지출 ID를 전달해 추가와 구분한다', async () => {
  const calls = []
  const result = await new WalletCommandInvoker(fakeReceiver(calls)).execute(
    new EditExpenseCommand({ userId: 'u2', expenseId: 'e5', input: sample() })
  )
  assert.equal(result.id, 'e5')
  assert.deepEqual(calls, [['saveExpense', 'u2', sample(), 'e5']])
})

test('Command: 삭제 명령은 동일한 사용자와 지출 ID로 삭제를 요청한다', async () => {
  const calls = []
  await new WalletCommandInvoker(fakeReceiver(calls)).execute(
    new DeleteExpenseCommand({ userId: 'u7', expenseId: 'e3' })
  )
  assert.deepEqual(calls, [['removeExpense', 'u7', 'e3']])
})

test('Command: 예산 저장 명령은 월과 금액을 전달한다', async () => {
  const calls = []
  await new WalletCommandInvoker(fakeReceiver(calls)).execute(
    new SaveBudgetCommand({ userId: 'u1', monthKey: '2026-11', amount: 360000 })
  )
  assert.deepEqual(calls, [['saveBudget', 'u1', '2026-11', 360000]])
})

test('Command: 입력 객체를 나중에 바꿔도 명령 생성 시점의 데이터가 유지된다', async () => {
  const input = sample()
  const command = new AddExpenseCommand({ userId: 'u1', input })
  input.amount = 999999
  const calls = []
  await new WalletCommandInvoker(fakeReceiver(calls)).execute(command)
  assert.equal(calls[0][2].amount, 4500)
  assert.ok(Object.isFrozen(command.input))
  assert.ok(Object.isFrozen(command))
})

test('Command: 일반 객체와 임의 콜백을 명령으로 실행하지 않는다', async () => {
  const invoker = new WalletCommandInvoker(fakeReceiver([]))
  await assert.rejects(invoker.execute({ execute: async () => {} }), /WalletCommand/)
  await assert.rejects(invoker.execute(null), /WalletCommand/)
})

test('Command: 필수 기능이 없는 Receiver를 사용할 수 없다', () => {
  assert.throws(() => new WalletCommandInvoker({ saveExpense() {} }), /필수 기능/)
  assert.throws(() => new WalletCommandInvoker(null), /필수 기능/)
})

test('Command: Firebase 저장 실패는 UI까지 전달되어 실패 처리를 할 수 있다', async () => {
  const receiver = fakeReceiver([])
  receiver.saveExpense = async () => { throw new Error('Firestore permission denied') }
  await assert.rejects(
    new WalletCommandInvoker(receiver).execute(new AddExpenseCommand({ userId: 'u1', input: sample() })),
    /Firestore permission denied/
  )
})

test('Command: 필수 사용자·지출 ID와 입력이 없으면 명령을 만들지 않는다', () => {
  assert.throws(() => new AddExpenseCommand({ userId: '', input: sample() }), /사용자 ID/)
  assert.throws(() => new AddExpenseCommand({ userId: 'u1' }), /입력 객체/)
  assert.throws(() => new EditExpenseCommand({ userId: 'u1', expenseId: '', input: sample() }), /지출 ID/)
  assert.throws(() => new DeleteExpenseCommand({ userId: 'u1' }), /지출 ID/)
  assert.throws(() => new SaveBudgetCommand({ userId: 'u1', monthKey: '', amount: 300000 }), /예산 월/)
})

test('Command: 추상 Command는 직접 실행할 수 없다', async () => {
  await assert.rejects(new WalletCommand().execute(fakeReceiver([])), /구체 명령/)
})

test('Command + Facade: 통합 호출이 Factory Method와 Adapter를 통해 실제 입력을 전달한다', async () => {
  const calls = []
  const adapter = {
    async list() { return [] },
    async create(uid, record) { calls.push(['create', uid, record]); return { id: 'saved', ...record } },
    async edit(uid, id, record) { calls.push(['edit', uid, id, record]); return { id, ...record } },
    async delete(uid, id) { calls.push(['delete', uid, id]) },
  }
  const budgetRepo = {
    async getAll() { return {} },
    async save(uid, month, amount) { calls.push(['budget', uid, month, amount]) },
  }
  const facade = new WalletFacade({
    expenseAdapter: adapter,
    budgetRepository: budgetRepo,
    createExpenseRecord: (input) => ({ ...input }),
  })
  const invoker = new WalletCommandInvoker(facade)
  const saved = await invoker.execute(new AddExpenseCommand({ userId: 'u1', input: sample() }))
  await invoker.execute(new EditExpenseCommand({ userId: 'u1', expenseId: saved.id, input: { ...sample(), amount: 5000 } }))
  await invoker.execute(new DeleteExpenseCommand({ userId: 'u1', expenseId: saved.id }))
  await invoker.execute(new SaveBudgetCommand({ userId: 'u1', monthKey: '2026-11', amount: 200000 }))
  assert.deepEqual(calls.map(c => c[0]), ['create', 'edit', 'delete', 'budget'])
  assert.equal(calls[0][2].amount, 4500)
  assert.equal(calls[1][3].amount, 5000)
})
