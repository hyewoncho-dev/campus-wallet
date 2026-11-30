/**
 * A safe, opt-in monthly copy planner for regular expenses.
 * Only existing expenses are copied; no recurring job is scheduled.
 * Copies go through the existing Command -> Facade -> Adapter -> Firestore flow.
 */
const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/
const DATE_KEY = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

export function previousMonthKey(monthKey) {
  const match = typeof monthKey === 'string' ? MONTH_KEY.exec(monthKey) : null
  if (!match) throw new Error('올바른 월(YYYY-MM)을 선택해 주세요.')
  const year = Number(match[1])
  const month = Number(match[2])
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`
}

export function carryDayToMonth(dateKey, targetMonth) {
  const m = typeof dateKey === 'string' ? DATE_KEY.exec(dateKey) : null
  if (!m || Number(m[3]) > new Date(Number(m[1]), Number(m[2]), 0).getDate()) {
    throw new Error('올바른 지출 날짜가 필요해요.')
  }
  if (!MONTH_KEY.test(targetMonth)) throw new Error('올바른 월(YYYY-MM)을 선택해 주세요.')
  const [year, month] = targetMonth.split('-').map(Number)
  const last = new Date(year, month, 0).getDate()
  return `${targetMonth}-${String(Math.min(Number(m[3]),last)).padStart(2,'0')}`
}

function fingerprint(row) {
  return [row.date, row.category, String(row.description ?? '').trim(), Number(row.amount)].join('::')
}

function validExpense(row) {
  return row && typeof row.id === 'string' && row.id.trim() &&
    typeof row.description === 'string' && row.description.trim() &&
    typeof row.category === 'string' && row.category.trim() &&
    Number.isSafeInteger(Number(row.amount)) && Number(row.amount) > 0
}

export function planRecurringExpenses(expenses, targetMonth) {
  if (!Array.isArray(expenses)) throw new TypeError('지출 배열이 필요해요.')
  const sourceMonth = previousMonthKey(targetMonth)
  const existing = new Set(expenses.filter((x) => typeof x?.date === 'string' && x.date.slice(0,7) === targetMonth).map(fingerprint))
  return expenses.filter((x) => validExpense(x) && typeof x.date === 'string' && x.date.slice(0,7) === sourceMonth)
    .map((x) => {
      const input = {
        amount: Number(x.amount),
        category: x.category,
        description: x.description.trim(),
        date: carryDayToMonth(x.date, targetMonth),
      }
      return { sourceId:x.id, input, alreadyExists:existing.has(fingerprint(input)) }
    })
    .sort((a,b) => a.input.date.localeCompare(b.input.date) || a.input.description.localeCompare(b.input.description))
}

export function selectRecurringInputs(planned, selectedIds) {
  if (!Array.isArray(planned)) throw new TypeError('선택 가능한 지출 목록이 필요해요.')
  if (!Array.isArray(selectedIds)) throw new TypeError('선택된 지출 ID가 필요해요.')
  const selected = new Set(selectedIds)
  const result = []
  const duplicate = new Set()
  for (const item of planned) {
    if (!selected.has(item.sourceId) || item.alreadyExists) continue
    const key = fingerprint(item.input)
    // The user might have entered identical source records last month.
    if (duplicate.has(key)) continue
    duplicate.add(key)
    result.push({ ...item.input })
  }
  return result
}
