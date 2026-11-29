import test from 'node:test'
import assert from 'node:assert/strict'
import { BudgetMonitor, BudgetStatusObserver, BudgetAdviceObserver } from '../src/patterns/budgetMonitor.js'

const observe = () => {
  const monitor = new BudgetMonitor()
  const status = []
  const advice = []
  const statusObserver = new BudgetStatusObserver((value) => status.push(value))
  const adviceObserver = new BudgetAdviceObserver((value) => advice.push(value))
  monitor.register(statusObserver)
  monitor.register(adviceObserver)
  return { monitor, status, advice, statusObserver, adviceObserver }
}

test('예산 70% 미만은 정상 상태를 통지한다', () => {
  const { monitor, status, advice } = observe()
  monitor.setBudget({ month: '2026-11', budget: 100000, spent: 69000 })
  assert.equal(status.at(-1).status, 'good')
  assert.equal(status.at(-1).percent, 69)
  assert.equal(advice.length, 1)
})

test('70% 이상은 주의, 100% 이상은 한도 도달, 이후 정상 상태로 전환한다', () => {
  const { monitor, status } = observe()
  monitor.setBudget({ month: '2026-11', budget: 100000, spent: 70000 })
  monitor.setBudget({ month: '2026-11', budget: 100000, spent: 100000 })
  monitor.setBudget({ month: '2026-11', budget: 100000, spent: 40000 })
  assert.deepEqual(status.map((s) => s.status), ['warning', 'over', 'good'])
})

test('동일한 예산/지출은 중복 통지하지 않는다', () => {
  const { monitor, status } = observe()
  monitor.setBudget({ month: '2026-11', budget: 500000, spent: 10000 })
  monitor.setBudget({ month: '2026-11', budget: 500000, spent: 10000 })
  assert.equal(status.length, 1)
})

test('구독 해제한 Observer는 더 이상 통지를 받지 않는다', () => {
  const { monitor, status, advice, adviceObserver } = observe()
  monitor.setBudget({ month: '2026-11', budget: 500000, spent: 10000 })
  monitor.unregister(adviceObserver)
  monitor.setBudget({ month: '2026-11', budget: 500000, spent: 400000 })
  assert.equal(status.length, 2)
  assert.equal(advice.length, 1)
})

test('늦게 등록한 Observer도 현재 상태를 전달받는다', () => {
  const monitor = new BudgetMonitor()
  monitor.setBudget({ month: '2026-11', budget: 100000, spent: 100000 })
  const updates = []
  monitor.register(new BudgetStatusObserver((notice) => updates.push(notice)))
  assert.equal(updates.length, 1)
  assert.equal(updates[0].status, 'over')
})
