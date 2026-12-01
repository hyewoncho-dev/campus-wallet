/**
 * 대학생 생활비 캘린더의 순수 계산 함수. Firebase/React 의존성이 없어 Node 테스트가 가능하다.
 * 예약 일정은 실제 지출 내역을 자동으로 생성하거나 예산을 변경하지 않는다.
 */
export const LIVING_EVENT_TYPES = Object.freeze({
  fixed: { label: '고정지출', icon: '🏠' },
  income: { label: '용돈·수입', icon: '💌' },
  payment: { label: '결제 예정', icon: '💳' },
})

export function daysInMonth(year, month) {
  if (!Number.isInteger(year) || year < 1900 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('올바른 연도와 월이 필요합니다.')
  }
  return new Date(year, month, 0).getDate()
}

export function isValidMonthKey(monthKey) {
  if (typeof monthKey !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) return false
  const year = Number(monthKey.slice(0, 4))
  return year >= 1900 && year <= 2100
}

export function isValidDateKey(date) {
  if (typeof date !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)) return false
  const monthKey = date.slice(0, 7)
  if (!isValidMonthKey(monthKey)) return false
  return Number(date.slice(8, 10)) <= daysInMonth(Number(date.slice(0, 4)), Number(date.slice(5, 7)))
}

export function validateLivingEvent(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('일정 내용이 필요합니다.')
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (!title || title.length > 40) throw new Error('일정 이름을 1~40자로 입력해 주세요.')
  if (!Object.prototype.hasOwnProperty.call(LIVING_EVENT_TYPES, input.type)) throw new Error('올바른 일정 종류를 선택해 주세요.')
  if (!isValidDateKey(input.date)) throw new Error('올바른 날짜를 선택해 주세요.')
  if (input.repeat !== 'once' && input.repeat !== 'monthly') throw new Error('반복 설정을 확인해 주세요.')
  // 금액은 부동 소수점/지수/공백 등의 입력을 받지 않는다.
  const amountText = String(input.amount ?? '')
  if (!/^(0|[1-9]\d*)$/.test(amountText)) throw new Error('금액은 0원 이상의 정수로 입력해 주세요.')
  const amount = Number(amountText)
  if (!Number.isSafeInteger(amount)) throw new Error('금액이 너무 큽니다.')
  return { title, type: input.type, date: input.date, repeat: input.repeat, amount }
}

export function getCalendarOccurrences(records, monthKey) {
  if (!isValidMonthKey(monthKey)) throw new Error('조회할 월이 올바르지 않습니다.')
  if (!Array.isArray(records)) throw new TypeError('일정 목록은 배열이어야 합니다.')
  const [year, month] = monthKey.split('-').map(Number)
  const lastDay = daysInMonth(year, month)
  return records.flatMap((record) => {
    if (!record || typeof record !== 'object' || !isValidDateKey(record.date) || !Object.prototype.hasOwnProperty.call(LIVING_EVENT_TYPES, record.type)) return []
    const targetMonth = record.date.slice(0, 7)
    if (record.repeat === 'once' && targetMonth !== monthKey) return []
    // 매월 반복은 최초 시작한 달부터 발생하며 이전 달로 소급하지 않는다.
    if (record.repeat === 'monthly' && targetMonth > monthKey) return []
    if (record.repeat !== 'monthly' && record.repeat !== 'once') return []
    const originalDay = Number(record.date.slice(8, 10))
    const day = Math.min(originalDay, lastDay)
    const date = `${monthKey}-${String(day).padStart(2, '0')}`
    return [{ ...record, date, sourceDate: record.date }]
  }).sort((a, b) => a.date.localeCompare(b.date) || String(a.title).localeCompare(String(b.title), 'ko-KR'))
}

export function summarizeLivingMonth(occurrences) {
  if (!Array.isArray(occurrences)) throw new TypeError('일정 목록은 배열이어야 합니다.')
  return occurrences.reduce((summary, event) => {
    const amount = Number(event.amount)
    if (!Number.isSafeInteger(amount) || amount < 0) return summary
    if (event.type === 'income') summary.income += amount
    else if (event.type === 'fixed' || event.type === 'payment') summary.outgoing += amount
    summary.count += 1
    return summary
  }, { income: 0, outgoing: 0, count: 0 })
}

export function makeLivingCalendarCells(monthKey) {
  if (!isValidMonthKey(monthKey)) throw new Error('올바른 월이 필요합니다.')
  const [year, month] = monthKey.split('-').map(Number)
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const lastDay = daysInMonth(year, month)
  const total = Math.ceil((firstWeekday + lastDay) / 7) * 7
  return Array.from({ length: total }, (_, index) => {
    const day = index - firstWeekday + 1
    return day < 1 || day > lastDay ? null : `${monthKey}-${String(day).padStart(2, '0')}`
  })
}
