import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateDailySpendingGuide } from '../src/utils/dailySpending.js'

const guide = (overrides = {}) => calculateDailySpendingGuide({
  monthKey: '2026-12', budget: 300000, spent: 120000, today: '2026-12-01', ...overrides,
})

test('현재 월: 오늘을 포함한 남은 일수로 하루 권장 지출액을 계산한다', () => {
  assert.deepEqual(guide(), {
    status: 'current', daysLeft: 31, remaining: 180000, exceeded: false, dailyAllowance: 5806,
  })
})
test('월말에는 남은 하루 기준으로 계산한다', () => {
  assert.equal(guide({ today: '2026-12-31' }).dailyAllowance, 180000)
  assert.equal(guide({ today: '2026-12-31' }).daysLeft, 1)
})
test('미래 월은 해당 월 전체 일수를 사용한다', () => {
  const result = guide({ monthKey: '2027-02' })
  assert.equal(result.status, 'future')
  assert.equal(result.daysLeft, 28)
  assert.equal(result.dailyAllowance, Math.floor(180000 / 28))
})
test('지난달은 과거 기록으로 표시하고 하루 권장액을 계산하지 않는다', () => {
  const result = guide({ monthKey: '2026-11' })
  assert.equal(result.status, 'past')
  assert.equal(result.daysLeft, 0)
  assert.equal(result.dailyAllowance, null)
})
test('예산 초과 시 남은 예산은 음수, 하루 권장액은 0원이다', () => {
  const result = guide({ spent: 350000 })
  assert.equal(result.remaining, -50000)
  assert.equal(result.dailyAllowance, 0)
  assert.equal(result.exceeded, true)
})
test('예산이 정확히 소진되면 하루 권장액이 0원이다', () => {
  assert.equal(guide({ spent: 300000 }).dailyAllowance, 0)
})
test('윤년 2월 29일도 날짜와 남은 일수를 올바르게 계산한다', () => {
  const result = guide({ monthKey: '2028-02', today: '2028-02-29' })
  assert.equal(result.status, 'current')
  assert.equal(result.daysLeft, 1)
})
test('잘못된 날짜와 월은 계산 전에 거부한다', () => {
  assert.throws(() => guide({ today: '2026-02-30' }))
  assert.throws(() => guide({ monthKey: '2026-13' }))
  assert.throws(() => guide({ today: '2026-12-0x' }))
})
test('음수·문자열·무한대 예산 또는 지출을 거부한다', () => {
  assert.throws(() => guide({ budget: -1 }))
  assert.throws(() => guide({ spent: '10000' }))
  assert.throws(() => guide({ budget: Infinity }))
})
