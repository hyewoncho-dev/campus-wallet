import test from 'node:test'
import assert from 'node:assert/strict'
import {
  daysInMonth, isValidMonthKey, isValidDateKey, validateLivingEvent,
  getCalendarOccurrences, summarizeLivingMonth, makeLivingCalendarCells,
} from '../src/utils/livingCalendar.js'

const sample = { id: 'rent1', title: '월세', type: 'fixed', amount: 350000, date: '2026-12-31', repeat: 'monthly' }

test('윤년 2월 말일은 29일, 평년은 28일이다', () => {
  assert.equal(daysInMonth(2028, 2), 29)
  assert.equal(daysInMonth(2027, 2), 28)
})
test('잘못된 월/날짜 및 2월 30일은 거부한다', () => {
  assert.equal(isValidMonthKey('2026-13'), false)
  assert.equal(isValidMonthKey('2026-12'), true)
  assert.equal(isValidDateKey('2027-02-30'), false)
  assert.equal(isValidDateKey('2028-02-29'), true)
})
test('정상적인 고정 지출을 보존하고 제목 앞뒤 공백을 정리한다', () => {
  assert.deepEqual(validateLivingEvent({ ...sample, title: '  월세  ' }), {
    title: '월세', type: 'fixed', date: '2026-12-31', repeat: 'monthly', amount: 350000,
  })
})
test('잘못된 제목/종류/반복 형태는 거부한다', () => {
  for (const overrides of [{ title: '' }, { title: '가'.repeat(41) }, { type: 'free' }, { repeat: 'yearly' }]) {
    assert.throws(() => validateLivingEvent({ ...sample, ...overrides }))
  }
})
test('금액 음수/소수/과학적 표기/무한대/문자는 거부한다', () => {
  for (const amount of [-1, 1.1, '1e5', Infinity, 'abc', '']) {
    assert.throws(() => validateLivingEvent({ ...sample, amount }))
  }
})
test('0원 일정과 정수 문자열 금액도 허용한다', () => {
  assert.equal(validateLivingEvent({ ...sample, amount: '0' }).amount, 0)
  assert.equal(validateLivingEvent({ ...sample, amount: '1000' }).amount, 1000)
})
test('매월 31일 일정은 2월 말일로 조정된다', () => {
  const occurrences = getCalendarOccurrences([sample], '2027-02')
  assert.equal(occurrences[0].date, '2027-02-28')
  assert.equal(occurrences[0].sourceDate, '2026-12-31')
})
test('반복 일정은 최초 등록 월 이전에 표시하지 않는다', () => {
  assert.deepEqual(getCalendarOccurrences([sample], '2026-11'), [])
})
test('한 번만 등록한 일정은 지정한 달에만 표시한다', () => {
  const one = { ...sample, repeat: 'once' }
  assert.equal(getCalendarOccurrences([one], '2026-12').length, 1)
  assert.equal(getCalendarOccurrences([one], '2027-01').length, 0)
})
test('여러 일정은 발생 날짜 기준으로 정렬한다', () => {
  const events = [sample, { ...sample, id: 'b', title: '용돈', date: '2026-12-02', type: 'income' }]
  assert.deepEqual(getCalendarOccurrences(events, '2026-12').map((event) => event.id), ['b', 'rent1'])
})
test('이번 달 예정 수입과 예정 지출을 구분해 집계한다', () => {
  const events = [sample, { ...sample, id: 'income', amount: 500000, type: 'income' }, { ...sample, id: 'payment', amount: 50000, type: 'payment' }]
  assert.deepEqual(summarizeLivingMonth(getCalendarOccurrences(events, '2027-01')), { income: 500000, outgoing: 400000, count: 3 })
})
test('일정 월간 계산은 원본 데이터를 변경하지 않는다', () => {
  const item = Object.freeze({ ...sample })
  getCalendarOccurrences(Object.freeze([item]), '2027-02')
  assert.equal(item.date, '2026-12-31')
})
test('달력 날짜는 월요일부터 시작하고 실제 날짜 수를 포함한다', () => {
  const cells = makeLivingCalendarCells('2026-12')
  assert.equal(cells[0], null)
  assert.equal(cells[1], '2026-12-01')
  assert.equal(cells.filter(Boolean).length, 31)
  assert.equal(cells.length % 7, 0)
})
